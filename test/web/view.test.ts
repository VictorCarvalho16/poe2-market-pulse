import { test } from "node:test";
import assert from "node:assert/strict";

import { formatChange, formatNumber } from "../../web/src/domain/format.ts";
import { defaultLeague, delayedHours, isInactive, lastHours, parseView, toSearch } from "../../web/src/domain/view.ts";

const H = 3600;
const NEWEST = 1000 * H;
const leagues = [
  { slug: "standard", name: "Standard", markets: 2, lastTradedHour: NEWEST },
  { slug: "hardcore", name: "Hardcore", markets: 1, lastTradedHour: NEWEST },
];
const defaults = { league: "standard", unit: "exalted-orb", item: "divine-orb", range: "7d", tab: "prices" } as const;

test("UC-05.6 a range keeps the last hours and their gaps", () => {
  const hours = Array.from({ length: 200 }, (_, i) => i * 3600);
  const values = hours.map((_, i) => (i === 190 ? null : i));
  const [h, v] = lastHours(hours, values, "24h");
  assert.equal(h.length, 24);
  assert.equal(h.at(-1), 199 * 3600);
  assert.equal(v[24 - 10], null);
  assert.equal(lastHours(hours, values, "7d")[0].length, 168);
  assert.equal(lastHours(hours.slice(0, 100), values.slice(0, 100), "7d")[0].length, 100);
});

test("UC-05.7 the view round-trips through the URL", () => {
  const view = { league: "hardcore", unit: "divine-orb", item: "chaos-orb", range: "24h", tab: "prices" } as const;
  assert.deepEqual(parseView(toSearch(view), leagues), view);
});

test("UC-05.7 missing or unknown values fall back to the defaults", () => {
  assert.deepEqual(parseView("", leagues), defaults);
  assert.deepEqual(parseView("?league=nope&unit=Not%20a%20currency&range=1y", leagues), defaults);
});

test("UC-06.7 a league quiet for 24 hours or more is inactive", () => {
  const quiet = (hours: number) => ({ slug: "x", name: "X", markets: 0, lastTradedHour: NEWEST - hours * H });
  const index = (hours: number) => [...leagues, quiet(hours)];
  assert.equal(isInactive(quiet(23), index(23)), false);
  assert.equal(isInactive(quiet(24), index(24)), true);
  assert.equal(isInactive(quiet(25), index(25)), true);
  assert.equal(isInactive(leagues[0], leagues), false);
});

test("UC-06.8 the site is delayed once its newest hour ended more than 3 hours ago", () => {
  const ended = (NEWEST + H) * 1000;
  assert.equal(delayedHours(leagues, ended + 3 * H * 1000), null);
  assert.equal(delayedHours(leagues, ended + 3 * H * 1000 + 60_000), 3);
  assert.equal(delayedHours(leagues, ended + 5.5 * H * 1000), 5);
  // The newest hour across all leagues counts, not the first league's.
  const index = [{ ...leagues[0], lastTradedHour: NEWEST - 10 * H }, leagues[1]];
  assert.equal(delayedHours(index, ended + H * 1000), null);
});

test("UC-06.9 the page opens on the busiest active league", () => {
  const ended = { slug: "ended", name: "Ended", markets: 0, lastTradedHour: NEWEST - 30 * H };
  const quietHour = { slug: "quiet", name: "Quiet", markets: 0, lastTradedHour: NEWEST - 2 * H };
  assert.equal(defaultLeague(leagues), "standard");
  assert.equal(defaultLeague([ended, quietHour, { ...leagues[0], markets: 0 }]), "quiet");
  assert.equal(parseView("", [ended, ...leagues]).league, "standard");
  assert.equal(parseView("?league=nope", [ended, ...leagues]).league, "standard");
  assert.equal(parseView("?league=ended", [ended, ...leagues]).league, "ended", "a shared link still opens an inactive league");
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

test("UC-13.1 the tab is kept in the URL, and an unknown one opens the prices", () => {
  for (const tab of ["prices", "plays", "drops"] as const) {
    assert.equal(parseView(toSearch({ ...defaults, tab }), leagues).tab, tab);
  }
  assert.equal(parseView("?tab=nope", leagues).tab, "prices");
});
