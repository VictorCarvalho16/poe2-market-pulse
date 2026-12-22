// Use cases: docs/use-cases/03-pricing.md (UC-03.13)

import { test } from "node:test";
import assert from "node:assert/strict";

import { buildSeries } from "../../src/pricing/series.ts";
import type { Market } from "../../src/shared/market.ts";
import { CHAOS, DIVINE, EXALTED, market } from "./fixtures.ts";

const H = 3600;
const DAY = 24 * H;
const T0 = 1795773600;

// 1 Divine = 100 Exalted. Chaos is worth 1 Exalted in one market and 2 in the other.
const base = market([DIVINE, 10, 1, 1], [EXALTED, 1000, 1, 1]);
const inExalted = (value: number) => market([CHAOS, value, 1, 1], [EXALTED, value, 1, 1]);
const inDivine = (value: number) => market([CHAOS, value / 2, 1, 1], [DIVINE, value / 100, 1, 1]);

function chaosSeries(hours: number[], markets: [hour: number, markets: Market[]][]) {
  const series = buildSeries(hours, new Map(markets.map(([hour, list]) => [hour, [base, ...list]])), "");
  return series.currencies.find((c) => c.id === CHAOS)!;
}

test("UC-03.13 every hour uses the market that traded more units, even when the other wins an hour", () => {
  const hours = [T0, T0 + H, T0 + 2 * H];
  const chaos = chaosSeries(hours, [
    [hours[0], [inDivine(1000), inExalted(100)]],
    [hours[1], [inDivine(200), inExalted(300)]],
    [hours[2], [inExalted(100), inDivine(1000)]],
  ]);
  assert.deepEqual(chaos.priceEx, [2, 2, 2]);
  assert.deepEqual(chaos.volumeEx, [1000, 200, 1000]);
});

test("UC-03.13 an hour that traded only in the other market is empty", () => {
  const hours = [T0, T0 + H];
  const chaos = chaosSeries(hours, [
    [hours[0], [inExalted(1000)]],
    [hours[1], [inDivine(200)]],
  ]);
  assert.deepEqual(chaos.priceEx, [1, null]);
  assert.deepEqual(chaos.volumeEx, [1000, null]);
});

test("UC-03.13 only the last 7 days up to the league's newest hour choose the market", () => {
  // The league ended a day before the series does.
  const newest = T0 + 7 * DAY;
  const hours = [T0, T0 + H, newest, newest + DAY];
  const chaos = chaosSeries(hours, [
    [hours[0], [inExalted(9000), inDivine(10)]],
    [hours[1], [inExalted(50), inDivine(120)]],
    [newest, [inExalted(50), inDivine(120)]],
  ]);
  assert.deepEqual(chaos.priceEx, [2, 2, 2, null]);
});

test("UC-03.13 without trade in those 7 days, the whole series chooses", () => {
  const newest = T0 + 10 * DAY;
  const hours = [T0, T0 + H, newest];
  const chaos = chaosSeries(hours, [
    [hours[0], [inExalted(500), inDivine(100)]],
    [hours[1], [inExalted(100), inDivine(200)]],
    [newest, []],
  ]);
  assert.deepEqual(chaos.priceEx, [1, 1, null]);
});

test("UC-03.13 units decide, not value: the dearer market does not win for being dear", () => {
  // 600 Chaos for 600 Exalted against 400 Chaos for 800 Exalted's worth of Divine.
  const chaos = chaosSeries([T0], [[T0, [inExalted(600), inDivine(800)]]]);
  assert.deepEqual(chaos.priceEx, [1]);
});

test("UC-03.14 the traded value adds both markets, even in an hour without a price", () => {
  const hours = [T0, T0 + H, T0 + 2 * H];
  const chaos = chaosSeries(hours, [
    [hours[0], [inExalted(1000), inDivine(200)]],
    [hours[1], [inDivine(200)]],
    [hours[2], []],
  ]);
  assert.deepEqual(chaos.priceEx, [1, null, null]);
  assert.deepEqual(chaos.volumeEx, [1000, null, null]);
  assert.deepEqual(chaos.tradedEx, [1200, 200, null]);
});
