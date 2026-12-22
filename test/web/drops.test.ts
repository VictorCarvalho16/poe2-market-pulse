// Use cases: docs/use-cases/12-drops.md

import { test } from "node:test";
import assert from "node:assert/strict";

import { DIVINE } from "../../src/pricing/hour.ts";
import type { ItemsFile, PublishedItem } from "../../src/pricing/types.ts";
import type { KeyValueStore } from "../../web/src/domain/favourites.ts";
import { dropFilterBlock, findDrops, loadDropMin, saveDropMin, type Drop } from "../../web/src/domain/drops.ts";

const H = 3600;
const DIV = 300;

type Hourly = (number | null)[];
/** Price in Exalted and units traded in each of 3 hours. */
function item(name: string, price: number | Hourly, units: number, reviewed = true, id = `id/${name}`): PublishedItem {
  const prices = Array.isArray(price) ? price : [price, price, price];
  const volumeEx = prices.map((p) => (p === null ? null : p * units));
  return { id, name, category: "Core", reviewed, priceEx: prices, volumeEx, tradedEx: volumeEx };
}

const items: ItemsFile = {
  updatedAt: "",
  lowConfidenceBelowDiv: 1,
  hours: [0, H, 2 * H],
  divineRate: [DIV, DIV, DIV],
  currencies: [
    item("Divine Orb", DIV, 50, true, DIVINE),
    item("Big Omen", 600, 20, false),
    item("Chaos Orb", 15, 1000),
    item("Cheap Shard", 0.5, 100_000),
    item("Just One Ex", 1, 400),
    item("Thin Rune", 5, 12), // 180 Ex traded over 3 hours: under 1 Divine
    item("Wobbly", [5, 12, 5], 1000), // hours more than 2× apart
    item("One Hour", [null, null, 20], 100),
    item("Slow Seller", 400, 5),
  ],
};

const names = (drops: Drop[]) => drops.map((d) => d.name);

test("UC-12.2 items worth at least the minimum are listed, the rest are not", () => {
  assert.ok(!names(findDrops(items, 1)).includes("Cheap Shard"));
  assert.ok(names(findDrops(items, 1)).includes("Just One Ex"), "the minimum itself counts");
  assert.deepEqual(names(findDrops(items, 20)), ["Big Omen", "Divine Orb"]);
});

test("UC-12.3 thin, wobbly, one-hour and slow items are left out; the rest most valuable first", () => {
  const drops = findDrops(items, 1);
  assert.deepEqual(names(drops), ["Big Omen", "Divine Orb", "Chaos Orb", "Just One Ex"]);
  const chaos = drops.find((d) => d.name === "Chaos Orb")!;
  assert.equal(chaos.priceEx, 15);
  assert.ok(Math.abs(chaos.unitsPerHour - 1000) < 1e-9);
  assert.deepEqual(
    drops.map((d) => d.reviewed),
    [false, true, true, true],
  );
});

test("UC-12.4 a Divine block then an Exalted block, reviewed names only", () => {
  assert.equal(
    dropFilterBlock(findDrops(items, 1), DIV, 1),
    [
      "Show # poe2-market-pulse: drops worth 1+ Divine Orb",
      '    BaseType == "Divine Orb"',
      "    SetFontSize 45",
      "    SetBorderColor 255 200 0",
      "",
      "Show # poe2-market-pulse: drops worth 1+ Exalted Orb",
      '    BaseType == "Chaos Orb" "Just One Ex"',
      "    SetFontSize 40",
      "    SetBorderColor 200 200 200",
      "",
    ].join("\n"),
  );
});

test("UC-12.4 an empty group gives no block, and nothing reviewed gives no text", () => {
  const onlyDivine = dropFilterBlock(findDrops(items, 20), DIV, 20);
  assert.match(onlyDivine, /^Show # poe2-market-pulse: drops worth 1\+ Divine Orb\n/);
  assert.doesNotMatch(onlyDivine, /Exalted Orb/);

  const twice: Drop = { id: "id/x", name: "Twice", reviewed: true, priceEx: 5, unitsPerHour: 50 };
  assert.match(dropFilterBlock([twice, twice], DIV, 1), /BaseType == "Twice"\n/);
  assert.equal(dropFilterBlock([{ ...twice, reviewed: false }], DIV, 1), "");
});

function fakeStore(initial: Record<string, string> = {}): KeyValueStore & { data: Record<string, string> } {
  const data = { ...initial };
  return { data, getItem: (k) => data[k] ?? null, setItem: (k, v) => void (data[k] = v) };
}

test("UC-12.5 the minimum is kept, and defaults to 1 Exalted", () => {
  const store = fakeStore();
  assert.equal(loadDropMin(store), 1);
  saveDropMin(store, 25);
  assert.equal(loadDropMin(store), 25);
  const key = Object.keys(store.data)[0];
  assert.ok(key, "the minimum is saved under a key");

  for (const bad of ["abc", "-3", "0"]) assert.equal(loadDropMin(fakeStore({ [key]: bad })), 1, bad);
  const broken: KeyValueStore = {
    getItem: () => {
      throw new Error("blocked");
    },
    setItem: () => {
      throw new Error("full");
    },
  };
  assert.equal(loadDropMin(broken), 1);
  assert.equal(loadDropMin(null), 1);
  assert.doesNotThrow(() => saveDropMin(broken, 5));
});
