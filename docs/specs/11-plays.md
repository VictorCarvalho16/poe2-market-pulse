# 11 · Plays

**Goal:** a player with little time keeps a second screen open that says which liquid markets have a spread worth working with buy and sell orders, sized to the Chaos, Exalted and Divine they hold, and which item bases are worth picking up.

Asked by the author on 2026-12-19. Decisions taken that day are in the tables below.

This spec brings in "trading advice", which [the specs README](README.md#out-of-scope-for-the-first-version) left out of the first version.

## Problem Statement

The page shows what each currency is worth, but not what to *do* with it. The markets with room to earn are often items the catalog leaves out: omens, runes, gems and essences. A Conquerors of Wraeclast hour (2026-12-19, 18:00 UTC) has 694 traded items and 3,288 markets, against 40 currencies in the catalog.

### First design: round trips (dropped)

The first version of this spec looked for round trips (Chaos → X → Divine → Chaos) priced at each market's hourly average. It was built and its tests passed, but the check on real data (24 hours, 2026-12-19/20) showed it cannot work:

- 883 trips, the top ones at 1,000–20,000 %.
- **Fat-finger trades.** 5 Divine traded for 5 Distilled Emotions at the exchange's default 1:1 ratio. They pass any volume threshold.
- **Steps nobody can fill.** Selling Lesser Jeweller's Orbs for Divine at 165:1 traded, but the Divine stock in that market was 0 all hour.
- **The average sits inside the spread.** The Chaos/Exalted/Divine gap stayed between 3 and 16 % in every one of the 24 hours. A real gap would have been closed. It is what a maker earns when their orders fill, not a trade anyone can take.

The hourly data cannot show trades to take now. It can show where trades happen and how far apart they are.

### What the data does show

Per market and hour the API gives the traded volume of each side, the lowest and highest ratio traded, and the lowest and highest stock on offer. Measured on the last 3 hours of 2026-12-20 01:00 UTC:

- **In liquid markets the hourly range is a usable spread.** Taking the median over 3 hours of each hour's lowest and highest price, Mirror of Kalandra traded from 5 % under to 4 % over its average, and Atziris Communion from 1 % under to 1 % over. Several omens and gems traded within 3–12 %.
- **Some ranges are set by a stray trade.** Orb of Annulment/Chaos had a typical low of 18 % of its average; Perfect Exalted Orb/Divine 54 %. These must be left out, not read as a spread.
- 737 markets with a core currency on one side had at least 5 Divine traded per hour and stock on both sides; 371 of those moved less than 10 % over the 3 hours.

## Solution

- **`npm run refresh`** runs `sync` then `price` in one go, when the player asks. Nothing runs on its own.
- **Pricing publishes pairs.** For every market of a league, the last 6 hours of: average rate, lowest and highest price traded, lowest stock of each side, and the value traded in Exalted. Items outside the catalog get a name derived from their id, marked as not reviewed.
- **A "Plays" tab** lists *spreads*: an item traded against Chaos, Exalted or Divine (the quote), with a suggested buy order at the typical low and sell order at the typical average (the typical high until 2026-12-23). The gain is earned only if both orders fill, and the page says so.
- **Balances.** The player enters how many Chaos, Exalted and Divine they hold. A spread is offered only if they hold its quote currency. The order size is capped by the balance and by the market's volume, and the gain for that size is shown.
- **Bases.** A hand-written `bases.json`, reviewed by the author, lists item bases worth picking up and the minimum item level. The Drops tab (the Plays tab until [spec 13](13-phone.md)) shows them and copies a loot filter block for them.

## Decisions (2026-12-19)

| Topic | Decision |
|-------|----------|
| Plays | Spreads to work with orders (option A, after the round-trip check failed). |
| Bases | A hand-curated list in the repository, reviewed by the author. No live price, since no permitted source has item prices (see [api-notes](../api-notes.md#not-available-for-this-project)). |
| Items in plays | Every traded item. Names from the catalog when present, otherwise derived from the id and marked "name not reviewed". |
| Where | A new "Plays" tab in the existing page. |
| Budget | A balance per core currency (Chaos, Exalted, Divine), kept in the browser. |
| Update | Only when asked, with `npm run refresh`. |

### Thresholds (accepted by the author 2026-12-20; stray-trade limit tightened after the real-data check)

| Topic | Proposal |
|-------|----------|
| Hours | The last 3 published hours; the market must have traded in all 3. |
| Minimum volume | 5 Divine's worth per hour (median of the 3 hours). The round-trip check showed 1 Divine lets one-off trades through. |
| Stray trades | A market whose typical low is under its average / 1.15, or whose typical high is over its average × 1.15, is left out. The author accepted 2× on 2026-12-20; the real-data check the same day showed 2× lets whole-number steps through (Perfect Orb of Transmutation bought at 1 and sold at 3 Chaos around an average of 2, listed as 200 %), so it was tightened to 1.15, which capped a listed spread near 32 % (15 % since the sell price is the average). |
| Two-sided | Both sides had stock on offer through the newest hour (lowest stock above 0). |
| Drift | Left out when the hourly average moved more than 10 % over the 3 hours: holding the item is a bet on the price. |
| Sell price | The median of the hourly averages. It was the typical high until 2026-12-23, when the author bought Runic Alloy at the suggested 13 per Divine and found the market at 14, not the suggested 10: the high is the best trade of an hour, and few reach it. |
| Minimum spread | 5 % from the buy to the sell price, after the gold fee when one is entered (two orders, so twice the fee). |
| Size cap | 10 % of the market's median hourly volume, in the quote currency. |

## User Stories

1. As a player, I want one command to bring the data up to date, so that I can refresh before a session without remembering two.
2. As a player, I want the Plays tab to list liquid markets with a spread worth working, so that I know where to place orders.
3. As a player, I want each spread written as two orders ("Buy order: pay at most 15 Chaos Orb for 1 Omen…", "Sell order: ask at least 16.4 Chaos Orb for 1 Omen…"), so that I can enter them in the Currency Exchange without arithmetic.
4. As a player, I want markets set by a stray trade, one-sided markets and fast-moving markets left out, so that I don't work a spread that isn't there.
5. As a player, I want to enter my Chaos, Exalted and Divine, so that I only see spreads I can fund.
6. As a player, I want each order sized to my balance and to what the market trades, so that the gain shown is one I can reach.
7. As a player, I want spreads ordered by gain for my size, so that the first one is the best use of my currency.
8. As a player, I want the spread shown before the gold fee, and after it when I enter one, so that I know what it really costs.
9. As a player, I want to be told the gain only comes if both orders fill, how much the market trades per hour, and how old the data is, so that I check the live book in game first.
10. As a player, I want items outside the catalog named readably and marked "name not reviewed", so that I can find them in game and know the name may be off.
11. As a player, I want my balances kept between visits, so that I don't type them each session.
12. As a player, I want a list of bases worth picking up, with the minimum item level, so that I know what to keep from the ground.
13. As a player, I want to copy a loot filter block for those bases, so that I can paste it into my filter.
14. As the author, I want the bases list validated like the catalog, so that a typo fails the build instead of producing a wrong filter.

## Implementation Decisions

**Data flow.** `collect -> pricing -> web`, as before. Pricing publishes the pairs; the web domain finds the spreads, because the balances live in the browser.

**Refresh.** `refresh` calls `sync` with the default window and then `price`. Since the merge of 2026-12-22 it is the command of [spec 09](09-what-to-farm.md): `price` runs even when some hours failed, and those are named.

**Pairs (pricing).** New file `public/<league>/pairs.json`:

```ts
type PairsFile = {
  updatedAt: string;
  hours: number[];                  // the last 6 stored hours, oldest first
  names: Record<string, { name: string; reviewed: boolean }>;
  pairs: {
    a: string; b: string;           // item ids, as in market_pair
    // per hour, null when it didn't trade; prices are "b per a"
    rate: (number | null)[];        // volume_traded[b] / volume_traded[a]
    low: (number | null)[];         // lowest price traded, from lowest_ratio and highest_ratio
    high: (number | null)[];        // highest price traded
    stockA: (number | null)[];      // lowest_stock[a]
    stockB: (number | null)[];      // lowest_stock[b]
    volumeEx: (number | null)[];    // value traded, in Exalted
  }[];
};
```

A ratio object `{a: x, b: y}` is the price `y / x`. `low` and `high` are the smaller and larger of the two ratio objects' prices. `volumeEx` uses that hour's Exalted price of `b` (or `a`) from `priceHour`. A pair is left out when neither side can be valued in Exalted.

**Derived names.** From the last segment of the id: split on case changes and between letters and digits ("OmenOnAbyssRerollOptions" → "Omen On Abyss Reroll Options", "RuneSpecial12" → "Rune Special 12"). Catalog names win.

**Spreads (web domain, `plays.ts`).** Every pair with a core currency on one side is read as an item `X` priced in quote `Q`. When both sides are core currencies, the one worth more in Exalted is the quote; in Conquerors of Wraeclast that gives Exalted in Chaos, Exalted in Divine and Chaos in Divine. Prices are turned into "Q per X" when the pair is stored as `Q|X`.

Over the last 3 hours of the file, with every threshold above met:

- `mid` = median of the hourly averages; `low`, `high` = medians of the hourly lowest and highest prices.
- `spread = mid / low − 1`; `spreadAfterFee = spread − 2 × fee`.
- `drift = max / min of the hourly averages − 1`.
- `size` = units of `Q` to put in the buy order: the whole items at `low` that fit in `min(balance(Q), 10 % of the median hourly volume in Q)`, times `low`. A spread whose item costs more than that is hidden: the browser check showed "put 500 Exalted" on an omen at 2,981. `gain = size × spreadAfterFee`; `gainEx = gain × price of Q in Exalted`.

Ordered by `gainEx` when any balance is entered, by `spread` otherwise.

**Order text.** "Buy order: pay at most N Q for 1 X" with N = `low`, "Sell order: ask at least N Q for 1 X" with N = `mid`. When N is under 1, the order is turned around: "Buy order: get at least N X for 1 Q" with N = 1 / `low`, "Sell order: give at most N X for 1 Q" with N = 1 / `mid`. N is rounded like the page's prices.

**Live prices (2026-12-23).** Each spread has two fields, buy and sell, for the prices the player reads in game, typed the way each order is written. `atLivePrices` gives the spread, the gain for the same budget and a verdict: loss (zero or less after the fee), thin (under the 5 % minimum) or good. They are typed by hand because no documented endpoint has the live book, and they are not kept, since a live price is old by the next visit.

**Bases.** `src/catalog/bases.json`: `{ base, slot, minItemLevel, tier: "top" | "good", note, source }[]`, checked by a `validateBases` like `validateCatalog`. `price` copies it to `public/bases.json`. The filter block:

```
Show # poe2-market-pulse: <tier> bases
    BaseType == "<base>" "<base>" ...
    ItemLevel >= <n>
    SetFontSize 45
    SetBorderColor 255 200 0
```

One block per tier and `minItemLevel`: top tier first, higher item level first within a tier. The good tier uses `SetFontSize 40` and `SetBorderColor 200 200 200`. Only bases that drop plain and that the author has checked in game go in the list. Absent Amulet was listed first from a guide and removed on 2026-12-20: it comes from a league mechanic and cannot be found as a plain base.

**Display.** The tab reuses the league select and display currency. Balances and the fee are three number fields and one optional field above the list, kept in `localStorage` (as favourites are). A line above the list: "A spread pays only when both your orders fill. These are past trades: check the live book in game before placing them." The age of the data is in the page's own banner Each spread shows the volume traded per hour and the drift.

## Testing

Seams:

- `deriveName` (id → readable name).
- `buildPairs` (raw hours → `PairsFile`) with fixtures.
- `findSpreads` (pairs, balances, fee → ordered spreads with orders).
- `validateBases` and `filterBlock`.
- The balances store, with a fake storage.
- `refresh` with a fake `fetch`.

Fixtures reproduce the measured cases: a liquid omen with a tight range, a range set by a stray trade, a one-sided market (no stock of the quote), a fast-moving market and a thin one.

Display is checked in a browser at 375 px and by keyboard, as in spec 05.

Cases and their tests: [use cases](../use-cases/11-plays.md).

## Out of scope

Live order book (the API has none), automatic refresh, item prices for bases, alerts, fill probability or time, quotes other than Chaos, Exalted or Divine, round trips across markets.
