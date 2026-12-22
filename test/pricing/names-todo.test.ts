// Use cases: docs/use-cases/12-drops.md

import { test } from "node:test";
import assert from "node:assert/strict";

import { namesTodo } from "../../src/pricing/names-todo.ts";
import type { ItemsFile, PublishedItem } from "../../src/pricing/types.ts";

function item(name: string, prices: (number | null)[], reviewed = false): PublishedItem {
  return { id: `Metadata/${name.replace(/ /g, "")}`, name, category: reviewed ? "Core" : "Unreviewed", reviewed, priceEx: prices, volumeEx: prices, tradedEx: prices };
}

const items: ItemsFile = {
  updatedAt: "",
  lowConfidenceBelowDiv: 1,
  hours: [0, 3600, 7200, 10800],
  divineRate: [300, 300, 300, 300],
  currencies: [
    item("Cheap Rune", [0.5, 0.5, 0.5, 0.5]),
    item("Big Omen", [900, 600, 600, 600]), // the last 3 traded hours count
    item("Named Orb", [5000, 5000, 5000, 5000], true),
    item("Mid Gem", [null, 40, null, 50]),
    item("One Hour", [null, null, null, 9000]),
    item("Small Ess", [1, 1, 1, 1]),
  ],
};

test("UC-12.7 unreviewed items worth naming, most valuable first", () => {
  assert.deepEqual(namesTodo(items), [
    { id: "Metadata/BigOmen", derivedName: "Big Omen", priceEx: 600 },
    { id: "Metadata/MidGem", derivedName: "Mid Gem", priceEx: 45 },
    { id: "Metadata/SmallEss", derivedName: "Small Ess", priceEx: 1 },
  ]);
});

test("UC-12.7 the minimum and the limit apply", () => {
  assert.deepEqual(
    namesTodo(items, { minEx: 10 }).map((t) => t.derivedName),
    ["Big Omen", "Mid Gem"],
  );
  assert.deepEqual(
    namesTodo(items, { limit: 1 }).map((t) => t.derivedName),
    ["Big Omen"],
  );
});
