// Use cases: docs/use-cases/11-plays.md

import { test } from "node:test";
import assert from "node:assert/strict";

import { DIVINE, EXALTED } from "../../src/pricing/hour.ts";
import type { PairSeries, PairsFile, PublishedBase } from "../../src/pricing/types.ts";
import { filterBlock } from "../../web/src/domain/bases.ts";
import { EMPTY_SETTINGS, loadPlaySettings, savePlaySettings } from "../../web/src/domain/play-settings.ts";
import { atLivePrices, CHAOS, findSpreads, type Balances, type PlaySettings, type Spread } from "../../web/src/domain/plays.ts";
import type { KeyValueStore } from "../../web/src/domain/favourites.ts";

const H = 3600;
const OMEN = "id/OmenGood";
const GEM = "id/GemInExalted";

type Hourly = number | null | (number | null)[];
const hourly = (v: Hourly) => (Array.isArray(v) ? v : [v, v, v]);

type Market = { rate: Hourly; low: Hourly; high: Hourly; volumeEx?: Hourly; stockA?: Hourly; stockB?: Hourly };

/** A market where every hour looks the same unless an array is given. Prices are b per a. */
function pair(a: string, b: string, m: Market): PairSeries {
  return {
    a,
    b,
    rate: hourly(m.rate),
    low: hourly(m.low),
    high: hourly(m.high),
    stockA: hourly(m.stockA ?? 100),
    stockB: hourly(m.stockB ?? 100),
    volumeEx: hourly(m.volumeEx ?? 100_000),
  };
}

const names = (...ids: string[]) =>
  Object.fromEntries([
    [CHAOS, { name: "Chaos Orb", reviewed: true }],
    [EXALTED, { name: "Exalted Orb", reviewed: true }],
    [DIVINE, { name: "Divine Orb", reviewed: true }],
    ...ids.map((id) => [id, { name: id.slice(3), reviewed: false }]),
  ]);

function file(...pairs: PairSeries[]): PairsFile {
  const ids = [...new Set(pairs.flatMap((p) => [p.a, p.b]))].filter((id) => id.startsWith("id/"));
  return { updatedAt: "", hours: [0, H, 2 * H], names: names(...ids), pairs };
}

// Core markets with ranges under 5 %, so they are not spreads themselves. 1 Divine = 300 Ex, 1 Chaos = 15 Ex.
const core = [
  pair(DIVINE, EXALTED, { rate: 300, low: 297, high: 303 }),
  pair(CHAOS, EXALTED, { rate: 15, low: 14.9, high: 15.1 }),
  pair(DIVINE, CHAOS, { rate: 20, low: 19.9, high: 20.1 }),
];
/** An omen traded against Chaos: typical low 15, average 16.2, high 17. */
const omen: Market = { rate: 16.2, low: 15, high: 17 };
const OMEN_SPREAD = 16.2 / 15 - 1; // 8 %, from the low to the average

const none: PlaySettings = EMPTY_SETTINGS;
const holding = (balances: Partial<Balances>, feePct: number | null = null): PlaySettings => ({
  balances: { ...EMPTY_SETTINGS.balances, ...balances },
  feePct,
});
const close = (actual: number | null, expected: number, message?: string) =>
  assert.ok(actual !== null && Math.abs(actual - expected) < 1e-9, message ?? `${actual} ≠ ${expected}`);
const find = (spreads: Spread[], item: string, quote: string) => spreads.find((s) => s.item === item && s.quote === quote);

test("UC-11.3 a liquid market with a wide enough range is a spread", () => {
  const s = find(findSpreads(file(...core, pair(OMEN, CHAOS, omen)), none), OMEN, CHAOS);
  assert.ok(s);
  close(s.low, 15);
  close(s.mid, 16.2);
  close(s.spread, OMEN_SPREAD);
  close(s.drift, 0);
  close(s.volumeEx, 100_000);
  close(s.volumeQuote, 100_000 / 15);
  assert.equal(s.reviewed, false);
});

test("UC-11.3 a pair stored quote first reads the same", () => {
  const flipped = pair(CHAOS, OMEN, { rate: 1 / 16.2, low: 1 / 17, high: 1 / 15 });
  const s = find(findSpreads(file(...core, flipped), none), OMEN, CHAOS);
  assert.ok(s);
  close(s.low, 15);
  close(s.mid, 16.2);
});

