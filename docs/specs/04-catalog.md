# 04 · Catalog

**Goal:** the main currencies appear with their in-game names, grouped the way a player thinks about them.

## Scope

- `src/catalog/currencies.json`: about 40 entries of `{ id, name, category }`.
- Candidates are the items with the most traded value in the stored data.
- `price` publishes only catalog items and adds `name` and `category` to each.
- `cli.ts catalog missing` lists high-volume ids not yet in the catalog, so new league items are easy to add.
- No icons or other GGG art (reversed for item icons on 2026-12-23, [spec 15](15-icons-and-motion.md)).

## Name accuracy

Internal ids do not match item names (`CurrencyModValues` is the Divine Orb), so names are never generated from the path. The first list is drafted by the assistant and **reviewed by the author in game** before it is merged.

The draft names were checked against the community item data at repoe-fork.github.io/poe2 (not an official source, and not used at run time).

Cases and their tests: [use cases](../use-cases/04-catalog.md).

## Done when

- [ ] Every entry is reviewed by the author
- [x] Every published item has a readable name
- [x] A test fails on duplicate ids or empty names
