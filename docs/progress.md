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
| 08 | [After launch](specs/08-after-launch.md) | done, awaiting author's review | 2026-12-08 |
| 09 | [What to farm](specs/09-what-to-farm.md) | 09.1, 09.3, 09.4, 09.5 and 09.6 implemented; issue 2 researched from guides ([09-item-mechanics](research/09-item-mechanics.md)): 55 of 63 confirmed, 8 still need a person in game | |
| 10 | [Side by side](specs/10-side-by-side.md) | implemented, awaiting author's review | |

Deliveries 07 (AWS) and CI were dropped by the author on 2026-12-22, to keep the project simple and local.

## Waiting on the author

- 02: decide whether `sync` should give up after several failures in a row (offline, it retries every missing hour before ending).
- 03, 04, 06: one in-game check on Standard: three prices against the game or poe.ninja, and the 40 names and categories in [currencies.json](../src/catalog/currencies.json). It closes all three.
- 05: try the page on your own screen and phone.
- 08: try the converter, row trends and favourites while playing.
- 09: once the farming list exists, confirm in game which mechanic drops each item ([issue 2](https://github.com/VictorCarvalho16/poe2-market-pulse/issues/2)).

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

### 10 · Side by side (2026-12-21)

Display only, so no new unit tests: the existing 133 pass, typecheck and build pass.

- [x] Browser at 1280 × 800: choosing the last of the 40 rows shows its chart, fully in view, next to it
- [x] 900 and 1100 px: two columns, no overlap (at 900 px the table first ran 20 px into the chart, so the 7-day trend is hidden up to 1099 px)
- [x] 800 px and 375 px: one column in the order of the spec, no sideways page scroll
- [x] 375 px: the farming strip takes focus and scrolls with the arrow keys
- [x] An ended league (Forbidden Rites) shows both columns without the farming panel
- [ ] Author tries it on their own screen and phone

### 03 · One market per currency, and a shorter window (2026-12-22)

- [x] Red: 4 UC-03.13 tests failing because prices jumped between markets, then a 5th failing because value favoured the dearer market; UC-02.1 changed to 8 days at the author's request
- [x] Green: all tests, typecheck and build pass
- [x] Real data, Conquerors of Wraeclast: 13 of 38 currencies had changed market within 24 hours; none does now. The market is chosen from 7 days and not from the whole series: with 14 days, 13 more items in Standard lost their current price
- [x] `sync`, `refresh` and `price` default to 8 days, the least the 7-day numbers need; the chart lost its 14d range. `--days` still takes more

## Notes for later specs

- `disagree` flags 11 of 40 currencies in Standard on 2026-12-08 (Regal, Greater Exalted, the Vaal infusers…). If that proves noisy, `DISAGREE_RATIO` in `web/src/domain/rules.ts` is the knob.
- "No trades since" shows the end of the league's last traded hour, like "Data up to".
- ~~The 24h range is set by the most extreme trades (Divine 120 to 5000 in Standard) and may mislead more than it informs.~~ Resolved by 06: range of hourly prices.
- ~~The 100 Exalted threshold looks low for thin leagues: HC Forbidden Rites shows Divine between 19 and 2000.~~ Resolved by 06: 1 Divine.
- Standard prices jumped after 2026-12-07 22:00 UTC (Divine from about 250 to 1800 Exalted), when the challenge leagues stopped trading.
- 2026-12-08 11:00 UTC had only Standard, Hardcore and one private league, so the default league will not always be a challenge league.

### 09.1 · Farming list (2026-12-21)

Issue [1](https://github.com/VictorCarvalho16/poe2-market-pulse/issues/1).

- [x] Red: 7 UC-09.1 tests failing for missing behaviour
- [x] Green: 116 tests pass, typecheck passes
- [x] Names: all 63 checked against `Metadata/Items/<id>` in repoe-fork.github.io/poe2 `base_items.min.json`, none derived from ids
- [x] Coverage measured on Conquerors of Wraeclast, the last 24 hours up to 2026-12-21 (hours priced with `priceHour`, summed in Divine; the fewest items reaching 95% of the candidates of each mechanic):

| Mechanic | Items | Candidates | Coverage | Traded (Divine) |
|----------|-------|------------|----------|-----------------|
| Ritual | 7 | 25 | 95.5% | 1,424,900 |
| Abyss | 6 | 20 | 97.3% | 1,723,291 |
| Breach | 13 | 29 | 95.2% | 181,463 |
| Delirium | 6 | 29 | 95.2% | 305,920 |
| Expedition | 9 | 23 | 95.4% | 47,727 |
| Essence | 22 | 82 | 95.3% | 22,509 |
| **Total** | **63** | | | |

- Candidates are the traded items that are not gems, soul cores, uniques, reliquary keys, the four Omens of Chaotic Quantity/Rarity/Monsters/Effectiveness, or already in `currencies.json`; items that fit no mechanic by id (Conqueror reforge items, Crisis Fragments, Origin items, fluxes) are not in any.
- [ ] Author confirms the mechanic of each item ([issue 2](https://github.com/VictorCarvalho16/poe2-market-pulse/issues/2)): the first draft groups by internal id, which is a guess. Abyss includes the Abyssal Bench bones; Ritual holds the remaining omens; Liquid Verisium sits under Expedition.

### 09.3 · Publish farming.json per league (2026-12-21)

Issue [3](https://github.com/VictorCarvalho16/poe2-market-pulse/issues/3).

- [x] Red: UC-09.2 test failing for the missing file (the guard that `prices.json` and `leagues.json` do not change already passed)
- [x] Green: 118 tests pass, typecheck passes
- [x] Real data (copy of `data/raw` and `data/state`, 336 hours, 10 leagues): `prices.json` of every league and `leagues.json` are identical to a run of the previous code, apart from `updatedAt`
- [x] Conquerors of Wraeclast `farming.json`: 478,828 bytes, 191,991 bytes gzipped, under the 200 KB goal but with little margin (`prices.json` is 325,313 bytes); watch it if the list grows beyond 75 items

### 09.5 · "What to farm now" panel (2026-12-21)

Issue [5](https://github.com/VictorCarvalho16/poe2-market-pulse/issues/5).

- [x] Red: 3 UC-09.9 tests failing against a stub of `loadFarming`
- [x] Green: 129 tests pass, both typechecks pass
- [x] `FarmPanel` loads `farming.json` only for the selected league, after the prices, in its own request; a failure or a missing file shows nothing
- [x] Real data (copy of `data/raw` and `data/state`, up to 2026-12-21 19:00 UTC), Conquerors of Wraeclast: Abyss, Ritual, Delirium, Breach, Expedition, Essence, as expected
- [x] 375 px: no sideways scroll, the panel starts under the selectors; its links are keyboard-reachable
- [x] With `farming.json` deleted: no panel, and the table (42 rows), chart and converter work. Hidden for Forbidden Rites (ended) and Standard (under 100 Divine per mechanic)