test("UC-11.3 core pairs are quoted in the currency worth more", () => {
  // 1 Chaos = 15 Ex, so Exalted is the item and Chaos the quote.
  const wide = [core[0], pair(CHAOS, EXALTED, { rate: 15, low: 14, high: 16 }), core[2]];
  const spreads = findSpreads(file(...wide), none);
  const s = find(spreads, EXALTED, CHAOS);
  assert.ok(s);
  close(s.low, 1 / 16);
  close(s.mid, 1 / 15);
  assert.equal(find(spreads, CHAOS, EXALTED), undefined);
});

test("UC-11.4 thin, gappy, one-sided, drifting and stray-trade markets are not spreads", () => {
  const cases: Record<string, Market> = {
    thin: { ...omen, volumeEx: 1000 }, // under 5 Divine (1,500 Ex) an hour
    gap: { ...omen, rate: [null, 16.2, 16.2] },
    "one-sided": { ...omen, stockB: [100, 100, 0] }, // no Chaos on offer in the newest hour
    drift: { ...omen, rate: [14.2, 16.2, 16.4] }, // 15 % over 3 hours
    "stray low": { ...omen, low: 7 },
    "stray high": { ...omen, high: 40 },
    // Perfect Orb of Transmutation, 2026-12-20: whole-number steps around an average of 2 Chaos.
    "whole steps": { rate: 2, low: 1, high: 3 },
    "low just over 15 % away": { ...omen, low: 16.2 / 1.16 },
  };
  const pairs = Object.entries(cases).map(([label, m]) => pair(`id/${label}`, CHAOS, m));
  const spreads = findSpreads(file(...core, pair(OMEN, CHAOS, omen), ...pairs), none);
  assert.ok(find(spreads, OMEN, CHAOS), "the good market is listed");
  for (const label of Object.keys(cases)) assert.equal(find(spreads, `id/${label}`, CHAOS), undefined, label);
});

test("UC-11.4 a range whose average is under 5 % from the low is not a spread, however high it reached", () => {
  const low = pair(OMEN, CHAOS, { rate: 15.6, low: 15, high: 17.5 }); // 4 % to the average, 17 % to the high
  assert.equal(find(findSpreads(file(...core, low), none), OMEN, CHAOS), undefined);
});

test("UC-11.4 without a Divine price no volume can be judged, so no spread", () => {
  assert.deepEqual(findSpreads(file(core[1], core[2], pair(OMEN, CHAOS, omen)), none), []);
});

test("UC-11.5 each spread is a buy order at the low and a sell order at the average", () => {
  const s = find(findSpreads(file(...core, pair(OMEN, CHAOS, omen)), none), OMEN, CHAOS)!;
  assert.deepEqual(
    s.orders.map((o) => [o.side, o.price, o.text]),
    [
      ["buy", 15, "Buy order: pay at most 15 Chaos Orb for 1 OmenGood"],
      ["sell", 16.2, "Sell order: ask at least 16.2 Chaos Orb for 1 OmenGood"],
    ],
  );
});

test("UC-11.5 an item worth less than one quote turns the orders around", () => {
  const wide = [core[0], pair(CHAOS, EXALTED, { rate: 15, low: 14, high: 16 }), core[2]];
  const s = find(findSpreads(file(...wide), none), EXALTED, CHAOS)!;
  assert.deepEqual(
    s.orders.map((o) => o.text),
    ["Buy order: get at least 16 Exalted Orb for 1 Chaos Orb", "Sell order: give at most 15 Exalted Orb for 1 Chaos Orb"],
  );
});

test("UC-11.5 Runic Alloy, 2026-12-22: the sell order asks the average, not the 10 per Divine of the best trades", () => {
  // Divine is stored first: 10.73, 11.46 and 11.7 Alloy per Divine on average, 13 at the cheapest, 10 at the dearest.
  const alloy = pair(DIVINE, "id/RunicAlloy", { rate: [10.73, 11.46, 11.7], low: [10, 10, 11], high: [13, 12, 13] });
  const s = find(findSpreads(file(...core, alloy), none), "id/RunicAlloy", DIVINE)!;
  assert.deepEqual(
    s.orders.map((o) => o.text),
    ["Buy order: get at least 13 RunicAlloy for 1 Divine Orb", "Sell order: give at most 11.5 RunicAlloy for 1 Divine Orb"],
  );
  close(s.spread, 13 / 11.46 - 1); // 13 %, where the high gave 30 %
});

