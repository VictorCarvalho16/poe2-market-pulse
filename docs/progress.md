# Progress

The only place where status is tracked. Scope and acceptance criteria live in the [specs](specs/README.md).

| # | Delivery | Status | Finished |
|---|----------|--------|----------|
| 01 | [Foundation](specs/01-foundation.md) | done | 2026-12-08 |
| 02 | [Collection](specs/02-collection.md) | done | 2026-12-08 |
| 03 | [Pricing](specs/03-pricing.md) | implemented, awaiting in-game check | |
| 04 | [Catalog](specs/04-catalog.md) | implemented, awaiting in-game check | |
| 05 | [Web](specs/05-web.md) | done, awaiting author's try on screen and phone | 2026-12-08 |
| 06 | [Launch readiness](specs/06-launch-readiness.md) | implemented, awaiting in-game check | |
| 07 | [AWS](specs/07-aws.md) | deferred, next after CI | |
| 08 | [After launch](specs/08-after-launch.md) | done, awaiting author's review | 2026-12-08 |
| 09 | [Plays](specs/09-plays.md) | done, awaiting author's try while playing and review of bases.json | 2026-12-20 |
| 10 | [Drops](specs/10-drops.md) | done, awaiting author's names for the filter | 2026-12-20 |
| CI | [Checks on GitHub Actions](specs/ci.md) | specified, ready to start (the work it checks is on `main`) | |

Everything above, except 07 and CI, is merged into `main` and pushed (2026-12-08).

## Waiting on the author

- 02: decide whether `sync` should give up after several failures in a row (offline, it retries every missing hour before ending).
- 03, 04, 06: one in-game check on Standard: three prices against the game or poe.ninja, and the 40 names and categories in [currencies.json](../src/catalog/currencies.json). It closes all three.
- 05: try the page on your own screen and phone.
- 08: try the converter, row trends and favourites while playing.
- 10: add in-game names to `src/catalog/names.json` for the drops you want in the filter (371 of 404 listed drops have derived names); `node src/cli.ts names todo` lists them, most valuable first.
- 09: try the Plays tab while playing (do the first suggested spreads fill?), and add bases to `src/catalog/bases.json` after checking them in game.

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

### 03 · Pricing (2026-12-08)

- [x] Red: 18 tests failing for missing behaviour
- [x] Green: 49 tests pass
- [x] Real data: 6 leagues, 336 hours, about 2 s
- [x] Standard Divine at 2026-12-08 13:00 UTC matches the raw market by hand: 314057 / 175 = 1794.6
- [ ] Author checks three prices against the game or poe.ninja

### 04 · Catalog (2026-12-08)

- [x] Red: 6 tests failing for missing behaviour
- [x] Green: 54 tests pass
- [x] Real data: 40 of 40 published in the busy leagues, 15 and 18 in the thin hardcore ones; a league file is about 0.5 MB
- [ ] Author reviews names and categories

Left out of the first version although heavily traded: catalysts, omens, gems, alloys and keys.

### 05 · Web (2026-12-08)

- [x] Red: 17 tests failing for missing behaviour
- [x] Green: 71 tests pass, typecheck and build pass
- [x] Headless Chrome: states (loading, empty, error, stale), search, sort, links surviving reload, keyboard, no sideways scroll at 375 px
- [x] Fixed after that check: on a phone the first screen had no price list
- [x] Clean copy: setup, test, price and build work (reusing downloaded hours)
- [ ] Author tries it on their own screen and phone
- [x] Added Chaos and Mirror as display currencies (UC-05.1, 05.11), red then green: 77 tests

### 06 · Launch readiness (2026-12-08)

