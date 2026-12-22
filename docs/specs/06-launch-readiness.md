# 06 · Launch readiness

**Goal:** a stranger opening the public page can trust the headline numbers, understands why a price is flagged, and never sees an instruction meant for the developer.

Decided with the author on 2026-12-08. Measured on the data of that day (Standard, newest hour 13:00 UTC).

## Problem Statement

The page works locally, but it is not ready for visitors:

- The price is a single hour's average, and the 24h change compares two single hours. Hourly averages swing a lot even in busy markets: across the last 3 traded hours in Standard, Regal Orb ranged 811 %, Perfect Orb of Transmutation 1,695 %, Vaal Arcanist's Infuser 21,062 %. One odd hour moves both headline numbers.
- The 24h range shows the most extreme single trades (Divine from 120 to 5,000 Exalted), not how the price moved.
- "Low volume" means under 100 Exalted traded in the latest hour. That is 0.06 Divine in Standard, so it flags almost nothing, and an Exalted is worth very different amounts across leagues.
- The challenge leagues (Runes of Aldur, Forbidden Rites and their hardcore versions) have had no markets since 2026-12-07 21:00 UTC. The page still offers them as if current, with 16-hour-old prices and no explanation.
- The "no data" and stale screens tell the visitor to run `npm run sync`.
- Nothing on the page explains how a price is produced, which is the most interesting part of the project.

## Solution

- **Price** is the median of up to the last 3 traded hours within the last 6 hours. **24h change** compares it with the same median about 24 hours earlier.
- **24h low–high** is the range of hourly prices over the last 24 hours.
- **Low confidence** is one badge that says why in words: little traded (under 1 Divine's worth across the price's hours), fewer than 3 hours, or hours that disagree by more than 2×.
- **Leagues** that have not traded for 24 hours are grouped as "Ended or inactive" and show a banner when opened.
- **Messages** are written for visitors. Developer hints appear only in a development build.
- **A "How prices are calculated" panel** under the table explains all of the above.

## User Stories

1. As a player, I want the headline price to ignore a single unusual hour, so that I don't sell or buy on a spike.
2. As a player, I want the price to use only recent hours, so that it reflects the market I am trading in now.
3. As a player, I want a price built from fewer than 3 hours to be flagged, so that I know it rests on little evidence.
4. As a player, I want the 24h change to compare two smoothed prices, so that an arrow means a real move and not one odd hour.
5. As a player, I want the 24h change to stay empty when there is no price around 24 hours ago, so that I am not shown a made-up trend.
6. As a player, I want the 24h low–high to show the range of hourly prices, so that I see how far the price actually moved.
7. As a player, I want the low–high column to explain itself on hover or focus, so that I don't mistake it for single trades.
8. As a player, I want every number on a row to follow the currency I picked (Exalted, Divine, Chaos, Mirror), so that the row is consistent.
9. As a player in a thin league, I want a price flagged when less than 1 Divine's worth traded behind it, so that I treat it with care whatever the league's Exalted is worth.
10. As a player, I want a price flagged when its hours disagree by more than 2×, so that I know the market has not settled.
11. As a player, I want one badge that lists every reason in words, so that I understand the warning without decoding colours or icons.
12. As a player, I want the badge to link to the explanation, so that I can learn what the rule means.
13. As a player in a league where Divine rarely trades, I want prices still judged against a recent Divine price, so that thin leagues are not all flagged for one quiet hour.
14. As a player in a league where Divine never traded, I want every price flagged with "no Divine price to judge volume", so that the page is honest about what it cannot check.
15. As a player, I want a row whose newest price is more than 3 hours old to say how old it is, so that I don't trust a stale number.
16. As a player, I want the page to open on the busiest league, so that I see live prices without choosing.
17. As a player, I want ended or inactive leagues grouped apart in the league selector, so that I don't pick one by mistake.
18. As a player who opens an inactive league, I want a banner saying when it last traded and that it may have ended, so that I understand why the numbers are old.
19. As a visitor, I want a banner when the whole site has not updated for more than 3 hours, so that I know the delay is on the site's side.
20. As a visitor, I want the "no prices yet" screen to tell me prices update every hour, so that I know to come back rather than run a command.
21. As a visitor, I want a failed load to offer "Try again", so that I can recover without reloading by hand.
22. As the developer, I want the `npm run sync` and `npm run price` hints to appear in a development build, so that local setup stays self-explanatory.
23. As a player, I want a short "How prices are calculated" panel, so that I can judge whether to trust the page.
24. As a player, I want the panel closed by default, so that it doesn't push prices off the first screen.
25. As someone sharing the page, I want `#how-prices` to open the panel, so that I can link straight to the explanation.
26. As a reviewer, I want the panel's numbers (3 hours, 6 hours, 1 Divine, 2×) to come from the same constants the code uses, so that text and behaviour cannot drift apart.
27. As a keyboard or phone user, I want the badge, banners and panel to be reachable and readable at 375 px, so that the page stays usable beside the game.
28. As a player, I want the chart to keep showing each hour's price with gaps, so that I can see the raw movement behind the smoothed headline.

