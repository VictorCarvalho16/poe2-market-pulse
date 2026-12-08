# 03 · Pricing

**Goal:** for each league, currency and hour, one price in Exalted that can be explained from the raw data.

## Price rules

1. **Price of an hour** is the volume-weighted average: `quote volume / currency volume`.
   Example (Forbidden Rites, 2026-11-27): 105031 Exalted / 238 Divine = 441.3 Exalted per Divine.
2. **Source market.** Use `currency|Exalted`, or `currency|Divine` converted with the Divine rate of the same hour. When both traded, use the one with the larger traded value in Exalted.
3. **Exalted** is always 1. **Divine** comes from the `Divine|Exalted` market.
4. **Range.** Convert `lowest_ratio` and `highest_ratio` to prices, then take the min and max. The field names do not follow price order.
5. **No trade, no price.** Zero volume leaves a gap. Never carry a price forward or divide by zero.
6. **Low confidence** when the traded value in the hour is under 100 Exalted. This threshold is a first guess, kept in one constant.
7. Only `currency|Exalted` and `currency|Divine` are used. No longer chains.

## Display values

Computed by the page (spec 05) from the published series:

- Divine view: `price in Exalted / Divine rate of that hour`. Without a rate, that hour has no Divine price.
- 24h change: latest price against the one 24 hours earlier (up to 3 hours off), computed in the displayed currency. Otherwise empty.

## Leagues

- Private leagues (name ending in `(PL12345)`) are ignored.
- The default league is the one with the most markets in the newest hour. No league name is written in code.

## Output

`cli.ts price` rebuilds everything from the raw files, so a rule change only needs a rerun.

```
data/public/leagues.json                 [{ slug, name, markets }], default first
data/public/<slug>/prices.json
  { updatedAt, lowConfidenceBelowEx, hours: [unixHour], divineRate: [number|null],
    currencies: [{ id, priceEx: [number|null], lowEx: [...], highEx: [...], volumeEx: [...] }] }
```

All arrays line up with `hours`.

Cases and their tests: [use cases](../use-cases/03-pricing.md).

## Done when

- [x] Tests cover each numbered rule, using small fixtures taken from real responses
- [x] Running `price` twice on the same input gives the same output, apart from `updatedAt`
- [ ] Three currencies checked by hand against the in-game exchange or poe.ninja, differences noted
