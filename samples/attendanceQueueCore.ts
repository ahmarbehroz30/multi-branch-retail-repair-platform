/**
 * Pure replay rules for the offline queue (no React Native / Supabase imports, so node can test it).
 * `storage.ts` runs the real network calls through `replayQueue`; tests pass fake runners.
 *
 * Rules:
 * - attendance items replay FIRST, in the time they were made (a check-out never runs before its check-in);
 *   task items keep their original relative order after them;
 * - an item that the server accepted (or already had, same client_event) is removed;
 * - a hard rejection (SQLSTATE error or a server `ok:false` answer) removes the item and reports one message;
 * - a network failure keeps the item for the next attempt.
 */

export type AttendanceQueueType = 'attendance_check_in' | 'attendance_check_out';

/** What one offline attendance tap carries. Snake-case RPC arguments are built from this later. */
export interface AttendancePendingPayload {
  clientEvent: string;
  deviceTime: string;
  lat: number | null;
  lng: number | null;
  accuracyM: number | null;
  mocked: boolean | null;
  clockOffsetS: number | null;
  reason: string | null;
  /** Who tapped. The server uses whoever is signed in at replay time, so a tap is only replayed for this person. */
  userId?: string | null;
}

export type ReplayOutcome =
  | { kind: 'done' }
  | { kind: 'keep' }
  | { kind: 'drop'; message: string };

export interface ReplayableItem {
  id: string;
  type: string;
  createdAt: string;
}

export interface ReplayQueueResult<T> {
  processed: number;
  stillPending: T[];
  dropped: string[];
}

/**
 * A queued tap belongs to the person who made it. On a shared phone, another login must not send it
 * (the server would record it for the wrong person). Old items without a userId are still replayed.
 */
export function canReplayForUser(payload: { userId?: string | null }, currentUserId: string | null | undefined): boolean {
  if (!payload.userId) return true;
  return payload.userId === currentUserId;
}

export function isAttendanceQueueType(type: string): type is AttendanceQueueType {
  return type === 'attendance_check_in' || type === 'attendance_check_out';
}

export function attendanceRpcName(type: AttendanceQueueType): 'm10_attendance_check_in' | 'm10_attendance_check_out' {
  return type === 'attendance_check_in' ? 'm10_attendance_check_in' : 'm10_attendance_check_out';
}

/** Snake-case arguments for m10_attendance_check_in / check_out (same list for both). */
export function attendanceRpcArgs(payload: AttendancePendingPayload, offline: boolean) {
  return {
    p_lat: payload.lat,
    p_lng: payload.lng,
    p_accuracy_m: payload.accuracyM,
    p_mocked: payload.mocked,
    p_device_time: payload.deviceTime,
    p_offline: offline,
    p_client_event: payload.clientEvent,
    p_reason: payload.reason,
    p_clock_offset_s: payload.clockOffsetS,
  };
}

/** Attendance first (by creation time), then everything else in its original order. */
export function orderForReplay<T extends ReplayableItem>(queue: readonly T[]): T[] {
  const attendance = queue
    .map((item, index) => ({ item, index }))
    .filter(({ item }) => isAttendanceQueueType(item.type))
    .sort((a, b) => {
      const byTime = a.item.createdAt.localeCompare(b.item.createdAt);
      return byTime !== 0 ? byTime : a.index - b.index;
    })
    .map(({ item }) => item);
  const others = queue.filter((item) => !isAttendanceQueueType(item.type));
  return [...attendance, ...others];
}

/**
 * A thrown or returned Supabase error. Postgres errors carry a 5-character SQLSTATE (e.g. 42501,
 * 22023) and are hard rejections. PostgREST's own codes (PGRST...) and errors without a code
 * (no signal, timeouts) are kept for the next attempt.
 */
export function classifyReplayError(error: { code?: string | null; message?: string | null }): ReplayOutcome {
  const code = error.code ?? '';
  if (/^[0-9A-Z]{5}$/.test(code) && !code.startsWith('PGRST')) {
    return { kind: 'drop', message: error.message?.trim() || 'The server did not accept this entry.' };
  }
  return { kind: 'keep' };
}

/** The JSON answer of m10_attendance_check_in / check_out. `ok:true` (also for duplicates) is done. */
export function classifyAttendanceResponse(data: unknown): ReplayOutcome {
  if (data && typeof data === 'object') {
    const answer = data as { ok?: unknown; message?: unknown };
    if (answer.ok === true) return { kind: 'done' };
    const message = typeof answer.message === 'string' && answer.message.trim()
      ? answer.message.trim()
      : 'The server did not accept this entry.';
    return { kind: 'drop', message };
  }
  return { kind: 'keep' };
}

/**
 * Replays the queue in order with the given runner and returns what is left. The runner decides
 * per item (done / keep / drop). A runner that throws keeps its item.
 */
export async function replayQueue<T extends ReplayableItem>(
  queue: readonly T[],
  run: (item: T) => Promise<ReplayOutcome>,
  ownerOf: (item: T) => string = () => '',
): Promise<ReplayQueueResult<T>> {
  const stillPending: T[] = [];
  const dropped: string[] = [];
  let processed = 0;
  // Once one attendance tap could not be sent, the later ones wait too: a check-out must never reach
  // the server before its check-in (the server would refuse it for good).
  // Tracked per person, so one person's waiting tap never holds back another person's.
  const blockedOwners = new Set<string>();

  for (const item of orderForReplay(queue)) {
    let outcome: ReplayOutcome;
    if (isAttendanceQueueType(item.type) && blockedOwners.has(ownerOf(item))) {
      outcome = { kind: 'keep' };
    } else {
      try {
        outcome = await run(item);
      } catch {
        outcome = { kind: 'keep' };
      }
      if (outcome.kind === 'keep' && isAttendanceQueueType(item.type)) blockedOwners.add(ownerOf(item));
    }
    if (outcome.kind === 'done') {
      processed += 1;
    } else if (outcome.kind === 'drop') {
      dropped.push(outcome.message);
    } else {
      stillPending.push(item);
    }
  }

  return { processed, stillPending, dropped };
}

/**
 * A random version-4 UUID for one tap. The server keeps it as the idempotency key, so a retried
 * or replayed tap returns the stored result instead of a second row.
 */
export function newClientEventId(random: () => number = Math.random): string {
  const hex = '0123456789abcdef';
  let out = '';
  for (let i = 0; i < 36; i += 1) {
    if (i === 8 || i === 13 || i === 18 || i === 23) {
      out += '-';
    } else if (i === 14) {
      out += '4';
    } else {
      const nibble = Math.floor(random() * 16) & 0xf;
      out += i === 19 ? hex[(nibble & 0x3) | 0x8] : hex[nibble];
    }
  }
  return out;
}
