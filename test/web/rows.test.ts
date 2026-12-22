// Use cases: docs/use-cases/05-web.md, docs/use-cases/06-launch-readiness.md

import { test } from "node:test";
import assert from "node:assert/strict";

import { EXALTED } from "../../src/pricing/hour.ts";
import type { LeaguePrices, PublishedSeries } from "../../src/pricing/types.ts";
import { filterRows, inUnit, sortRows, toRows, type Row, type Unit } from "../../web/src/domain/rows.ts";

const H = 3600;

/** A league of `length` consecutive hours, Divine at 200 Exalted throughout unless given. */
function league(length: number, currencies: Record<string, Partial<PublishedSeries>>, divineRate?: Record<number, number> | null) {
  const hours = Array.from({ length }, (_, i) => i * H);
  const at = (values: Record<number, number>) => hours.map((_, i) => values[i] ?? null);
  const prices: LeaguePrices = {
    updatedAt: "",
    lowConfidenceBelowDiv: 1,
    hours,
    divineRate: divineRate === undefined ? hours.map(() => 200) : at(divineRate ?? {}),
    currencies: Object.entries(currencies).map(([name, values]) => ({
      id: `id/${name}`,
      name,
      category: "Core",
      priceEx: at({}),
      volumeEx: at({}),
      tradedEx: at({}),
      ...values,
    })),
  };
  return { hours, at, prices };
}

/** 30 hours, index 29 the newest; Exalted trades every hour, so the league's newest hour is 29. */
const { at } = league(30, {});
const exalted = { id: EXALTED, priceEx: at(Object.fromEntries(Array.from({ length: 30 }, (_, i) => [i, 1]))) };

/** A currency with `price` and `volume` per hour index; the volume defaults to 1000 Exalted per traded hour. */
const c = (price: Record<number, number>, volume?: Record<number, number>) => {
  const volumeEx = at(volume ?? Object.fromEntries(Object.keys(price).map((i) => [i, 1000])));
  return { priceEx: at(price), volumeEx, tradedEx: volumeEx };
};

function rowsOf(currencies: Record<string, Partial<PublishedSeries>>, unit: Unit = "exalted-orb", withExalted = exalted) {
  const { prices } = league(30, { "Exalted Orb": withExalted, ...currencies });
  return Object.fromEntries(toRows(prices, unit).map((row) => [row.name, row]));
}

test("UC-05.1 Divine values use the rate of the same hour", () => {
  assert.deepEqual(inUnit([400, 400, 400, null], [200, 100, null, 100], "divine-orb"), [2, 4, null, null]);
  assert.deepEqual(inUnit([400, null], [null, null], "exalted-orb"), [400, null]);
});

test("UC-06.1 one unusual hour among the last 3 does not move the price", () => {
  const { A } = rowsOf({ A: c({ 27: 10, 28: 12, 29: 1000 }) });
  assert.equal(A.price, 12);
});

test("UC-06.1 the price uses the latest 3 traded hours", () => {
  const { A } = rowsOf({ A: c({ 24: 1, 25: 2, 26: 3, 27: 4, 28: 5, 29: 6 }) });
  assert.equal(A.price, 5);
  assert.equal(A.hoursUsed, 3);
});

test("UC-06.1 two hours give their mean", () => {
  const { A } = rowsOf({ A: c({ 28: 10, 29: 20 }) });
  assert.deepEqual([A.price, A.hoursUsed], [15, 2]);
});

test("UC-06.1 hours before the 6-hour window are ignored", () => {
  const { A, B } = rowsOf({ A: c({ 21: 100, 22: 100, 23: 100, 24: 10 }), B: c({ 23: 5 }) });
  assert.deepEqual([A.price, A.hoursUsed], [10, 1]);
  assert.deepEqual([B.price, B.hoursUsed, B.change, B.reasons, B.ageHours], [null, 0, null, [], null]);
});

test("UC-06.2 the change compares two medians, so one odd hour 24h ago does not move it", () => {
  const { A } = rowsOf({ A: c({ 4: 5, 5: 500, 6: 5, 27: 10, 28: 10, 29: 10 }) });
  assert.equal(A.change, 100);
});

test("UC-06.2 the baseline takes the 3 traded hours nearest to 24h before", () => {
  const { A } = rowsOf({ A: c({ 1: 5, 2: 1000, 4: 5, 5: 900, 6: 5, 8: 1000, 27: 10, 28: 10, 29: 10 }) });
  assert.equal(A.change, 100);
});

test("UC-06.2 the baseline may be up to 3 hours off, and is empty beyond", () => {
  assert.equal(rowsOf({ A: c({ 2: 5, 27: 10, 28: 10, 29: 10 }) }).A.change, 100);
  assert.equal(rowsOf({ A: c({ 8: 20, 27: 10, 28: 10, 29: 10 }) }).A.change, -50);
  assert.equal(rowsOf({ A: c({ 1: 5, 27: 10, 28: 10, 29: 10 }) }).A.change, null);
  assert.equal(rowsOf({ A: c({ 27: 10, 28: 10, 29: 10 }) }).A.change, null);
});

test("UC-06.2 24h is counted from the newest hour behind the price", () => {
  // The price's newest hour is 28, so the baseline is around hour 4: hour 1 is 3 off.
  const { A } = rowsOf({ A: c({ 1: 5, 26: 10, 27: 10, 28: 10 }) });
  assert.equal(A.change, 100);
});

