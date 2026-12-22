// Use cases: docs/use-cases/08-after-launch.md

import { test } from "node:test";
import assert from "node:assert/strict";

import { EXALTED } from "../../src/pricing/hour.ts";
import type { LeaguePrices, PublishedSeries } from "../../src/pricing/types.ts";
import { convert } from "../../web/src/domain/convert.ts";
import { loadFavourites, pinFirst, saveFavourites, type KeyValueStore } from "../../web/src/domain/favourites.ts";
import { toRows } from "../../web/src/domain/rows.ts";
import { trendPath } from "../../web/src/domain/trend.ts";

const H = 3600;

function league(length: number, currencies: Record<string, Partial<PublishedSeries>>): LeaguePrices {
  const hours = Array.from({ length }, (_, i) => i * H);
  return {
    updatedAt: "",
    lowConfidenceBelowDiv: 1,
    hours,
    divineRate: hours.map(() => 200),
    currencies: Object.entries(currencies).map(([name, values]) => ({
      id: `id/${name}`,
      name,
      category: "Core",
      priceEx: hours.map(() => null),
      volumeEx: hours.map(() => null),
      tradedEx: hours.map(() => null),
      ...values,
    })),
  };
}

/** Same price and traded value (in Exalted) in every one of 3 hours. */
const steady = (priceEx: number, volumeEx = 10_000) => ({ priceEx: [priceEx, priceEx, priceEx], volumeEx: [volumeEx, volumeEx, volumeEx] });

const market = league(3, {
  "Exalted Orb": { id: EXALTED, priceEx: [1, 1, 1] },
  "Divine Orb": steady(200),
  "Chaos Orb": steady(20),
  "Thin Orb": steady(5, 1),
  "Rare Orb": { priceEx: [null, 50, 50], volumeEx: [null, 10, 10] },
  "Gone Orb": {},
});

test("UC-08.1 an amount converts through the headline prices", () => {
  assert.deepEqual(convert(market, 40, "chaos-orb", "divine-orb"), { value: 4, reasons: [] });
  assert.deepEqual(convert(market, 1, "divine-orb", "exalted-orb"), { value: 200, reasons: [] });
  assert.deepEqual(convert(market, 2.5, "exalted-orb", "chaos-orb"), { value: 0.125, reasons: [] });
});

test("UC-08.2 a doubtful price carries its reasons into the result, each once", () => {
  assert.deepEqual(convert(market, 4, "thin-orb", "chaos-orb"), { value: 1, reasons: ["thin"] });
  assert.deepEqual(convert(market, 1, "thin-orb", "thin-orb")?.reasons, ["thin"]);
  assert.deepEqual(convert(market, 1, "thin-orb", "rare-orb")?.reasons, ["thin", "few-hours"]);
});

test("UC-08.3 no result for a bad amount or a currency without a price", () => {
  for (const amount of [0, -3, Number.NaN, Number.POSITIVE_INFINITY]) {
    assert.equal(convert(market, amount, "chaos-orb", "divine-orb"), null, String(amount));
  }
  assert.equal(convert(market, 1, "gone-orb", "divine-orb"), null);
  assert.equal(convert(market, 1, "chaos-orb", "not-in-this-league"), null);
});

test("UC-08.4 each row carries its last 7 days in the display currency", () => {
  const hours = 200;
  const prices = league(hours, {
    "Exalted Orb": { id: EXALTED, priceEx: Array.from({ length: hours }, () => 1) },
    A: { priceEx: Array.from({ length: hours }, (_, i) => (i === 190 ? null : 400)) },
  });
  const [, a] = toRows(prices, "divine-orb");
  assert.equal(a.trend.length, 168);
  assert.equal(a.trend.at(-1), 2);
  assert.equal(a.trend[168 - 10], null, "a gap stays a gap");

  const short = league(3, { A: steady(20) });
  assert.deepEqual(toRows(short, "exalted-orb")[0].trend, [20, 20, 20]);
});

test("UC-08.5 the trend line fits its own range and breaks at gaps", () => {
  assert.equal(trendPath([1, 2, null, 3], 30, 10), "M0 10 L10 5 M30 0 h0");
  assert.equal(trendPath([3, 1], 10, 10), "M0 0 L10 10");
});

test("UC-08.5 an hour traded on its own still shows, as a dot", () => {
  assert.equal(trendPath([null, 5, null, 6, null, 7], 50, 10), "M10 10 h0 M30 5 h0 M50 0 h0");
});

test("UC-08.5 a flat line is drawn mid-height, and nothing is drawn without values", () => {
  assert.equal(trendPath([5, 5], 10, 10), "M0 5 L10 5");
  assert.equal(trendPath([7], 10, 10), "M0 5 h0");
  assert.equal(trendPath([null, null], 10, 10), "");
  assert.equal(trendPath([], 10, 10), "");
});

const rows = ["a", "b", "c", "d"].map((slug) => ({ slug }));

test("UC-08.6 favourites come first, each group in the order given", () => {
  assert.deepEqual(pinFirst(rows, new Set(["d", "b"])).map((r) => r.slug), ["b", "d", "a", "c"]);
  assert.deepEqual(pinFirst(rows, new Set()).map((r) => r.slug), ["a", "b", "c", "d"]);
  assert.deepEqual(pinFirst(rows, new Set(["gone"])).map((r) => r.slug), ["a", "b", "c", "d"]);
});

function memory(): KeyValueStore & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v) };
}

test("UC-08.7 favourites are saved and read back on the next visit", () => {
  const store = memory();
  assert.deepEqual(loadFavourites(store), new Set());
  saveFavourites(store, new Set(["divine-orb", "chaos-orb"]));
  assert.deepEqual(loadFavourites(store), new Set(["divine-orb", "chaos-orb"]));
});

test("UC-08.7 unreadable or unavailable storage gives no favourites and no error", () => {
  const broken: KeyValueStore = {
    getItem: () => {
      throw new Error("blocked");
    },
    setItem: () => {
      throw new Error("quota");
    },
  };
  assert.deepEqual(loadFavourites(broken), new Set());
  assert.doesNotThrow(() => saveFavourites(broken, new Set(["a"])));
  assert.deepEqual(loadFavourites(null), new Set());

  const garbage = memory();
  for (const value of ["not json", '{"a":1}', "[1, 2]"]) {
    garbage.data.set("poe2-market-pulse.favourites", value);
    assert.deepEqual(loadFavourites(garbage), new Set(), value);
  }
});
