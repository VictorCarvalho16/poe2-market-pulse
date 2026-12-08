# Progress

The only place where status is tracked. Scope and acceptance criteria live in the [specs](specs/README.md).

| # | Delivery | Status | Finished |
|---|----------|--------|----------|
| 01 | [Foundation](specs/01-foundation.md) | done | 2026-12-08 |
| 02 | [Collection](specs/02-collection.md) | done | 2026-12-08 |
| 03 | [Pricing](specs/03-pricing.md) | todo | |
| 04 | [Catalog](specs/04-catalog.md) | todo | |
| 05 | [Web](specs/05-web.md) | todo | |
| 06 | [AWS](specs/06-aws.md) | deferred | |

## Waiting on the author

- 02: decide whether `sync` should give up after several failures in a row (offline, it retries every missing hour before ending).
- 03: check three prices against the game or poe.ninja.
- 04: review the currency names in game.

## Log

### 01 · Foundation (2026-12-08)

- [x] Existing 14 tests pass after the move
- [x] `npm run typecheck` passes
- [x] `ingest` resumes from an existing `data/` folder (checked on a copy: continued at 2026-11-27 12:00 UTC)
- [x] One HTTP client and one definition of the market types

Also done: `fetch-hour.ts` became `cli.ts inspect`, which refuses hours that have not ended; 5 new tests (19 in total), passing on Node 26 and 22.18.

### 02 · Collection (2026-12-08)

- [x] Red: 19 tests failing for missing behaviour, 17 older ones passing
- [x] Green: all pass (31 after removing the tests of `ingest` and the cursor)
- [x] First run against the real API: 304 downloaded, 32 already present, 0 failed (336 hours, 27 MB, over 10 minutes)
- [x] Second run: no downloads, under 1 s
- [x] Gaps and failures covered by UC-02.3, 02.6 and 02.7

`ingest` and the cursor were replaced by `sync`. An old `data/state/cursor.json` is no longer read.

## Notes for later specs

- 2026-12-08 11:00 UTC had only Standard, Hardcore and one private league, so the default league will not always be a challenge league.
