import { test } from "node:test";
import assert from "node:assert/strict";

import { formatChange, formatNumber } from "../../web/src/domain/format.ts";
import { isStale, lastHours, parseView, toSearch } from "../../web/src/domain/view.ts";

const leagues = [
  { slug: "standard", name: "Standard", markets: 2 },
  { slug: "hardcore", name: "Hardcore", markets: 1 },
];
const defaults = { league: "standard", unit: "ex", item: "divine-orb", range: "7d" } as const;

test("UC-05.6 a range keeps the last hours and their gaps", () => {
  const hours = Array.from({ length: 200 }, (_, i) => i * 3600);
  const values = hours.map((_, i) => (i === 190 ? null : i));
  const [h, v] = lastHours(hours, values, "24h");
  assert.equal(h.length, 24);
  assert.equal(h.at(-1), 199 * 3600);
  assert.equal(v[24 - 10], null);
  assert.equal(lastHours(hours, values, "7d")[0].length, 168);
  assert.equal(lastHours(hours, values, "14d")[0].length, 200);
});

test("UC-05.7 the view round-trips through the URL", () => {
  const view = { league: "hardcore", unit: "div", item: "chaos-orb", range: "24h" } as const;
  assert.deepEqual(parseView(toSearch(view), leagues), view);
});

test("UC-05.7 missing or unknown values fall back to the defaults", () => {
  assert.deepEqual(parseView("", leagues), defaults);
  assert.deepEqual(parseView("?league=nope&unit=gold&range=1y", leagues), defaults);
});

test("UC-05.8 data is stale 3 hours after its newest hour ended", () => {
  const end = 10 * 3600;
  assert.equal(isStale(9 * 3600, (end + 3 * 3600) * 1000), false);
  assert.equal(isStale(9 * 3600, (end + 3 * 3600 + 60) * 1000), true);
});

test("UC-05.9 numbers stay readable at any size", () => {
  assert.equal(formatNumber(19_911_014), "19.9M");
  assert.equal(formatNumber(1794.6), "1,795");
  assert.equal(formatNumber(276.9), "277");
  assert.equal(formatNumber(33.317), "33.3");
  assert.equal(formatNumber(1), "1");
  assert.equal(formatNumber(0.15432), "0.154");
  assert.equal(formatNumber(0.00055672), "0.000557");
  assert.equal(formatNumber(null), "—");
});

test("UC-05.9 changes carry an arrow and a sign", () => {
  assert.equal(formatChange(12.34), "▲ +12.3%");
  assert.equal(formatChange(-4), "▼ −4.0%");
  assert.equal(formatChange(0.01), "0.0%");
  assert.equal(formatChange(null), "—");
});
