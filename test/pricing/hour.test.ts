// Use cases: docs/use-cases/03-pricing.md

import { test } from "node:test";
import assert from "node:assert/strict";

import { LOW_CONFIDENCE_BELOW_DIV, priceHour } from "../../src/pricing/hour.ts";
import { CHAOS, DIVINE, EXALTED, RATE, chaosDivine, chaosExalted, divineExalted, market } from "./fixtures.ts";

const close = (actual: number | null | undefined, expected: number) =>
  assert.ok(typeof actual === "number" && Math.abs(actual - expected) < 1e-9, `${actual} != ${expected}`);

test("UC-03.1 the price is the volume-weighted average", () => {
  const chaos = priceHour([chaosExalted]).prices.get(CHAOS);
  close(chaos?.priceEx, 15759 / 473);
  close(chaos?.volumeEx, 15759);
});

test("UC-03.2 a Divine market is converted with the rate of the hour", () => {
  const chaos = priceHour([divineExalted, chaosDivine]).prices.get(CHAOS);
  close(chaos?.priceEx, (8060 / 104360) * RATE);
  close(chaos?.volumeEx, 8060 * RATE);
});

test("UC-03.3 with both markets, the one that traded more units wins in any order", () => {
  for (const markets of [
    [divineExalted, chaosDivine, chaosExalted],
    [chaosExalted, chaosDivine, divineExalted],
  ]) {
    close(priceHour(markets).prices.get(CHAOS)?.priceEx, (8060 / 104360) * RATE);
  }
  const thin = market([CHAOS, 1, 13, 13], [DIVINE, 1, 1, 1]);
  const deep = market([CHAOS, 1000, 1, 1], [EXALTED, 33000, 33, 33]);
  close(priceHour([divineExalted, thin, deep]).prices.get(CHAOS)?.priceEx, 33);
});

test("UC-03.4 Exalted is 1 and Divine comes from the Divine/Exalted market", () => {
  const { prices, divineRate } = priceHour([divineExalted]);
  close(divineRate, RATE);
  close(prices.get(DIVINE)?.priceEx, RATE);
  close(prices.get(DIVINE)?.volumeEx, 105031);
  assert.deepEqual(prices.get(EXALTED), { priceEx: 1, volumeEx: null });
});

test("UC-03.6 no volume on either side means no price", () => {
  for (const [c, ex] of [[0, 0], [0, 300], [10, 0]]) {
    const { prices } = priceHour([market([CHAOS, c, 1, 1], [EXALTED, ex, 30, 30])]);
    assert.equal(prices.has(CHAOS), false, `${c}/${ex}`);
  }
});

test("UC-03.6 without a Divine rate there is no conversion", () => {
  const { prices, divineRate } = priceHour([chaosDivine]);
  assert.equal(divineRate, null);
  assert.equal(prices.has(CHAOS), false);
  assert.equal(prices.has(DIVINE), false);
});

test("UC-06.10 the doubt threshold is 1 Divine", () => {
  assert.equal(LOW_CONFIDENCE_BELOW_DIV, 1);
});

test("UC-06.10 an hour's price carries no range", () => {
  assert.deepEqual(priceHour([chaosExalted]).prices.get(CHAOS), { priceEx: 15759 / 473, volumeEx: 15759 });
});

test("UC-03.8 pairs without Exalted or Divine are ignored", () => {
  const other = market([CHAOS, 10, 1, 1], ["Metadata/Items/Currency/Other", 5, 1, 1]);
  const { prices } = priceHour([divineExalted, other]);
  assert.deepEqual([...prices.keys()].sort(), [DIVINE, EXALTED].sort());
});
