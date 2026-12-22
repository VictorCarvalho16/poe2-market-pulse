// Use cases: docs/use-cases/09-what-to-farm.md

import { test } from "node:test";
import assert from "node:assert/strict";

import type { LeaguePrices } from "../../src/pricing/types.ts";
import { rankMechanics } from "../../web/src/domain/farming.ts";

const H = 3600;
const LENGTH = 200; // hours 0..199; the league's newest hour is 199
const DIVINE_EX = 200;

type Spec = {
  mechanic: string;
  /** Price in Exalted up to hour 40 (7 days before the newest hour is hour 31). */
  before: number | null;
  now: number;
  /** Traded value in Exalted per hour. */
  volume: number;
  /** Overrides, by hour. */
  price?: Record<number, number | null>;
  oldVolume?: number;
};

function league(items: Record<string, Spec>, divineRate: number | null = DIVINE_EX): LeaguePrices {
  const hours = Array.from({ length: LENGTH }, (_, i) => i * H);
  return {
    updatedAt: "",
    lowConfidenceBelowDiv: 1,
    hours,
    divineRate: hours.map(() => divineRate),
    currencies: Object.entries(items).map(([name, s]) => ({
      id: `id/${name}`,
      name,
      category: s.mechanic,
      priceEx: hours.map((_, i) => (i in (s.price ?? {}) ? s.price![i] : i <= 40 ? s.before : s.now)),
      // Hours 176..199 are the last 24 hours.
      volumeEx: hours.map((_, i) => (i >= 176 ? s.volume : (s.oldVolume ?? s.volume))),
      tradedEx: hours.map((_, i) => (i >= 176 ? s.volume : (s.oldVolume ?? s.volume))),
    })),
  };
}

const near = (actual: number | null, expected: number) => assert.ok(actual !== null && Math.abs(actual - expected) < 1e-9, `${actual} vs ${expected}`);

// 24 hours x volume / 200 = Divine traded in the last day.
const market = league({
  A1: { mechanic: "Abyss", before: 100, now: 150, volume: 5000 }, // 600 Div, +50%
  A2: { mechanic: "Abyss", before: 200, now: 200, volume: 2500 }, // 300 Div, 0%
  A3: { mechanic: "Abyss", before: 400, now: 200, volume: 1000 }, // 120 Div, -50%
  A4: { mechanic: "Abyss", before: 10, now: 10, volume: 500, oldVolume: 1_000_000 }, // 60 Div; its old trades must not count
  R1: { mechanic: "Ritual", before: 200, now: 400, volume: 2000 }, // 240 Div, +100%
  R2: { mechanic: "Ritual", before: null, now: 100, volume: 1000, price: { 99: null } }, // 120 Div, no trade 7 days ago
  S1: { mechanic: "Small", before: 100, now: 100, volume: 100 }, // 12 Div
  E1: { mechanic: "Essence", before: 200, now: 200, volume: 2000 }, // 240 Div, 0%
  E2: { mechanic: "Essence", before: 400, now: 600, volume: 2000 }, // 240 Div, +50%
  E3: { mechanic: "Essence", before: 1, now: 1000, volume: 1000 }, // 120 Div, +99,900%
  B1: { mechanic: "Breach", before: 200, now: 400, volume: 3000, price: { 198: 1000 } }, // 360 Div, +100% but its hours disagree
  B2: { mechanic: "Breach", before: 200, now: 100, volume: 1000 }, // 120 Div, -50%
});

test("UC-09.3 mechanics are ordered by Divine traded in 24 hours; one under 100 is left out", () => {
  const ranked = rankMechanics(market);
  assert.deepEqual(ranked.map((m) => [m.name, m.traded]), [["Abyss", 1080], ["Essence", 600], ["Breach", 480], ["Ritual", 360]]);
});

