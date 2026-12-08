# 04 · Catalog

**Goal:** the main currencies appear with their in-game names, grouped the way a player thinks about them.

## Scope

- `src/catalog/currencies.json`: about 40 entries of `{ id, name, category }`.
- Candidates are the items with the most traded value in the stored data.
- `price` publishes only catalog items and adds `name` and `category` to each.
- `cli.ts catalog missing` lists high-volume ids not yet in the catalog, so new league items are easy to add.
- No icons or other GGG art.

## Name accuracy

Internal ids do not match item names (`CurrencyModValues` is the Divine Orb), so names are never generated from the path. The first list is drafted by the assistant and **reviewed by the author in game** before it is merged.

## Done when

- [ ] Every entry is reviewed by the author
- [ ] No metadata path is visible in the output
- [ ] A test fails on duplicate ids or empty names
