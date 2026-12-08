// Use cases: docs/use-cases/05-web.md

import { test } from "node:test";
import assert from "node:assert/strict";

import type { LeaguePrices, PublishedSeries } from "../../src/pricing/types.ts";
import { change24h, filterRows, inUnit, sortRows, toRows, type Row } from "../../web/src/domain/rows.ts";

const H = 3600;
/** 30 consecutive hours; index 29 is the newest. */
const hours = Array.from({ length: 30 }, (_, i) => i * H);
const at = (values: Record<number, number>) => hours.map((_, i) => values[i] ?? null);

function series(name: string, values: Partial<PublishedSeries> = {}): PublishedSeries {
  const empty = at({});
  return { id: `id/${name}`, name, category: "Core", priceEx: empty, lowEx: empty, highEx: empty, volumeEx: empty, ...values };
}

function prices(...currencies: PublishedSeries[]): LeaguePrices {
  return { updatedAt: "", lowConfidenceBelowEx: 100, hours, divineRate: hours.map(() => 200), currencies };
}

test("UC-05.1 Divine values use the rate of the same hour", () => {
  assert.deepEqual(inUnit([400, 400, 400, null], [200, 100, null, 100], "div"), [2, 4, null, null]);
  assert.deepEqual(inUnit([400, null], [null, null], "ex"), [400, null]);
});

test("UC-05.2 compares the latest price with the one 24 hours before", () => {
  assert.equal(change24h(hours, at({ 5: 100, 29: 150 })), 50);
  assert.equal(change24h(hours, at({ 2: 200, 6: 100, 26: 150 })), -25);
});

test("UC-05.2 accepts up to 3 hours off, taking the closest", () => {
  assert.equal(change24h(hours, at({ 2: 100, 29: 200 })), 100);
  assert.equal(change24h(hours, at({ 3: 50, 6: 100, 29: 200 })), 100);
  assert.equal(change24h(hours, at({ 1: 100, 29: 200 })), null);
  assert.equal(change24h(hours, at({ 29: 200 })), null);
  assert.equal(change24h(hours, at({})), null);
});

test("UC-05.3 range and volume cover the 24 hours up to the newest one", () => {
  const [row] = toRows(
    prices(series("A", { priceEx: at({ 29: 10 }), lowEx: at({ 5: 1, 6: 8, 29: 9 }), highEx: at({ 5: 99, 6: 12, 29: 11 }), volumeEx: at({ 5: 1000, 6: 300, 29: 200 }) })),
    "ex",
  );
  assert.deepEqual([row.price, row.low, row.high, row.volume], [10, 8, 12, 500]);
});

test("UC-05.3 everything follows the displayed currency", () => {
  const [row] = toRows(prices(series("A", { priceEx: at({ 29: 400 }), lowEx: at({ 29: 200 }), highEx: at({ 29: 600 }), volumeEx: at({ 29: 1000 }) })), "div");
  assert.deepEqual([row.price, row.low, row.high, row.volume], [2, 1, 3, 5]);
});

test("UC-05.4 thin and old prices are flagged", () => {
  const rows = toRows(
    prices(
      series("Fine", { priceEx: at({ 29: 1 }), volumeEx: at({ 29: 100 }) }),
      series("Thin", { priceEx: at({ 29: 1 }), volumeEx: at({ 29: 99 }) }),
      series("Old", { priceEx: at({ 20: 7 }), volumeEx: at({ 20: 500 }) }),
      series("Exalted", { priceEx: at({ 29: 1 }) }),
      series("Never"),
    ),
    "ex",
  );
  assert.deepEqual(rows.map((r) => [r.name, r.price, r.doubtful, r.ageHours]), [
    ["Fine", 1, false, 0],
    ["Thin", 1, true, 0],
    ["Old", 7, false, 9],
    ["Exalted", 1, false, 0],
    ["Never", null, false, null],
  ]);
});

const row = (name: string, category: string, price: number | null): Row => ({
  id: name, slug: name, name, category, price, change: null, low: null, high: null, volume: null, doubtful: false, ageHours: 0,
});
const list = [row("Divine Orb", "Core", 200), row("Vaal Orb", "Corruption", null), row("Chaos Orb", "Core", 30)];

test("UC-05.5 search ignores case and combines with the category", () => {
  assert.deepEqual(filterRows(list, { query: " ORB ", category: "" }).length, 3);
  assert.deepEqual(filterRows(list, { query: "ch", category: "Core" }).map((r) => r.name), ["Chaos Orb"]);
  assert.deepEqual(filterRows(list, { query: "vaal", category: "Core" }), []);
});

test("UC-05.5 sorts both ways with empty values last", () => {
  const names = (rows: Row[]) => rows.map((r) => r.name.split(" ")[0]);
  assert.deepEqual(names(sortRows(list, "price", "asc")), ["Chaos", "Divine", "Vaal"]);
  assert.deepEqual(names(sortRows(list, "price", "desc")), ["Divine", "Chaos", "Vaal"]);
  assert.deepEqual(names(sortRows(list, "name", "asc")), ["Chaos", "Divine", "Vaal"]);
  assert.equal(list[0].name, "Divine Orb", "the input is not reordered");
});
