# Security model

This describes the approach at pattern level. No keys, URLs or personal data are part of this repository.

## Principles

1. **The client is never trusted.** Roles are checked in the database, not only in the app.
2. **Row-level security everywhere.** Each table has policies; there are no open tables.
3. **Sensitive writes are SQL functions** (`SECURITY DEFINER`) that verify who is calling, which branch they belong to and what they may change. The apps call these functions instead of writing tables.
4. **Least data.** Branch leaders receive only the columns they need. For attendance they get distance and flags, never raw coordinates.
5. **Idempotent writes.** Offline taps carry a client event id so a retry never creates a second record.

## Role checks

| Role | How it is established |
|---|---|
| Admin | A row in the users table matched to the signed-in auth id |
| Branch leader | A staff row whose title marks a leader, matched to the same branch |
| Technician | A staff row linked to the auth id; may update only a short allow-list of their own columns |
| Customer / guest | Authenticated or anonymous session with narrow policies |

## Database change discipline

Every migration ships with three companions that are kept outside the migrations folder:

- a **pre-flight** script that stops cleanly if the database is not in the expected state
- a **verify** script that runs the checks inside a transaction, prints `RESULT: ALL PASS` on success and always rolls back
- a **post-check** script that only reads and confirms the live state afterwards

## Privacy for location data

- Foreground GPS only, one read per tap, no stale "last known" position
- No background tracking
- A one-time consent notice on first check-in
- Raw coordinates are hidden from the audit log values and from leaders
- No paid map provider; links open OpenStreetMap or the phone's map app

## Web admin

Only admins stay signed in. Other roles are signed out immediately with an access-denied message.
