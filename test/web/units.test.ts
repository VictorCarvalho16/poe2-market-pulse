// Use cases: docs/use-cases/05-web.md

import { test } from "node:test";
import assert from "node:assert/strict";

import type { LeaguePrices, PublishedSeries } from "../../src/pricing/types.ts";
import { formatNumber } from "../../web/src/domain/format.ts";
import { toRows } from "../../web/src/domain/rows.ts";
import { pickUnit, ratesFor, unitOptions } from "../../web/src/domain/units.ts";
import { parseView, toSearch } from "../../web/src/domain/view.ts";

const hours = [0, 3600];

function series(name: string, priceEx: (number | null)[]): PublishedSeries {
  return { id: name, name, category: "Core", priceEx, volumeEx: priceEx, tradedEx: priceEx };
}

function league(...currencies: PublishedSeries[]): LeaguePrices {
  return { updatedAt: "", lowConfidenceBelowDiv: 0, hours, divineRate: [200, 400], currencies };
}

const full = league(
  series("Divine Orb", [200, 400]),
  series("Exalted Orb", [1, 1]),
  series("Regal Orb", [5, 8]),
  series("Chaos Orb", [20, 40]),
  series("Vaal Orb", [null, null]),
  series("Mirror of Kalandra", [1000, null]),
);

test("UC-05.1 rates come from the chosen currency, hour by hour", () => {
  assert.deepEqual(ratesFor(full, "exalted-orb"), [1, 1]);
  assert.deepEqual(ratesFor(full, "divine-orb"), [200, 400]);
  assert.deepEqual(ratesFor(full, "chaos-orb"), [20, 40]);
  assert.deepEqual(ratesFor(full, "mirror-of-kalandra"), [1000, null]);
  assert.deepEqual(ratesFor(full, "regal-orb"), [5, 8]);
  assert.deepEqual(ratesFor(full, "not-traded-here"), [null, null]);
});

test("UC-05.1 prices, volume and change follow Chaos", () => {
  const [divine, , , chaos] = toRows(full, "chaos-orb");
  assert.deepEqual([divine.price, divine.volume], [10, 20]);
  assert.equal(chaos.price, 1);
});

test("UC-05.1 any catalog currency can be the unit", () => {
  const [divine] = toRows(full, "regal-orb");
  assert.equal(divine.price, 45); // median of 200/5 and 400/8
});

test("UC-05.1 an hour where the Mirror did not trade has no Mirror value", () => {
  const [divine] = toRows(full, "mirror-of-kalandra");
  assert.equal(divine.price, 0.2);
  // Age follows the market, not the display currency: Divine itself traded in the newest hour (UC-06.4).
  assert.equal(divine.ageHours, 0);
});

test("UC-05.12 every traded currency is offered, the usual four first", () => {
  assert.deepEqual(unitOptions(full), [
    ["exalted-orb", "Exalted Orb"],
    ["divine-orb", "Divine Orb"],
    ["chaos-orb", "Chaos Orb"],
    ["mirror-of-kalandra", "Mirror of Kalandra"],
    ["regal-orb", "Regal Orb"],
  ]);
});

test("UC-05.11 only currencies the league traded are offered, Exalted always", () => {
  assert.deepEqual(unitOptions(league(series("Chaos Orb", [null, 40]))), [
    ["exalted-orb", "Exalted Orb"],
    ["divine-orb", "Divine Orb"],
    ["chaos-orb", "Chaos Orb"],
  ]);
  assert.deepEqual(unitOptions({ ...league(), divineRate: [null, null] }), [["exalted-orb", "Exalted Orb"]]);
});

test("UC-05.11 a currency the league never traded falls back to Exalted", () => {
  const options = unitOptions(full);
  assert.equal(pickUnit("regal-orb", options), "regal-orb");
  assert.equal(pickUnit("vaal-orb", options), "exalted-orb");
  assert.equal(pickUnit("gold", options), "exalted-orb");
});

test("UC-05.12 the currency is kept in the URL by name", () => {
  const leagues = [{ slug: "standard", name: "Standard", markets: 1, lastTradedHour: 0 }];
  for (const unit of ["chaos-orb", "mirror-of-kalandra", "regal-orb"]) {
    const view = { league: "standard", unit, item: "divine-orb", range: "7d", tab: "prices" } as const;
    assert.deepEqual(parseView(toSearch(view), leagues), view);
  }
});

test("UC-05.12 links from before the select still open the same currency", () => {
  const leagues = [{ slug: "standard", name: "Standard", markets: 1, lastTradedHour: 0 }];
  const unit = (old: string) => parseView(`?unit=${old}`, leagues).unit;
  assert.deepEqual(["ex", "div", "chaos", "mirror"].map(unit), ["exalted-orb", "divine-orb", "chaos-orb", "mirror-of-kalandra"]);
});

test("UC-05.9 tiny values read as a fraction", () => {
  assert.equal(formatNumber(1 / 72_000), "1/72K");
  assert.equal(formatNumber(7.6e-10), "1/1.3B");
  assert.equal(formatNumber(0), "0");
});
