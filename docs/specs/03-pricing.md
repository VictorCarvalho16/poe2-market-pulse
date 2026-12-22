# 03 · Pricing

**Goal:** for each league, currency and hour, one price in Exalted that can be explained from the raw data.

## Price rules

1. **Price of an hour** is the volume-weighted average: `quote volume / currency volume`.
   Example (Forbidden Rites, 2026-11-27): 105031 Exalted / 238 Divine = 441.3 Exalted per Divine.
2. **Source market.** Use `currency|Exalted`, or `currency|Divine` converted with the Divine rate of the same hour. Each currency keeps **one market for its whole series**: the one in which more units traded over the 7 days up to the league's newest hour (over the whole series if it traded in neither during those days). An hour without trade in that market has no price.
   Until 2026-12-22 the larger market was chosen hour by hour. The two markets pay different prices (Artificer's Orb: 0.82 Exalted in one, 2.02 in the other, in the same hour), so the price jumped whenever the choice changed. Units decide and not value, because value favours the dearer market: Vaal Arcanist's Infuser traded 19,755 units against Exalted and 5,519 against Divine in 7 days, yet Divine led in value.
3. **Exalted** is always 1. **Divine** comes from the `Divine|Exalted` market.
4. ~~**Range.**~~ Removed by [spec 06](06-launch-readiness.md): the single-trade range misled more than it informed. The page shows the range of hourly prices instead.
5. **No trade, no price.** Zero volume leaves a gap. Never carry a price forward or divide by zero.
6. **Low confidence.** Each hour's traded value is published, with the threshold `lowConfidenceBelowDiv` (1 Divine). The page decides what is doubtful: see [spec 06](06-launch-readiness.md).
7. Only `currency|Exalted` and `currency|Divine` are used. No longer chains.

## Display values

Computed by the page (spec 05) from the published series:

- Divine view: `price in Exalted / Divine rate of that hour`. Without a rate, that hour has no Divine price.
- Price, 24h change, 24h low–high and low confidence: medians over a few hours, defined in [spec 06](06-launch-readiness.md).

## Leagues

- Private leagues (name ending in `(PL12345)`) are ignored.
- Leagues are ordered by markets in the newest hour; the page opens on the first one still trading ([spec 06](06-launch-readiness.md)). No league name is written in code.

## Output

`cli.ts price` rebuilds everything from the raw files, so a rule change only needs a rerun.

```
data/public/leagues.json                 [{ slug, name, markets, lastTradedHour }], busiest first
data/public/<slug>/prices.json
  { updatedAt, lowConfidenceBelowDiv, hours: [unixHour], divineRate: [number|null],
    currencies: [{ id, name, category, priceEx: [number|null], volumeEx: [...], tradedEx: [...] }] }
```

All arrays line up with `hours`. `volumeEx` is the value traded in the market behind the price; `tradedEx` adds the other one.

Cases and their tests: [use cases](../use-cases/03-pricing.md).

## Done when

- [x] Tests cover each numbered rule, using small fixtures taken from real responses
- [x] Running `price` twice on the same input gives the same output, apart from `updatedAt`
- [ ] Three currencies checked by hand against the in-game exchange or poe.ninja, differences noted
