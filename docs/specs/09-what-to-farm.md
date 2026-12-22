# 09 · What to farm

**Goal:** a player with 30 to 60 minutes opens the page and, without clicking, sees which map mechanic's loot the market pays most for right now and which of its items to sell.

Decided with the author on 2026-12-21: rank by market data only. Logging your own sessions was considered and left for later.

## What "best" means here

The API publishes prices and traded volume. It says nothing about drop rates, so **Divine per hour can't be known** and the page never claims it. Per mechanic, it shows:

| Number | What it tells the player |
|--------|--------------------------|
| Traded in 24h, in Divine | how much the market paid for that mechanic's loot. **This is the ranking** |
| 7-day price change | whether that loot is gaining or losing value |
| Top item share | how much of the total is one item. A high share means the income depends on a lucky drop |

Traded value also grows with the number of players running a mechanic. The panel says so in one sentence.

## Farming list

- `src/catalog/farming.json`: `{ id, name, category }`, where the category is the mechanic: Ritual, Abyss, Breach, Delirium, Expedition or Essence.
- The fewest items that cover at least 95% of each mechanic's traded value.
- Left out: gems, uniques, reliquary keys, and items that no longer drop (the four Omens of Chaotic … since 1.0, still traded from old stock).
- Names follow [spec 04](04-catalog.md#name-accuracy): checked against repoe-fork.github.io/poe2, never derived from ids. Each name was read from `Metadata/Items/<id>` in `base_items.min.json` there (community data, not used at run time).
- **The mechanic of each item needs the author's review in game.** Of 25 items looked up on poe2db, only Kulemak's Invitation states where it drops, and the PoE2 wiki blocks automated reading. The first draft groups items by internal id, which is a guess.
- An item is in one list only. The price table keeps its 40 currencies.

## Published file

`price` also writes `<league>/farming.json`, in the shape of `prices.json`, with the farming list instead of the currencies. The page then applies the price rules of spec 06 to both, with no second set of rules.

## The panel

- "What to farm now", above the converter: one row per mechanic, best first, with its 3 top items by traded value, their price and 7-day change.
- Under each name, a bar shows its traded value as a percent of the first mechanic's (added 2026-12-22).
- Always in Divine, whatever the display currency, so changing that never reorders the ranking.
- Low-confidence items carry the same ⚠ badge as the table.
- Hidden for a league that ended, that has no Divine price, or where no mechanic reached the minimum below.
- If `farming.json` is missing or fails to load, the rest of the page still works.

## Rules taken from real data

Tried on the stored hours up to 2026-12-21 19:00 UTC, with items grouped by id:

| Finding | Rule |
|---------|------|
| Essence of Opulence showed +70,851% in 7 days | a mechanic's change is the **median** of its items' changes weighted by traded value, not the average, and skips low-confidence prices |
| Standard traded at most 3 Divine per mechanic in 24h; the smallest in HC Conquerors traded 596 | a mechanic under **100 Divine** in 24h is not ranked |
| 202 items make a 1.27 MB file (0.43 MB gzipped); 64 items reach 95% in every mechanic | the list has **at most 75 items** |

## Updating the data

`npm run refresh` runs `sync` and then `price`, so there is one command to remember. Since 2026-12-22 a failed hour no longer keeps the old prices: `price` runs with the stored hours, a missing hour counts as one without trades, and the command names it and exits 1.

## Testing

Seams: the farming list and its validation, `buildPrices` (the second file), `rankMechanics` (a league's farming file in, ranked mechanics out), `loadFarming`. The panel is checked in a browser at 375 px and by keyboard.

Cases and their tests: [use cases](../use-cases/09-what-to-farm.md).

## Out of scope

Divine per hour, logging your own sessions (the natural next step, since it would give a personal rate), alerts, Atlas or build advice, Commanders, updating the farming list automatically for new leagues.

## Tickets

The scope and checklist of each one live in its GitHub issue. 1, 4 and 6 can start at once.

| Issue | Goal | Blocked by | Cases |
|-------|------|------------|-------|
| [1 · Farming list by mechanic](https://github.com/VictorCarvalho16/poe2-market-pulse/issues/1) | at most 75 items cover at least 95% of each mechanic's traded value | — | UC-09.1 |
| [2 · Author confirms where each item drops](https://github.com/VictorCarvalho16/poe2-market-pulse/issues/2) | no item sits under the wrong mechanic | 1 | — |
| [3 · Publish `farming.json` per league](https://github.com/VictorCarvalho16/poe2-market-pulse/issues/3) | the page gets the farming items, and what is already published does not change | 1 | UC-09.2 |
| [4 · Rank the mechanics](https://github.com/VictorCarvalho16/poe2-market-pulse/issues/4) | one pure function answers which mechanic, how much, rising or falling, which 3 items | — | UC-09.3 to 09.8 |
| [5 · "What to farm now" panel](https://github.com/VictorCarvalho16/poe2-market-pulse/issues/5) | the best mechanic and what to sell are readable on the first screen, with no click | 3, 4 | UC-09.9 |
| [6 · One command to update](https://github.com/VictorCarvalho16/poe2-market-pulse/issues/6) | one command, about a minute when the data is a day old | — | UC-09.10 |
