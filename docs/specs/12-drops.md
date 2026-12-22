# 12 · Drops worth picking up

**Goal:** after each `refresh`, the player sees which stackable items dropping on the ground are worth at least a chosen value and sell quickly, and copies a loot filter block that highlights them.

Asked by the author on 2026-12-20, after spec 11.

## Problem Statement

The Currency Exchange trades 694 items in Conquerors of Wraeclast (2026-12-19), most of which drop on the ground: currencies, omens, runes, essences, soul cores, distilled emotions, catalysts, fragments and splinters. Which of them are worth stopping for changes every day, and the loot filter a player downloaded at league start does not follow.

Gear bases are not traded there. The only source of what builds use is poe.ninja, which refused automated requests (HTTP 403 on `/about`, `/poe2/builds` and `/poe2/economy`, 2026-12-20) and documents no API, so the ground rules keep it out. Bases stay in the hand-written `bases.json` of spec 11, which the author fills from poe.ninja in a browser.

## Solution

- **Pricing publishes every priced item.** Next to `prices.json` (the catalog), `items.json` holds every item that has an Exalted price, for the last 6 hours, in the same shape, each marked reviewed or not.
- **Reviewed names.** `src/catalog/names.json` maps item ids to their in-game names. On 2026-12-22 it was filled for all 648 traded items outside the catalog from `Metadata/Items/<id>` in `base_items.min.json` at repoe-fork.github.io/poe2, the source of [spec 04](04-catalog.md#name-accuracy); all 103 names the project already had agree with it. New items are added by the author. An item is reviewed when it is in the catalog or in that file; other names are derived (spec 11) and stay out of the filter, since a filter needs the exact name.
- **A "Drops worth picking up" section** in the Drops tab (the Plays tab until [spec 13](13-phone.md)) lists items worth at least the chosen value (1 Exalted by default) that trade steadily, most valuable first, with a button that copies the filter block.

## Decisions (2026-12-20)

| Topic | Decision |
|-------|----------|
| Minimum value | 1 Exalted by default, changed on the page and kept in the browser. |
| Bases | Stay manual, in `bases.json`, filled by the author from poe.ninja in a browser. |
| Filter names | Only reviewed names go in the filter block; the section says how many items wait for a name. |

### Thresholds (proposed, awaiting the author)

| Topic | Proposal |
|-------|----------|
| Price | The headline price of spec 06: median of up to 3 traded hours within the last 6. |
| Trust | Left out when spec 06 flags it as `thin` (under 1 Divine traded behind the price), `disagree` (hours more than 2× apart) or `no-divine`. |
| Hours | At least 2 traded hours: one hour is one trade nobody may repeat. |
| Sells quickly | At least 10 units traded per traded hour, on average over the hours behind the price. |
| Filter tiers | Worth 1 Divine or more: large text, gold border. The rest: smaller text, grey border (the two styles of spec 11). |

## User Stories

1. As a player, I want the drops list rebuilt by `refresh`, so that it follows the market without any other step.
2. As a player, I want only items worth at least my chosen value, so that I don't stop for cheap ones.
3. As a player, I want only items that trade steadily and in numbers, so that what I pick up sells.
4. As a player, I want the most valuable first, so that the list reads like a priority.
5. As a player, I want to copy a filter block for them, valuable ones louder, so that my filter follows today's market.
6. As a player, I want to know how many listed items are missing from the block for lack of a reviewed name, so that I know the block is partial.
7. As the author, I want to give an item its in-game name in one file, validated like the catalog, so that it joins the filter.
8. As a player, I want my minimum value kept between visits.

## Implementation Decisions

**Items file (pricing).** `public/<league>/items.json` is a `LeaguePrices` whose series cover the last 6 stored hours and every item `priceHour` priced. Each series adds `reviewed: boolean`; catalog items keep their name and category, `names.json` items take that name and the category `Other`, the rest take a derived name and the category `Unreviewed`.

**Names file (catalog).** `src/catalog/names.json`: `{ "<id>": "<in-game name>" }`. Problems (empty name, id not under `Metadata/`, a name used twice, a name already in the catalog) are reported in words and stop `price`. `nameFor` reads the catalog first, then this file, then derives.

**Names to write.** `node src/cli.ts names todo [--data dir] [--league slug] [--min N] [--limit N]` reads `public/<league>/items.json` (default: the first league of `leagues.json`) and prints the unreviewed items worth at least `--min` Exalted (default 1) over at least 2 traded hours, most valuable first, up to `--limit` (default 30). Each comes with its derived name, its price and a `"<id>": "",` line to paste into `names.json`; the name is left empty on purpose, so `price` refuses the file until the author writes the in-game name. Asked by the author on 2026-12-20.

**Drops (web domain, `drops.ts`).** `findDrops(items, minEx)` reads the rows of spec 06 in Exalted (`toRows`) and keeps a row when its price is at least `minEx`, it rests on at least 2 hours, none of `thin`, `disagree`, `no-divine` applies, and its units per hour (traded value over the hours behind the price ÷ their count ÷ the price) reach 10. Ordered by price, highest first.

**Filter block.** `dropFilterBlock(drops, divineEx, minEx)`: reviewed drops only, each name once; a block for those worth at least 1 Divine, then one for the rest:

```
Show # poe2-market-pulse: drops worth 1+ Divine Orb
    BaseType == "<name>" ...
    SetFontSize 45
    SetBorderColor 255 200 0

Show # poe2-market-pulse: drops worth <minEx>+ Exalted Orb
    BaseType == "<name>" ...
    SetFontSize 40
    SetBorderColor 200 200 200
```

An empty group gives no block.

**Display.** In the Drops tab: the minimum value field, a table (name, price in the display currency, units per hour), "name not reviewed" on derived names, the copy button and "N items wait for a reviewed name in `src/catalog/names.json`". The minimum value is kept in `localStorage`.

## Testing

Seams: `buildPrices` (items.json), `validateNames` and `nameFor`, `findDrops`, `dropFilterBlock`, the minimum-value store with a fake storage. Display is checked in a browser at 375 px, as in spec 05.

Cases and their tests: [use cases](../use-cases/12-drops.md).

## Out of scope

Gear bases from any automated source, unique items, prices of items that are not traded on the Currency Exchange, a whole loot filter (only blocks to paste).
