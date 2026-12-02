import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  attendanceRpcArgs,
  attendanceRpcName,
  classifyAttendanceResponse,
  canReplayForUser,
  classifyReplayError,
  newClientEventId,
  orderForReplay,
  replayQueue,
  type AttendancePendingPayload,
  type ReplayOutcome,
} from './attendanceQueueCore.ts';

type Item = { id: string; type: string; createdAt: string };

const task = (id: string, createdAt: string): Item => ({ id, type: 'task_status', createdAt });
const checkIn = (id: string, createdAt: string): Item => ({ id, type: 'attendance_check_in', createdAt });
const checkOut = (id: string, createdAt: string): Item => ({ id, type: 'attendance_check_out', createdAt });

describe('orderForReplay', () => {
  it('replays attendance first, in time order, then task items in their original order', () => {
    const queue = [
      task('t1', '2026-12-01T08:00:00.000Z'),
      checkOut('o1', '2026-12-01T12:00:00.000Z'),
      task('t2', '2026-12-01T09:00:00.000Z'),
      checkIn('i1', '2026-12-01T09:00:00.000Z'),
    ];
    assert.deepEqual(
      orderForReplay(queue).map((i) => i.id),
      ['i1', 'o1', 't1', 't2'],
    );
  });

  it('a check-out never runs before its check-in, even if stored out of order', () => {
    const queue = [checkOut('o1', '2026-12-01T13:00:00.000Z'), checkIn('i1', '2026-12-01T09:00:00.000Z')];
    assert.deepEqual(orderForReplay(queue).map((i) => i.id), ['i1', 'o1']);
  });

  it('a task-only queue keeps exactly its old order', () => {
    const queue = [task('a', '2026-12-01T10:00:00.000Z'), task('b', '2026-12-01T09:00:00.000Z')];
    assert.deepEqual(orderForReplay(queue).map((i) => i.id), ['a', 'b']);
  });
});

describe('replayQueue: attendance and task items in one queue', () => {
  it('sends each accepted item exactly once and keeps the network failures', async () => {
    const queue = [
      checkIn('i1', '2026-12-01T09:00:00.000Z'),
      task('t1', '2026-12-01T09:05:00.000Z'),
      checkOut('o1', '2026-12-01T18:00:00.000Z'),
      task('t2', '2026-12-01T18:05:00.000Z'),
    ];
    const sent: string[] = [];
    const run = async (item: Item): Promise<ReplayOutcome> => {
      sent.push(item.id);
      return item.id === 't2' ? { kind: 'keep' } : { kind: 'done' };
    };
    const result = await replayQueue(queue, run);
    assert.deepEqual(sent, ['i1', 'o1', 't1', 't2']);
    assert.equal(result.processed, 3);
    assert.deepEqual(result.stillPending.map((i) => i.id), ['t2']);
    assert.deepEqual(result.dropped, []);
  });

  it('a hard rejection removes the item and reports its message once', async () => {
    const queue = [checkOut('o1', '2026-12-01T18:00:00.000Z'), task('t1', '2026-12-01T09:00:00.000Z')];
    const result = await replayQueue(queue, async (item) =>
      item.type === 'attendance_check_out'
        ? { kind: 'drop', message: 'There is no check-in to close.' }
        : { kind: 'done' },
    );
    assert.deepEqual(result.dropped, ['There is no check-in to close.']);
    assert.equal(result.processed, 1);
    assert.deepEqual(result.stillPending, []);
  });

  it('a runner that throws keeps its item and does not stop the rest', async () => {
    const queue = [checkIn('i1', '2026-12-01T09:00:00.000Z'), task('t1', '2026-12-01T09:00:00.000Z')];
    const result = await replayQueue(queue, async (item) => {
      if (item.id === 'i1') throw new Error('offline');
      return { kind: 'done' };
    });
    assert.deepEqual(result.stillPending.map((i) => i.id), ['i1']);
    assert.equal(result.processed, 1);
  });
});