test("UC-06.3 low–high is the range of hourly prices over 24 hours, with the volume", () => {
  const { A } = rowsOf({ A: c({ 5: 1, 6: 8, 20: 12, 29: 9 }, { 5: 1000, 6: 300, 20: 50, 29: 200 }) });
  assert.deepEqual([A.low, A.high, A.volume], [8, 12, 550]);
});

test("UC-06.3 every number on a row follows the displayed currency", () => {
  const { A } = rowsOf({ A: c({ 6: 400, 27: 400, 28: 400, 29: 600 }, { 6: 1000, 27: 1000, 28: 1000, 29: 2000 }) }, "divine-orb");
  assert.deepEqual([A.price, A.low, A.high, A.volume], [2, 2, 3, 25]);
});

test("UC-06.3 a league that stopped trading is read up to its own newest hour", () => {
  const ended = { id: EXALTED, priceEx: at(Object.fromEntries(Array.from({ length: 21 }, (_, i) => [i, 1]))) };
  const { A } = rowsOf({ A: c({ 10: 7, 19: 9, 20: 9 }) }, "exalted-orb", ended);
  assert.deepEqual([A.price, A.low, A.high, A.ageHours], [9, 7, 9, 0]);
});

test("UC-06.4 each reason on its own", () => {
  const rows = rowsOf({
    Fine: c({ 27: 10, 28: 11, 29: 12 }, { 27: 100, 28: 100, 29: 100 }),
    Thin: c({ 27: 10, 28: 11, 29: 12 }, { 27: 50, 28: 50, 29: 50 }),
    Few: c({ 28: 10, 29: 10 }, { 28: 150, 29: 150 }),
    Disagree: c({ 27: 10, 28: 10, 29: 21 }, { 27: 100, 28: 100, 29: 100 }),
    Double: c({ 27: 10, 28: 10, 29: 20 }, { 27: 100, 28: 100, 29: 100 }),
  });
  assert.deepEqual(
    Object.values(rows).map((r) => [r.name, r.reasons]),
    [["Exalted Orb", []], ["Fine", []], ["Thin", ["thin"]], ["Few", ["few-hours"]], ["Disagree", ["disagree"]], ["Double", []]],
  );
});

test("UC-06.4 reasons combine, in a fixed order", () => {
  const { A } = rowsOf({ A: c({ 28: 10, 29: 30 }, { 28: 10, 29: 10 }) });
  assert.deepEqual(A.reasons, ["thin", "few-hours", "disagree"]);
});

test("UC-06.5 the Divine rate behind 'thin' looks back over the whole series", () => {
  // Newest hour 299. Divine last traded about 10 days earlier: median 200, mean 233, last 100.
  const { hours, prices } = league(
    300,
    { A: {}, B: {} },
    { 55: 200, 58: 400, 59: 100 },
  );
  const recent = (volume: number) => ({
    priceEx: hours.map((_, i) => (i >= 297 ? 10 : null)),
    volumeEx: hours.map((_, i) => (i >= 297 ? volume : null)),
  });
  Object.assign(prices.currencies[0], recent(70));
  Object.assign(prices.currencies[1], recent(63));
  assert.deepEqual(toRows(prices, "exalted-orb").map((r) => r.reasons), [[], ["thin"]]);
});

test("UC-06.5 with no Divine price, volume can't be judged and says so", () => {
  const { hours, prices } = league(30, { "Exalted Orb": exalted, A: {} }, null);
  Object.assign(prices.currencies[1], { priceEx: hours.map((_, i) => (i >= 28 ? 10 : null)), volumeEx: hours.map(() => 1) });
  const [ex, a] = toRows(prices, "exalted-orb");
  assert.deepEqual([ex.reasons, a.reasons], [[], ["no-divine", "few-hours"]]);
});

test("UC-06.4 switching the display currency doesn't change which hours a price rests on", () => {
  // Chaos traded only in hour 29; A traded healthily in 27, 28 and 29.
  const chaos = c({ 29: 20 });
  const ex = rowsOf({ "Chaos Orb": chaos, A: c({ 27: 10, 28: 10, 29: 10 }) }).A;
  const inChaos = rowsOf({ "Chaos Orb": chaos, A: c({ 27: 10, 28: 10, 29: 10 }) }, "chaos-orb").A;
  assert.deepEqual([ex.reasons, ex.hoursUsed, ex.ageHours], [[], 3, 0]);
  assert.deepEqual([inChaos.price, inChaos.reasons, inChaos.hoursUsed, inChaos.ageHours], [0.5, [], 3, 0]);
});

test("UC-06.6 age is counted from the newest hour behind the price", () => {
  const { A, B } = rowsOf({ A: c({ 23: 10, 24: 10 }), B: c({ 27: 1, 29: 1 }) });
  assert.deepEqual([A.ageHours, B.ageHours], [5, 0]);
});

const row = (name: string, category: string, price: number | null): Row => ({
  id: name, slug: name, name, category, price, change: null, low: null, high: null, volume: null, reasons: [], hoursUsed: 3, ageHours: 0, trend: [],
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

test("UC-06.3 the 24h volume counts both markets, while doubt is judged on the one behind the price", () => {
  const { prices } = league(30, {
    "Exalted Orb": exalted,
    "Rare Orb": { ...c({ 27: 5, 28: 5, 29: 5 }, { 27: 10, 28: 10, 29: 10 }), tradedEx: at({ 26: 100, 29: 400 }) },
  });
  const row = toRows(prices, "exalted-orb")[1];
  assert.equal(row.volume, 500);
  assert.deepEqual(row.reasons, ["thin"]);
});
