// Use cases: docs/use-cases/05-web.md

import { test } from "node:test";
import assert from "node:assert/strict";

import type { LeaguePrices, PublishedSeries } from "../../src/pricing/types.ts";
import { formatNumber } from "../../web/src/domain/format.ts";
import { toRows } from "../../web/src/domain/rows.ts";
import { availableUnits, ratesFor } from "../../web/src/domain/units.ts";
import { parseView, toSearch } from "../../web/src/domain/view.ts";

const hours = [0, 3600];

function series(name: string, priceEx: (number | null)[]): PublishedSeries {
  return { id: name, name, category: "Core", priceEx, volumeEx: priceEx };
}

function league(...currencies: PublishedSeries[]): LeaguePrices {
  return { updatedAt: "", lowConfidenceBelowDiv: 0, hours, divineRate: [200, 400], currencies };
}

const full = league(
  series("Divine Orb", [200, 400]),
  series("Chaos Orb", [20, 40]),
  series("Mirror of Kalandra", [1000, null]),
);

test("UC-05.1 rates come from the chosen currency, hour by hour", () => {
  assert.deepEqual(ratesFor(full, "div"), [200, 400]);
  assert.deepEqual(ratesFor(full, "chaos"), [20, 40]);
  assert.deepEqual(ratesFor(full, "mirror"), [1000, null]);
});

test("UC-05.1 prices, volume and change follow Chaos", () => {
  const [divine, chaos] = toRows(full, "chaos");
  assert.deepEqual([divine.price, divine.volume], [10, 20]);
  assert.equal(chaos.price, 1);
});

test("UC-05.1 an hour where the Mirror did not trade has no Mirror value", () => {
  const [divine] = toRows(full, "mirror");
  assert.equal(divine.price, 0.2);
  // Age follows the market, not the display currency: Divine itself traded in the newest hour (UC-06.4).
  assert.equal(divine.ageHours, 0);
});

test("UC-05.11 only currencies the league traded are offered", () => {
  assert.deepEqual(availableUnits(full), ["ex", "div", "chaos", "mirror"]);
  assert.deepEqual(availableUnits(league(series("Chaos Orb", [null, 40]))), ["ex", "div", "chaos"]);
  assert.deepEqual(availableUnits({ ...league(), divineRate: [null, null] }), ["ex"]);
});

test("UC-05.7 Chaos and Mirror are kept in the URL", () => {
  const leagues = [{ slug: "standard", name: "Standard", markets: 1, lastTradedHour: 0 }];
  for (const unit of ["chaos", "mirror"] as const) {
    const view = { league: "standard", unit, item: "divine-orb", range: "7d" } as const;
    assert.deepEqual(parseView(toSearch(view), leagues), view);
  }
});

test("UC-05.9 tiny values read as a fraction", () => {
  assert.equal(formatNumber(1 / 72_000), "1/72K");
  assert.equal(formatNumber(7.6e-10), "1/1.3B");
  assert.equal(formatNumber(0), "0");
});