const mixed = file(
  ...core,
  pair(OMEN, CHAOS, omen),
  pair(GEM, EXALTED, { rate: 50, low: 45, high: 55, volumeEx: 300_000 }), // 11 % in Exalted
);

const alloyFile = file(
  ...core,
  pair(DIVINE, "id/RunicAlloy", { rate: [10.73, 11.46, 11.7], low: [10, 10, 11], high: [13, 12, 13] }),
);

test("UC-11.12 Runic Alloy bought at 13 and sold at 14 per Divine is a loss", () => {
  const s = find(findSpreads(alloyFile, holding({ divine: 2 })), "id/RunicAlloy", DIVINE)!;
  const live = atLivePrices(s, 13, 14, null)!;
  assert.equal(live.verdict, "loss");
  close(live.spread, 13 / 14 - 1);
  close(live.gain, 2 * (13 / 14 - 1)); // 26 Alloy for 2 Divine
});

test("UC-11.12 prices per item are read as they are, and the size is whole items at the live price", () => {
  const s = find(findSpreads(file(...core, pair(OMEN, CHAOS, omen)), holding({ chaos: 100 })), OMEN, CHAOS)!;
  const live = atLivePrices(s, 16, 18, null)!;
  assert.equal(live.verdict, "good");
  close(live.spread, 0.125);
  assert.equal(live.items, 6); // 96 of the 100 Chaos
  close(live.gain, 12);
});

test("UC-11.12 the fee counts twice, and under 5 % is thin", () => {
  const s = find(findSpreads(file(...core, pair(OMEN, CHAOS, omen)), none), OMEN, CHAOS)!;
  const at = (sell: number, fee: number | null) => atLivePrices(s, 100, sell, fee)!;
  assert.equal(at(104, null).verdict, "thin");
  assert.equal(at(106, null).verdict, "good");
  assert.equal(at(106, 1).verdict, "thin");
  assert.equal(at(106, 3).verdict, "loss");
  assert.equal(at(100, null).verdict, "loss");
  assert.deepEqual([at(106, null).items, at(106, null).gain], [null, null], "no size without balances");
});

test("UC-11.12 nothing is said until both prices are above 0", () => {
  const s = find(findSpreads(alloyFile, none), "id/RunicAlloy", DIVINE)!;
  for (const [buy, sell] of [[0, 14], [13, 0], [-1, 14], [NaN, 14]]) assert.equal(atLivePrices(s, buy, sell, null), null);
});

test("UC-11.6 only quotes you hold are offered", () => {
  const spreads = findSpreads(mixed, holding({ exalted: 100 }));
  assert.ok(spreads.length > 0);
  assert.ok(spreads.every((s) => s.quote === EXALTED));
});

test("UC-11.6 without balances, spreads are listed without size or gain", () => {
  const spreads = findSpreads(mixed, none);
  assert.ok(find(spreads, OMEN, CHAOS) && find(spreads, GEM, EXALTED));
  for (const s of spreads) assert.deepEqual([s.size, s.gain, s.gainEx], [null, null, null]);
});

test("UC-11.7 size is the balance in whole items, capped at 10 % of the hourly volume in the quote", () => {
  const omens = file(...core, pair(OMEN, CHAOS, omen));
  // 100 Chaos buys 6 omens at 15.
  const small = find(findSpreads(omens, holding({ chaos: 100 })), OMEN, CHAOS)!;
  assert.equal(small.size, 90);
  close(small.gain, 90 * OMEN_SPREAD);
  close(small.gainEx, 90 * OMEN_SPREAD * 15);

  // The cap is 666.7 Chaos: 44 omens.
  const large = find(findSpreads(omens, holding({ chaos: 10_000 })), OMEN, CHAOS)!;
  assert.equal(large.size, 44 * 15);
});

test("UC-11.7 a spread whose item you cannot afford once is hidden", () => {
  const omens = file(...core, pair(OMEN, CHAOS, omen));
  assert.equal(find(findSpreads(omens, holding({ chaos: 10 })), OMEN, CHAOS), undefined);
});