## Implementation Decisions

**Where the work happens.** Smoothing, range and confidence are computed in the web domain layer, in the displayed currency (the hours behind a price, its reasons and age are chosen from the Exalted series, so they do not change with the display currency), from the hourly series pricing already publishes. Pricing keeps publishing one price per hour, so the chart and the table read the same data. Data flow stays `collect -> pricing -> web`.

**Price.** Take the traded hours (non-empty values) within the 6 hours ending at the league's newest hour, keep the latest 3, and use their median. With 2 hours the median is their mean. With none, the row has no price.

**24h change.** Anchor at the newest hour used for the price, minus 24 hours. Take up to 3 traded hours nearest to that point, within ±3 hours, and use their median. Change = (price − earlier) / earlier, as a percentage. Empty when either side is missing.

**24h low–high.** Min and max of the hourly prices in the 24 hours up to the league's newest hour, in the displayed currency. 24h volume is the sum over the same 24 hours of what traded against Exalted and Divine together (since 2026-12-22; before, only the market behind the price).

**Low confidence.** A row carries a list of reasons instead of a true/false flag:

- `thin`: traded value across the hours used for the price is under `lowConfidenceBelowDiv` (1) Divine.
- `few-hours`: the price uses fewer than 3 hours.
- `disagree`: the highest of those hourly prices is more than 2× the lowest.
- `no-divine`: no Divine rate is available to judge volume. This replaces `thin`.

The Divine rate used for `thin` is the Divine price computed the same way (median of the last 3 traded hours), but allowed to look back over the whole published series. Exalted itself is never flagged.

**Age.** Unchanged in meaning: hours between the newest hour used for the price and the league's newest hour. Shown as "⏱ Nh old" above 3 hours.

**Three warnings, independent of each other:**

| Scope | Condition | Shown as |
|-------|-----------|----------|
| Site | the newest hour across all leagues ended more than 3 hours ago | banner: "This data is 5h old. Run `npm run refresh`, then reload the page." (Changed 2026-12-22: nothing updates on its own.) |
| League | no market in the last 24 hours | listed under "Ended or inactive" in the selector; banner: "No trades since 7 Dec, 21:00. This league may have ended." |
| Row | age above 3 hours | "⏱ Nh old" badge |

**Default league.** The league with the most markets in the newest hour, as spec 03 already orders them. An inactive league is never the default, and a new league becomes the default by itself once it is the busiest.

**Published JSON.** The league file loses `lowEx` and `highEx` per currency, and `lowConfidenceBelowEx` becomes `lowConfidenceBelowDiv`. `HourPrice` and `CurrencySeries` lose the range fields. The league index keeps `markets` per league and gains the newest hour in which the league traded, so the page can tell inactive leagues apart without loading their files.