describe('error and answer classification', () => {
  it('SQLSTATE errors are hard rejections; missing codes and PostgREST codes are kept', () => {
    assert.equal(classifyReplayError({ code: '42501', message: 'Sign in first.' }).kind, 'drop');
    assert.equal(classifyReplayError({ code: '22023', message: 'bad' }).kind, 'drop');
    assert.equal(classifyReplayError({ code: '', message: 'TypeError: Network request failed' }).kind, 'keep');
    assert.equal(classifyReplayError({ code: 'PGRST301', message: 'JWT expired' }).kind, 'keep');
  });

  it('ok:true (also a duplicate) is done; ok:false carries its message', () => {
    assert.equal(classifyAttendanceResponse({ ok: true, duplicate: true }).kind, 'done');
    assert.deepEqual(classifyAttendanceResponse({ ok: false, code: 'on_leave', message: 'On leave.' }), {
      kind: 'drop',
      message: 'On leave.',
    });
    assert.equal(classifyAttendanceResponse(null).kind, 'keep');
  });
});

describe('RPC arguments', () => {
  const payload: AttendancePendingPayload = {
    clientEvent: '6f1d2c3a-0000-4000-8000-000000000001',
    deviceTime: '2026-12-01T04:05:00.000Z',
    lat: 34.77,
    lng: 72.36,
    accuracyM: 12,
    mocked: null,
    clockOffsetS: -3,
    reason: null,
  };

  it('maps a queued tap to the snake-case RPC arguments, offline flag set on replay', () => {
    assert.deepEqual(attendanceRpcArgs(payload, true), {
      p_lat: 34.77,
      p_lng: 72.36,
      p_accuracy_m: 12,
      p_mocked: null,
      p_device_time: '2026-12-01T04:05:00.000Z',
      p_offline: true,
      p_client_event: '6f1d2c3a-0000-4000-8000-000000000001',
      p_reason: null,
      p_clock_offset_s: -3,
    });
  });

  it('routes each queue type to its own RPC', () => {
    assert.equal(attendanceRpcName('attendance_check_in'), 'm10_attendance_check_in');
    assert.equal(attendanceRpcName('attendance_check_out'), 'm10_attendance_check_out');
  });
});

describe('newClientEventId', () => {
  it('is a version-4 UUID shape, and two taps never share an id', () => {
    const a = newClientEventId();
    const b = newClientEventId();
    assert.match(a, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    assert.notEqual(a, b);
  });
});

describe('ordering and owners', () => {
  it('a waiting check-in holds back the later check-out of the same person', async () => {
    const queue = [checkIn('i1', '2026-12-01T09:00:00.000Z'), checkOut('o1', '2026-12-01T17:00:00.000Z')];
    const ran: string[] = [];
    const result = await replayQueue(queue, async (item) => {
      ran.push(item.id);
      return { kind: 'keep' } as ReplayOutcome;
    });
    assert.deepEqual(ran, ['i1']);
    assert.deepEqual(result.stillPending.map((i) => i.id), ['i1', 'o1']);
    assert.equal(result.dropped.length, 0);
  });

  it('one person waiting does not hold back another person', async () => {
    const queue = [
      { ...checkIn('a1', '2026-12-01T09:00:00.000Z'), owner: 'A' },
      { ...checkIn('b1', '2026-12-01T09:05:00.000Z'), owner: 'B' },
    ];
    const result = await replayQueue(
      queue,
      async (item) => (item.owner === 'A' ? ({ kind: 'keep' } as ReplayOutcome) : ({ kind: 'done' } as ReplayOutcome)),
      (item) => item.owner,
    );
    assert.equal(result.processed, 1);
    assert.deepEqual(result.stillPending.map((i) => i.id), ['a1']);
  });

  it('task items still run after a waiting attendance tap', async () => {
    const queue = [checkIn('i1', '2026-12-01T09:00:00.000Z'), task('t1', '2026-12-01T09:01:00.000Z')];
    const result = await replayQueue(queue, async (item) =>
      item.type === 'task_status' ? ({ kind: 'done' } as ReplayOutcome) : ({ kind: 'keep' } as ReplayOutcome),
    );
    assert.equal(result.processed, 1);
    assert.deepEqual(result.stillPending.map((i) => i.id), ['i1']);
  });

  it('a tap is only replayed for the person who made it', () => {
    assert.equal(canReplayForUser({ userId: 'u1' }, 'u1'), true);
    assert.equal(canReplayForUser({ userId: 'u1' }, 'u2'), false);
    assert.equal(canReplayForUser({ userId: 'u1' }, null), false);
    assert.equal(canReplayForUser({}, 'u2'), true);
    assert.equal(canReplayForUser({ userId: null }, 'u2'), true);
  });
});
