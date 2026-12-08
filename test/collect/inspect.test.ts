import { test } from "node:test";
import assert from "node:assert/strict";

import { summariseHour } from "../../src/collect/inspect.ts";
import type { Market } from "../../src/shared/market.ts";

function market(league: string, id: string, volume: number): Market {
  return {
    league,
    market_id: id,
    market_pair: ["a", "b"],
    volume_traded: { a: volume, b: 0 },
    lowest_stock: {},
    highest_stock: {},
    lowest_ratio: {},
    highest_ratio: {},
  };
}

test("summariseHour counts markets per league and ranks by volume", () => {
  const summary = summariseHour([market("X", "low", 1), market("X", "high", 9), market("Y", "mid", 5)], 2);
  assert.equal(summary.markets, 3);
  assert.deepEqual(summary.byLeague, { X: 2, Y: 1 });
  assert.deepEqual(summary.topByVolume.map((t) => t.marketId), ["high", "mid"]);
});