- [x] Red: 23 tests failing for missing behaviour (a few UC-06 tests passed by coincidence at first and were tightened until only a median could pass them)
- [x] Green: 91 tests pass, typecheck and build pass
- [x] Code review: hours, reasons and age no longer change with the display currency; a shared `#how-prices` link scrolls to the panel; files from before 06 read as "no prices yet"; offline is told apart from a bug; the panel explains "no Divine price". Red then green: 94 tests (UC-05.1 now expects age from the market, not the display currency)
- [x] Removed with the behaviour they covered: UC-03.5 (single-trade range), UC-05.2 to 05.4 and the stale test of UC-05.8, replaced by UC-06.2 to 06.8
- [x] Real data (Standard, 2026-12-08 13:00 UTC): `thin` flags Orb of Transmutation, Orb of Augmentation and Lesser Jeweller's Orb, as measured in the spec; Hardcore 3 of 15
- [x] Headless Chrome at 375 px: no sideways scroll; badge opens the panel without selecting the row; `#how-prices` opens it; the low–high tip shows on keyboard focus; no commands in the production build
- [x] Inactive group, ended-league and site-delayed banners checked on a copy of the league index aged by hand (on today's data the challenge leagues are 15 hours quiet, under the 24-hour limit)
- [ ] Author checks three prices and the 40 names in game (closes 03, 04 and 06)

### 05 · Display currency as a select (2026-12-08)

Asked by the author after 06: compare against any currency, not only Exalted, Divine, Chaos and Mirror.

- [x] Use cases UC-05.1 and 05.11 widened, UC-05.12 added
- [x] Red: 24 tests failing (the unit became a currency slug, so older tests failed until it was recognised), then green: 98 tests, typecheck and build pass
- [x] `?unit=gold` used to be rejected by the URL parser; the parser can't know a league's currencies, so that case moved to `pickUnit` (UC-05.11) and the URL test now uses a value that isn't a slug
- [x] Headless Chrome at 375 px: 40 options in Standard, the usual four first; Regal Orb follows through the table, chart and URL; `?unit=div` still opens Divine; no sideways scroll

### 08 · After launch (2026-12-08)

Done before 07 at the author's request: it only touches the page.

- [x] Decisions: converter above the table on headline prices; 7-day trend per row, hidden on phones; one set of favourites for every league, in `localStorage`
- [x] Red: 8 tests failing for missing behaviour (UC-08.3, "no result", passed against the stub by construction)
- [x] Green: 107 tests pass, typecheck and build pass
- [x] Headless Chrome at 375 px: no sideways scroll; 40 Chaos = 6.17 Divine and swapped 40 Divine = 259 Chaos (Standard: 277 and 1,795 Exalted); an empty amount says so; the trend column is hidden
- [x] Pinning moves the row to the top without selecting it, and survives a reload and a league change; the keyboard reaches the amount, both selects, the swap button and every star
- [x] Wide screen: trend lines in each row
- [x] Code review: an hour traded on its own is drawn as a dot (it drew nothing before; red then green, 108 tests); converter rows built once per league file; the converter no longer defaults to the same currency on both sides; favourites saved outside the state updater; the star's accessible name no longer says "Pin" on a pinned row. Not changed: the trend takes the last 168 entries, which is exactly 7 days because pricing fills every hour

## Notes for later specs

- `disagree` flags 11 of 40 currencies in Standard on 2026-12-08 (Regal, Greater Exalted, the Vaal infusers…). If that proves noisy, `DISAGREE_RATIO` in `web/src/domain/rules.ts` is the knob.
- "No trades since" shows the end of the league's last traded hour, like "Data up to".
- ~~The 24h range is set by the most extreme trades (Divine 120 to 5000 in Standard) and may mislead more than it informs.~~ Resolved by 06: range of hourly prices.
- ~~The 100 Exalted threshold looks low for thin leagues: HC Forbidden Rites shows Divine between 19 and 2000.~~ Resolved by 06: 1 Divine.
- Standard prices jumped after 2026-12-07 22:00 UTC (Divine from about 250 to 1800 Exalted), when the challenge leagues stopped trading.
- 2026-12-08 11:00 UTC had only Standard, Hardcore and one private league, so the default league will not always be a challenge league.

### 09 · Plays (2026-12-19)

Asked by the author: what to trade with the Chaos, Exalted and Divine they hold, and which bases to pick up. Thresholds proposed and accepted the same day.

- [x] Measured on Conquerors of Wraeclast, 2026-12-19 18:00 UTC: a 9 % Chaos/Exalted/Divine triangle; single-hour gaps of 1,300–3,000 % that are one-off trades
- [x] Red: 24 tests failing for missing behaviour, 110 older ones passing; typecheck passes with stubs
- [x] Two UC-09 tests pass against the stub by construction ("the losing direction is not listed", "no Divine price, no trip"): both expect an empty list
- [x] Author approved the tests
- [x] Green: 134 tests pass, typecheck and build pass. UC-09.2 fixed first: its "unpriced" pair used a rune that had a price that hour
- [x] `refresh --days 1` against the real API: 24 hours, 6 leagues; `pairs.json` is 0.9 MB for Conquerors of Wraeclast
- [ ] **Real-data check failed.** 883 trips, the top ones at 1,000–20,000 %. Causes found in the raw hours:
  - fat-finger trades at the default 1:1 ratio (5 Divine for 5 Distilled Emotions), which pass the volume threshold;
  - steps whose `get` side has no stock at all (Lesser Jeweller's Orb for Divine: Divine stock 0 all hour), so nobody can fill them;
  - the hourly average sits inside a wide spread (Chaos/Exalted traded from 1:10 to 1:16 in every hour). The 3–16 % Chaos/Exalted/Divine gap persisted for all 24 hours, so it is the spread a maker can earn if filled, not a trade anyone can take.
  - A stock rule plus an hour-agreement rule still leave 644 trips, all of them "buy with Exalted, sell for Chaos or Divine": the same spread bias.
- [x] Author chose option A (2026-12-20): spreads to work with buy and sell orders. Round trips dropped
- [x] Measured for spreads (3 hours to 2026-12-20 01:00 UTC): in liquid markets the hourly lowest/highest prices sit within a few % of the average (Mirror −5/+4 %); some are set by a stray trade (Orb of Annulment/Chaos low at 18 % of the average). 737 markets with a core side had 5+ Divine an hour and stock on both sides
- [x] Red: the round-trip tests (UC-09.3 to 09.8) were removed with the behaviour they covered, replaced by spread tests; UC-09.2 extended with price range and stock. 14 tests failing for missing behaviour, 123 passing. "No Divine price, no spread" passes against the stub by construction
- [x] Author approved the tests and thresholds
- [x] Green: 137 tests pass
- [x] Real data (24 hours to 2026-12-20 01:00 UTC): 315 spreads, 142 of them over 50 %, topped by whole-number steps (Perfect Orb of Transmutation bought at 1 and sold at 3 Chaos). The stray-trade limit went from 2× to 1.15×, with a test for that case that fails at 2×: 81 spreads, the widest 26 % (Rune Upgrade in Exalted, 112,059 Ex an hour)
- [x] Headless Chrome at 1280 and 375 px: no sideways scroll; the banner, orders, volume and drift show. Found there: with 500 Exalted the tab said "put 500 Exalted" on an omen at 2,981. Red then green: orders are sized in whole items and a spread you cannot afford once is hidden (138 tests)
- [x] `pairs.json` is 1.4 MB for Conquerors of Wraeclast (gzip on the CDN when 07 ships)
- [x] Absent Amulet removed from `bases.json` at the author's word (a league-mechanic base, never plain); the list is empty until the author adds checked bases

### 10 · Drops (2026-12-20)

Asked by the author: refresh should also tell which drops are worth picking up. Minimum value 1 Exalted, bases kept manual (poe.ninja answered HTTP 403 to automated requests and documents no API).

- [x] Red: 10 tests failing for missing behaviour, 138 passing
- [x] Author approved the tests and thresholds
- [x] Green: 148 tests pass, typecheck and build pass
- [x] Real data (Conquerors of Wraeclast, 2026-12-20 00:00 UTC): 682 priced items, 404 drops at 1 Exalted (217 at 20), topped by Mirror of Kalandra (23 sold an hour) and Hinekora's Lock (75); `items.json` is 0.2 MB
- [x] Headless Chrome at 1280 and 375 px: the table, badge, count of items waiting for a name and the block show. Found there: the minimum field's line overflowed at 375 px (it inherited `white-space: nowrap`); fixed, no sideways scroll
- [ ] 371 of the 404 drops have derived names, so the filter block holds 33 items until the author names more
- [x] `names todo` (UC-10.7, asked by the author): red then green, 151 tests. On real data it lists Uul-Netol's Embrace (50,762 Ex), a Vault Key (43,073 Ex) and Atziri's Communion first, each with a line to paste
