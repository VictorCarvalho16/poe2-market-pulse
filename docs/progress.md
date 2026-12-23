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
| 11 | [Plays](specs/11-plays.md) | done, awaiting author's try while playing and review of bases.json | 2026-12-20 |
| 12 | [Drops](specs/12-drops.md) | done, names filled, awaiting author's try of the filter in game | 2026-12-20 |
| 13 | [Easier on a phone](specs/13-phone.md) | done, awaiting author's try on a phone | 2026-12-22 |
| 14 | [What moved in 24h](specs/14-movers.md) | done, awaiting author's review | 2026-12-22 |
| 15 | [Item icons and motion](specs/15-icons-and-motion.md) | done, awaiting author's review | 2026-12-23 |

Deliveries 07 (AWS) and CI were dropped by the author on 2026-12-22, to keep the project simple and local.

## Waiting on the author

- 15: look at the icons and the three motions on your own screen and phone.
- 02: decide whether `sync` should give up after several failures in a row (offline, it retries every missing hour before ending).
- 03, 04, 06: one in-game check on Standard: three prices against the game or poe.ninja, and the 40 names and categories in [currencies.json](../src/catalog/currencies.json). It closes all three.
- 05: try the page on your own screen and phone.
- 08: try the converter, row trends and favourites while playing.
- 09: once the farming list exists, confirm in game which mechanic drops each item ([issue 2](https://github.com/VictorCarvalho16/poe2-market-pulse/issues/2)).
- 12: paste the drops filter block into the game once: it now holds hundreds of names, including gem names with a level such as "Uncut Skill Gem (Level 8)", which nobody has tried in a filter.
- 11: try the Plays tab while playing (do the first suggested spreads fill?), and add bases to `src/catalog/bases.json` after checking them in game.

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

### 03, 06, 11 and 12 · Clearer numbers, warnings and names (2026-12-22)

Asked by the author after a review of the page.

- [x] Red: 5 tests failing (UC-03.14, 06.3, 06.10, 09.3, 12.6), then green: 184 tests, typecheck and build pass. The published-shape tests of UC-06.10 and 12.1 now expect `tradedEx`
- [x] 24h volume and the farming ranking count what traded against Exalted and Divine together. Real data, Conquerors of Wraeclast: Essence 15,948 to 27,148 Divine, Expedition 43,488 to 59,638; same ranking, and every price and warning unchanged
- [x] Old data names its age and the command, once per page; the Plays tab no longer repeats it
- [x] All 648 traded items outside the catalog have their in-game name; no derived name is left in Plays or Drops
- [x] Browser at 1280 and 375 px: no sideways scroll, no console errors, no banner on fresh data, the banner on data made 20 hours old

### 13 · Easier on a phone (2026-12-22)

- [x] Red: UC-13.1 and the two UC-05.7 round trips failing, because the tab is now part of the view; then green: 185 tests, typecheck and build pass
- [x] Browser at 375 px, no sideways scroll on any tab and no console errors: the chart opens under the tapped row with both in view, closes on a second tap and moves to another row; the star is 44 × 44 px and does not select; Plays is 1,389 px tall with 12 closed spreads (it was 7,005 px with the drops); Drops is 1,909 px and is still open after a load from its link
- [x] Browser at 768 and 1280 px: the chart stays outside the table, as in spec 10; the star is 32 × 32 px
- [x] Found there: the larger star pushed long names to a second line, and the scroll to the chart waited for an animation frame that sometimes came late. Both fixed

### 09 · Refresh keeps going when hours fail (2026-12-22)

- [x] UC-09.10 changed at the author's word: `price` runs with the stored hours even when some failed, then the missing ones are named and the exit code is 1. The test that expected `price` to be skipped was replaced. An error that stops `sync` still skips `price`
- [x] Red: 2 tests failing, then green: 187 tests, typecheck and build pass
- [x] Tried on a copy of the data with two hours removed and a network that always fails: prices rebuilt, both hours named, exit 1

### 14 · What moved in 24h (2026-12-22)

- [x] Red: 5 of 6 tests failing; "Divine never traded" passes against the stub by construction (it expects empty lists). Then green: 193 tests, typecheck and build pass
- [x] Real data: Conquerors of Wraeclast, its hardcore league and Early Access list 3 rises and 3 falls each; Standard and Hardcore have nothing that qualifies, so no panel
- [x] Browser at 375 and 1280 px: no sideways scroll; the panel is 277 px tall on a phone; choosing a currency hidden by a search clears the search and shows its row and chart

### 09 · Comparison bar (2026-12-22)

- [x] Red: UC-09.11 failing, then green: 194 tests, typecheck and build pass
- [x] Browser at 375 and 1280 px: the bars follow the ranking, no sideways scroll

### 09 · One command for a normal day (2026-12-22)

- [x] Red: 3 tests failing (UC-09.12, with fake git, npm and curl), then green: 197 tests and typecheck pass
- [x] Run for real from another folder: code, packages and prices updated and the page served; a second run while it was open only asked for a reload

### 11 · Sell at the average (2026-12-23)

Reported by the author: Runic Alloy bought at the suggested 13 per Divine could not be sold at the suggested 10; the market was at 14.

- [x] Reproduced from the stored hours: the data was about 30 minutes old. The suggested sell price was the best trade of a typical hour, on an item that was getting cheaper, and 10 per Divine only traded again about 11 hours later
- [x] The sell price is now the median hourly average (11.5 per Divine in that case, a 13 % spread instead of 30 %). Red: 7 tests failing, then green: 199 tests, typecheck and build pass
- [x] Replayed on 8 days of Conquerors of Wraeclast: after the buy price traded, the sell price traded within 12 hours in 95 % of cases (86 % before), 89 % when the item had fallen more than 5 % (77 % before); 21 % fewer suggestions. A price that traded does not prove an order would have filled
- [ ] Author tries it while playing

### 11 · Live prices typed by hand (2026-12-23)

Asked by the author, after logging in to a GGG account was ruled out: registration of new applications is still closed, PoE2 stashes are not in the API, and no login gives live exchange prices (docs read 2026-12-23).

- [x] Red: 4 UC-11.12 tests failing, then green: 203 tests, typecheck and build pass
- [x] Browser at desktop width and 375 px: no sideways scroll, no console errors; loss, thin, good and "costs more than the order can use" all show
- [ ] Author tries it while playing

### 09 · Start names the copy behind an open page (2026-12-23)

- [x] Reported by the author's run: `npm start` said "already running: reload" while the open page came from another copy of the project, with the old code and prices
- [x] Red: 1 of 2 new UC-09.12 tests failing (the other guards the same-copy message), then green: 205 tests and typecheck pass
- [x] Tried against the page really open from the other copy, with git and npm replaced: it names that folder

### 15 · Item icons and motion (2026-12-23)

- [x] Author's decisions: GGG's item art is used, locally only (reverses spec 04); motions 1, 2 and 3
- [x] Red: 19 tests failing for missing behaviour, the 205 older ones passing, typecheck passes with stubs. "An error thrown by sync also skips the icons" passes against the stub by construction
- [x] Found while writing them: `price` rebuilds `data/public` from scratch and would delete the icons every time (UC-15.6)
- [x] Author approved the tests
- [x] Green: 226 tests, typecheck and build pass. One test was added on the way: after 5 requests in a row without an answer no more are made, or a source that hangs would hold up `npm start`
- [x] Real download: 630 pictures for 688 items in 2 minutes, 4.6 MB on disk, none missing; a second run made no request in 0.2 s; `price` kept them; git sees no image
- [x] Browser at 375, 900 and 1280 px: no sideways scroll, no console errors, no icon from another site; without `icons.json` the page has no icons and works; a deleted picture leaves an empty space, not a broken image
- [x] Motion: pinning slides the rows, the display currency fades the prices, the chart fades in on a phone. With less motion simulated for the page's code, pinning is immediate; the chart's fade is behind a CSS media query, not tried with the system setting on
- [x] Found there: names wrapped under their icon, and long ones under the star on a wide screen. Icon and name are now one unit, and the star has its own column at every width
- [x] The author stopped the first download, taking its silence for a hang. It now says how many pictures are done and keeps the index up to date (UC-15.11). Red: 2 tests failing, then green: 228 tests and typecheck pass. Stopped for real with Ctrl+C half way: every picture was in the index, and the next run went on from there
- [ ] Author looks at it on their own screen and phone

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
### 11 · Plays (2026-12-19)

Written as specs 09 and 10 on a branch of its own and merged on 2026-12-22, after other work had taken those numbers, so they became 11 and 12. `refresh` existed on both sides: the one of UC-09.10 stayed (`price` only after a clean `sync`), and the two tests of the other version went with it.

Asked by the author: what to trade with the Chaos, Exalted and Divine they hold, and which bases to pick up. Thresholds proposed and accepted the same day.

- [x] Measured on Conquerors of Wraeclast, 2026-12-19 18:00 UTC: a 9 % Chaos/Exalted/Divine triangle; single-hour gaps of 1,300–3,000 % that are one-off trades
- [x] Red: 24 tests failing for missing behaviour, 110 older ones passing; typecheck passes with stubs
- [x] Two UC-09 tests pass against the stub by construction ("the losing direction is not listed", "no Divine price, no trip"): both expect an empty list
- [x] Author approved the tests
- [x] Green: 134 tests pass, typecheck and build pass. UC-11.2 fixed first: its "unpriced" pair used a rune that had a price that hour
- [x] `refresh --days 1` against the real API: 24 hours, 6 leagues; `pairs.json` is 0.9 MB for Conquerors of Wraeclast
- [ ] **Real-data check failed.** 883 trips, the top ones at 1,000–20,000 %. Causes found in the raw hours:
  - fat-finger trades at the default 1:1 ratio (5 Divine for 5 Distilled Emotions), which pass the volume threshold;
  - steps whose `get` side has no stock at all (Lesser Jeweller's Orb for Divine: Divine stock 0 all hour), so nobody can fill them;
  - the hourly average sits inside a wide spread (Chaos/Exalted traded from 1:10 to 1:16 in every hour). The 3–16 % Chaos/Exalted/Divine gap persisted for all 24 hours, so it is the spread a maker can earn if filled, not a trade anyone can take.
  - A stock rule plus an hour-agreement rule still leave 644 trips, all of them "buy with Exalted, sell for Chaos or Divine": the same spread bias.
- [x] Author chose option A (2026-12-20): spreads to work with buy and sell orders. Round trips dropped
- [x] Measured for spreads (3 hours to 2026-12-20 01:00 UTC): in liquid markets the hourly lowest/highest prices sit within a few % of the average (Mirror −5/+4 %); some are set by a stray trade (Orb of Annulment/Chaos low at 18 % of the average). 737 markets with a core side had 5+ Divine an hour and stock on both sides
- [x] Red: the round-trip tests (UC-11.3 to 09.8) were removed with the behaviour they covered, replaced by spread tests; UC-11.2 extended with price range and stock. 14 tests failing for missing behaviour, 123 passing. "No Divine price, no spread" passes against the stub by construction
- [x] Author approved the tests and thresholds
- [x] Green: 137 tests pass
- [x] Real data (24 hours to 2026-12-20 01:00 UTC): 315 spreads, 142 of them over 50 %, topped by whole-number steps (Perfect Orb of Transmutation bought at 1 and sold at 3 Chaos). The stray-trade limit went from 2× to 1.15×, with a test for that case that fails at 2×: 81 spreads, the widest 26 % (Rune Upgrade in Exalted, 112,059 Ex an hour)
- [x] Headless Chrome at 1280 and 375 px: no sideways scroll; the banner, orders, volume and drift show. Found there: with 500 Exalted the tab said "put 500 Exalted" on an omen at 2,981. Red then green: orders are sized in whole items and a spread you cannot afford once is hidden (138 tests)
- [x] `pairs.json` is 1.4 MB for Conquerors of Wraeclast
- [x] Absent Amulet removed from `bases.json` at the author's word (a league-mechanic base, never plain); the list is empty until the author adds checked bases

### 12 · Drops (2026-12-20)

Asked by the author: refresh should also tell which drops are worth picking up. Minimum value 1 Exalted, bases kept manual (poe.ninja answered HTTP 403 to automated requests and documents no API).

- [x] Red: 10 tests failing for missing behaviour, 138 passing
- [x] Author approved the tests and thresholds
- [x] Green: 148 tests pass, typecheck and build pass
- [x] Real data (Conquerors of Wraeclast, 2026-12-20 00:00 UTC): 682 priced items, 404 drops at 1 Exalted (217 at 20), topped by Mirror of Kalandra (23 sold an hour) and Hinekora's Lock (75); `items.json` is 0.2 MB
- [x] Headless Chrome at 1280 and 375 px: the table, badge, count of items waiting for a name and the block show. Found there: the minimum field's line overflowed at 375 px (it inherited `white-space: nowrap`); fixed, no sideways scroll
- [ ] 371 of the 404 drops have derived names, so the filter block holds 33 items until the author names more
- [x] `names todo` (UC-12.7, asked by the author): red then green, 151 tests. On real data it lists Uul-Netol's Embrace (50,762 Ex), a Vault Key (43,073 Ex) and Atziri's Communion first, each with a line to paste