test("UC-11.7 the gold fee is taken once per order, and can hide a spread", () => {
  const omens = file(...core, pair(OMEN, CHAOS, omen));
  const s = find(findSpreads(omens, holding({ chaos: 100 }, 1)), OMEN, CHAOS)!;
  close(s.spread, OMEN_SPREAD);
  close(s.spreadAfterFee, OMEN_SPREAD - 0.02);
  close(s.gain, 90 * (OMEN_SPREAD - 0.02));

  assert.equal(find(findSpreads(omens, holding({ chaos: 100 }, 3)), OMEN, CHAOS), undefined, "8 % − 6 % is under 5 %");
});

test("UC-11.8 spreads are ordered by gain in Exalted", () => {
  const spreads = findSpreads(mixed, holding({ chaos: 1000, exalted: 1000 }));
  assert.ok(spreads.length >= 2);
  const gains = spreads.map((s) => s.gainEx!);
  assert.deepEqual(gains, [...gains].sort((a, b) => b - a));
});

test("UC-11.8 without balances, spreads are ordered by spread", () => {
  const spreads = findSpreads(mixed, none);
  const widths = spreads.map((s) => s.spread);
  assert.deepEqual(widths, [...widths].sort((a, b) => b - a));
  assert.equal(spreads[0].item, GEM);
});

function fakeStore(initial: Record<string, string> = {}): KeyValueStore & { data: Record<string, string> } {
  const data = { ...initial };
  return { data, getItem: (k) => data[k] ?? null, setItem: (k, v) => void (data[k] = v) };
}

test("UC-11.8 balances and fee are read back on the next visit", () => {
  const store = fakeStore();
  const settings = holding({ chaos: 40, divine: 2 }, 1.5);
  savePlaySettings(store, settings);
  assert.deepEqual(loadPlaySettings(store), settings);
});

test("UC-11.8 unreadable or unavailable storage gives empty balances and no error", () => {
  const saved = fakeStore();
  savePlaySettings(saved, holding({ chaos: 1 }));
  const key = Object.keys(saved.data)[0];
  assert.ok(key, "settings are saved under a key");

  assert.deepEqual(loadPlaySettings(null), EMPTY_SETTINGS);
  assert.deepEqual(loadPlaySettings(fakeStore({ [key]: "not json" })), EMPTY_SETTINGS);
  assert.deepEqual(
    loadPlaySettings(fakeStore({ [key]: JSON.stringify({ balances: { chaos: "x", exalted: -5, divine: 3 }, feePct: "a" }) })),
    holding({ divine: 3 }),
  );
  const broken: KeyValueStore = {
    getItem: () => {
      throw new Error("blocked");
    },
    setItem: () => {
      throw new Error("full");
    },
  };
  assert.deepEqual(loadPlaySettings(broken), EMPTY_SETTINGS);
  assert.doesNotThrow(() => savePlaySettings(broken, EMPTY_SETTINGS));
});

const base = (b: string, tier: "top" | "good", minItemLevel: number): PublishedBase => ({
  base: b,
  slot: "amulet",
  minItemLevel,
  tier,
  note: "",
  source: "test",
});

test("UC-11.11 one filter block per tier and item level, top tier and higher level first", () => {
  const text = filterBlock([
    base("Gold Ring", "good", 75),
    base("Absent Amulet", "top", 82),
    base("Stellar Amulet", "top", 84),
    base("Absent Amulet", "top", 82),
    base("Breach Ring", "top", 82),
  ]);
  assert.equal(
    text,
    [
      "Show # poe2-market-pulse: top bases",
      '    BaseType == "Stellar Amulet"',
      "    ItemLevel >= 84",
      "    SetFontSize 45",
      "    SetBorderColor 255 200 0",
      "",
      "Show # poe2-market-pulse: top bases",
      '    BaseType == "Absent Amulet" "Breach Ring"',
      "    ItemLevel >= 82",
      "    SetFontSize 45",
      "    SetBorderColor 255 200 0",
      "",
      "Show # poe2-market-pulse: good bases",
      '    BaseType == "Gold Ring"',
      "    ItemLevel >= 75",
      "    SetFontSize 40",
      "    SetBorderColor 200 200 200",
      "",
    ].join("\n"),
  );
  assert.equal(filterBlock([]), "");
});