**Messages.** "No prices yet" names the command that builds them. A failed request names the problem and offers "Try again". Since 2026-12-22 commands are always shown, because the page only runs on the player's own machine.

**Panel.** A `<details>` section under the table, above the footer, closed by default and opened when the URL fragment is `#how-prices`. The low-confidence badge and the low–high column header link to it. Its limits are read from the same constants as the domain code. Agreed wording:

> **How prices are calculated**
> - Prices come from Path of Exile 2's in-game Currency Exchange, published hourly by GGG.
> - For each hour, a currency's price is the average rate paid in one market, against Exalted or Divine, converted to Exalted. It is always the same market, the one where more units traded over the last 7 days, because the two can pay quite different prices. (Changed 2026-12-22, UC-03.13.)
> - The **price** shown is the median of the last 3 hours in which it traded, within the last 6 hours. One unusual hour can't move it.
> - **24h change** compares that with the same median about 24 hours earlier.
> - **24h low–high** is the range of hourly prices, not single trades.
> - **⚠ Low confidence** means less than 1 Divine's worth traded across those hours, or fewer than 3 hours traded, or those hours disagree by more than 2×. In a league where Divine never traded, volume can't be judged, and the badge says so.
> - The chart shows each hour's price, with gaps where nothing traded.

**Docs.** Spec 03's range and low-confidence rules and spec 05's 24h change and range lines are updated to point here.

## Testing Decisions

- Tests check what a caller sees, not how it is computed: given a published league file and a unit, the rows; given the league index and a time, the warnings and the default league; given raw markets, the published JSON. No test reaches into helpers.
- Seams, all existing:
  1. `toRows(prices, unit)`: median price, 24h change, low–high, volume, reasons, age, in every display unit. Prior art: the UC-05.1–05.4 tests over a small hand-built league.
  2. The view functions: the site-delayed check, inactive leagues, the default league. Prior art: the UC-05.7 and UC-05.8 tests.
  3. The pricing build: range fields removed, `lowConfidenceBelowDiv` published, newest traded hour in the league index. Prior art: the pricing build and leagues tests with their market fixtures.
- Tests are named `UC-06.<n>` after the use cases in `docs/use-cases/06-launch-readiness.md`, written and seen failing before the implementation.
- Cases worth a test of their own: a spike in one of 3 hours leaves the price unchanged; 2 hours give a mean and the `few-hours` reason; hours outside the 6-hour window are ignored; the 24h baseline is up to 3 hours off; each reason alone and combined; Divine found 10 days back; Divine never traded; a league quiet for 23 versus 25 hours; site delayed at 3 hours exactly.
- Banners, the panel and the dev-only hints are display-only, checked in a browser at 375 px and by keyboard, as in spec 05.
- Tests never call the real API; `npm test` and `npm run typecheck` pass.

## Out of Scope

- The in-game check of three prices and the 40 names. That is the author's task, done with a checklist on Standard (and a new league if one is live). It closes specs 03, 04 and 06.
- Merging the stacked branches into `main`. Housekeeping, done before this spec starts.
- Hosting and keeping data current unattended: out of the project since 2026-12-22.
- A converter, sparklines in rows and favourites: [spec 08](08-after-launch.md).
- Changing how one hour is priced (spec 03 rules 1, 2, 3, 5 and 7 stay).

## Further Notes

- Measured on 2026-12-08 in Standard: under the 1 Divine rule, 3 of 40 currencies are `thin` (Orb of Transmutation, Orb of Augmentation, Lesser Jeweller's Orb). In Hardcore, 3 of 15. Divine traded in only 12 hours of Hardcore's 14 days, hence the 14-day look-back for the Divine rate.
- The challenge leagues ending makes the inactive-league case real today, not hypothetical.
- The limits (6 hours, 3 hours, 1 Divine, 2×, 24 hours) are first values chosen from one day of data. They live in one place so they can be tuned.