test("UC-09.4 trades older than 24 hours do not count", () => {
  // A4 traded 1,000,000 Exalted per hour before the last day: Abyss is still 600 + 300 + 120 + 60.
  assert.equal(rankMechanics(market)[0].traded, 1080);
  // A mechanic whose only trades are old is not ranked.
  const old = league({
    ...Object.fromEntries(Object.entries({ X: { mechanic: "Old", before: 100, now: 100, volume: 0, oldVolume: 1_000_000 } })),
    Y: { mechanic: "Fresh", before: 100, now: 100, volume: 5000 },
  });
  assert.deepEqual(rankMechanics(old).map((m) => m.name), ["Fresh"]);
});

test("UC-09.5 the top 3 items by traded value, with price in Divine and reasons", () => {
  const abyss = rankMechanics(market)[0];
  assert.deepEqual(
    abyss.items.map((i) => [i.name, i.traded, i.price, i.reasons]),
    [["A1", 600, 0.75, []], ["A2", 300, 1, []], ["A3", 120, 1, []]],
  );
  const breach = rankMechanics(market).find((m) => m.name === "Breach")!;
  assert.deepEqual(breach.items.map((i) => [i.name, i.reasons]), [["B1", ["disagree"]], ["B2", []]]);
});

test("UC-09.6 an item's change compares prices 7 days apart, and is empty without an old trade", () => {
  const abyss = rankMechanics(market)[0];
  assert.deepEqual(abyss.items.map((i) => i.change), [50, 0, -50]);
  const ritual = rankMechanics(market).find((m) => m.name === "Ritual")!;
  assert.deepEqual(ritual.items.map((i) => [i.name, i.change]), [["R1", 100], ["R2", null]]);
});

test("UC-09.6 a mechanic's change is the median weighted by traded value", () => {
  const byName = Object.fromEntries(rankMechanics(market).map((m) => [m.name, m]));
  // Abyss: -50 (120), 0 (300), 0 (60), +50 (600); half of 1080 is 540, reached at +50.
  assert.equal(byName.Abyss.change, 50);
  // Items without a change are skipped: only R1 counts.
  assert.equal(byName.Ritual.change, 100);
  // Low-confidence B1 (+100%, weight 360) is skipped: only B2 counts.
  assert.equal(byName.Breach.change, -50);
});

test("UC-09.6 one absurd change does not move the mechanic's change", () => {
  const essence = rankMechanics(market).find((m) => m.name === "Essence")!;
  // E3 is up 99,900%; a mean would be above 10,000. Weighted median of 0 (240), 50 (240), 99,900 (120) is 50.
  const e3 = essence.items.find((i) => i.name === "E3")!;
  assert.ok(e3.change !== null && e3.change > 99_000);
  assert.equal(essence.change, 50);
});

test("UC-09.7 the share of traded value that comes from the top item", () => {
  const byName = Object.fromEntries(rankMechanics(market).map((m) => [m.name, m]));
  near(byName.Abyss.topShare, (600 / 1080) * 100);
  near(byName.Ritual.topShare, (240 / 360) * 100);
});

test("UC-09.8 no ranking when Divine did not trade", () => {
  const items = { A1: { mechanic: "Abyss", before: 100, now: 150, volume: 5000 } };
  assert.deepEqual(rankMechanics(league(items, null)), []);
  assert.equal(rankMechanics(league(items)).length, 1);
});

test("UC-09.3 a mechanic counts what its items traded in both markets", () => {
  const prices = league({ B: { mechanic: "Breach", before: 100, now: 100, volume: 5000 } });
  prices.currencies[0].tradedEx = prices.hours.map(() => 10_000);
  near(rankMechanics(prices)[0].traded, (24 * 10_000) / DIVINE_EX);
});

test("UC-09.11 each mechanic has its traded value as a percent of the first one's", () => {
  const ranked = rankMechanics(market);
  assert.deepEqual(ranked.map((m) => m.name), ["Abyss", "Essence", "Breach", "Ritual"]);
  [1080, 600, 480, 360].forEach((traded, i) => near(ranked[i].ofFirst, (traded / 1080) * 100));
});
