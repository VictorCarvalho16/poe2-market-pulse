// Use cases: docs/use-cases/14-movers.md

import { test } from "node:test";
import assert from "node:assert/strict";

import type { LeaguePrices } from "../../src/pricing/types.ts";
import { findMovers } from "../../web/src/domain/movers.ts";
import { toRows } from "../../web/src/domain/rows.ts";

const H = 3600;
const LENGTH = 48;
const DIVINE_EX = 200;

/** Price before and now, in Exalted, and Divine traded over the last 24 hours. */
type Spec = { before: number; now: number; divine?: number; lastHour?: number };

function league(items: Record<string, Spec>, divineRate: number | null = DIVINE_EX): LeaguePrices {
  const hours = Array.from({ length: LENGTH }, (_, i) => i * H);
  return {
    updatedAt: "",
    lowConfidenceBelowDiv: 1,
    hours,
    divineRate: hours.map(() => divineRate),
    currencies: Object.entries(items).map(([name, { before, now, divine = 2400, lastHour = now }]) => {
      const volumeEx = hours.map(() => (divine * DIVINE_EX) / 24);
      return {
        id: `id/${name}`,
        name,
        category: "Core",
        // The change compares hours 45..47 with hours 22..24.
        priceEx: hours.map((_, i) => (i === LENGTH - 1 ? lastHour : i > 30 ? now : before)),
        volumeEx,
        tradedEx: volumeEx,
      };
    }),
  };
}

const names = (prices: LeaguePrices, unit = "exalted-orb") => {
  const { up, down } = findMovers(prices, unit);
  return { up: up.map((r) => r.name), down: down.map((r) => r.name) };
};

test("UC-14.1 the 3 largest rises and falls, largest first", () => {
  const prices = league({
    U10: { before: 100, now: 110 },
    U40: { before: 100, now: 140 },
    U20: { before: 100, now: 120 },
    U30: { before: 100, now: 130 },
    D10: { before: 100, now: 90 },
    D40: { before: 100, now: 60 },
    D20: { before: 100, now: 80 },
    D30: { before: 100, now: 70 },
  });
  assert.deepEqual(names(prices), { up: ["U40", "U30", "U20"], down: ["D40", "D30", "D20"] });
});

test("UC-14.1 the change is the one of the table, in the display currency", () => {
  const prices = league({ A: { before: 100, now: 150 } });
  prices.divineRate = prices.hours.map((_, i) => (i > 30 ? 250 : 200)); // Divine rose 25%
  const [mover] = findMovers(prices, "divine-orb").up;
  assert.equal(mover.change, toRows(prices, "divine-orb")[0].change);
  assert.ok(Math.abs(mover.change! - 20) < 1e-9, String(mover.change));
});

test("UC-14.2 a currency needs 100 Divine traded in 24 hours, whatever the display currency", () => {
  const prices = league({ Thin: { before: 100, now: 200, divine: 96 }, Enough: { before: 100, now: 150, divine: 120 } });
  for (const unit of ["exalted-orb", "divine-orb"]) assert.deepEqual(names(prices, unit), { up: ["Enough"], down: [] }, unit);
});

test("UC-14.2 nothing is listed when Divine never traded", () => {
  assert.deepEqual(names(league({ A: { before: 100, now: 200 } }, null)), { up: [], down: [] });
});

test("UC-14.3 a price with a low-confidence reason is left out", () => {
  const prices = league({ Wobbly: { before: 100, now: 150, lastHour: 400 }, Steady: { before: 100, now: 120 } });
  assert.deepEqual(toRows(prices, "exalted-orb")[0].reasons, ["disagree"]);
  assert.deepEqual(names(prices), { up: ["Steady"], down: [] });
});

test("UC-14.4 a move under 5% is left out, and 5% is enough", () => {
  const prices = league({ Up4: { before: 100, now: 104 }, Up5: { before: 100, now: 105 }, Down4: { before: 100, now: 96 }, Down5: { before: 100, now: 95 } });
  assert.deepEqual(names(prices), { up: ["Up5"], down: ["Down5"] });
});
