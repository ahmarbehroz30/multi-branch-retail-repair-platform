# Case study: staff attendance with GPS, offline taps and privacy

## The goal

Let technicians and branch leaders check in and out from their phones, so the branch leader and owner can see who is at work, who is late and who forgot to check out. It has to work in shops with weak internet, respect staff privacy, and cost nothing to run.

## Constraints that shaped the design

- **No paid map API.** Only the phone's own GPS and a distance formula in SQL. "Maps" are plain OpenStreetMap links.
- **Never block a person.** Outside the branch area or without location, the app asks for a short written reason and then records the tap with a flag. The leader decides.
- **One record per person per day.** Mistakes are fixed through a correction request that a leader or admin approves, never by silent editing.
- **Leaders see distance and flags, never coordinates.** Only the admin and the person see raw coordinates.
- **No scheduler in the database.** The day is closed lazily: a function that is safe to call repeatedly finalises old days whenever someone reads or taps.

## How a tap works

1. The phone reads GPS once (10 second limit, no stale position).
2. It checks the distance to the cached branch centre. If the person is outside the area or has no location, the app asks for a short reason.
3. It sends the check-in to a server SQL function with a client event id, the time, the location and the reason.
4. If there is no network, the tap is saved in the offline queue with its owner and event id, and replayed oldest first when the phone is online again.
5. The server answers "saved", or "already saved" if the same event id arrives twice, so retries are safe.

## Offline queue rules

- Attendance taps replay first, in the order they were made, so a check-out can never reach the server before its check-in.
- If one tap cannot be sent, that person's later taps wait behind it.
- A tap is replayed only for the person who made it, so a shared phone cannot record it under someone else.
- The server answers "already saved" for a repeated event id, so retries are safe.
- A hard refusal removes the item and shows one clear message; a network failure keeps it for the next try.

## What I would call out in an interview

- Two real bugs were found in code review (cross-user replay on a shared phone, and ordering under flaky networks), fixed, and covered by tests.
- The same pure rules file is shared by the phone and the web console and checked byte-for-byte.
- The database part shipped with a verify script that rolls back and a read-only post-check.

A cleaned excerpt of the queue logic is in [samples/](../samples/).
