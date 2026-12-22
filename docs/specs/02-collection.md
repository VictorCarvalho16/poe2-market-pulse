# 02 · Collection

**Goal:** one command leaves the last 8 days of raw hours on disk, however long it has been since the previous run.

## Current gap

`ingest` only moves forward from the cursor, and `--hours-ago` applies on the first run only. There is no way to fill earlier hours.

## Behaviour

- `cli.ts sync [--days 8]` downloads every ended hour in the window that is not stored yet.
- Hours already on disk are not requested again.
- It stops cleanly at the newest published hour.
- A server or network failure skips that hour and continues. A client error (4xx, or 429 after all retries) stops the run.
- Interrupting and rerunning loses at most the hour in flight.
- Progress is readable: `120/192 hours, 2026-11-29 14:00 UTC`.
- It ends with a summary: downloaded, already present, failed.
- Existing rate limit, retry and "don't ask for an unfinished hour" rules stay.

`sync` replaces `ingest`. The list of stored files says what is missing, so the cursor goes away.

Cases and their tests: [use cases](../use-cases/02-collection.md).

## Done when

- [x] A first run fills the window (14 days when this was built, 8 since 2026-12-22)
- [x] An immediate second run makes no request for stored hours
- [x] A gap in the middle of the window is filled
- [x] Every use case test passes, with the fake API
