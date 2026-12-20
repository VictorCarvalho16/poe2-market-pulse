// Use cases: docs/use-cases/09-plays.md

import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { FileStorage } from "../../src/collect/storage.ts";
import { buildPrices } from "../../src/pricing/build.ts";
import type { PairsFile } from "../../src/pricing/types.ts";
import type { Market } from "../../src/shared/market.ts";
import { CHAOS, DIVINE, EXALTED, RATE, chaosDivine, chaosExalted, divineExalted, market } from "./fixtures.ts";

const H = 3600;
const T0 = 1795773600;
const RUNE = "Metadata/Items/Currency/RuneSpecial12";
const OMEN = "Metadata/Items/Currency/OmenOnAbyssRerollOptions";
const CORE = "Metadata/Items/SoulCores/SoulCoreSpecial3";

const runeExalted = market([RUNE, 10, 1, 1], [EXALTED, 100, 10, 10]);
/** Neither side trades against Exalted or Divine, so neither has a price. */
const coreOmen = market([CORE, 4, 1, 1], [OMEN, 1, 4, 4]);

async function pairsOf(t: TestContext, hours: Record<number, Market[]>): Promise<PairsFile> {
  const dir = await mkdtemp(join(tmpdir(), "pmp-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const storage = new FileStorage(dir);
  for (const [id, markets] of Object.entries(hours)) {
    await storage.putRawHour(Number(id), JSON.stringify({ next_change_id: Number(id) + H, markets }));
  }
  await buildPrices({ dataDir: dir, now: () => 0 });
  return JSON.parse(await readFile(join(dir, "public/forbidden-rites/pairs.json"), "utf8"));
}

test("UC-09.2 pairs.json holds the last 6 stored hours", async (t) => {
  const hours = Object.fromEntries(Array.from({ length: 8 }, (_, i) => [T0 + i * H, [divineExalted]]));
  const file = await pairsOf(t, hours);
  assert.deepEqual(file.hours, Array.from({ length: 6 }, (_, i) => T0 + (i + 2) * H));
  assert.equal(file.updatedAt, new Date(0).toISOString());
});

test("UC-09.2 each pair has its hourly rate, price range and value in Exalted, null where it didn't trade", async (t) => {
  const file = await pairsOf(t, {
    [T0]: [divineExalted, chaosExalted, chaosDivine, runeExalted, coreOmen],
    [T0 + H]: [divineExalted],
  });
  const pair = (a: string, b: string) => file.pairs.find((p) => p.a === a && p.b === b);
  const none = [null, null];

  // lowest_ratio {Divine: 1, Exalted: 485}, highest_ratio {Divine: 1, Exalted: 390}
  assert.deepEqual(pair(DIVINE, EXALTED), {
    a: DIVINE, b: EXALTED, rate: [RATE, RATE], low: [390, 390], high: [485, 485], stockA: none, stockB: none, volumeEx: [105031, 105031],
  });
  assert.deepEqual(pair(CHAOS, EXALTED), {
    a: CHAOS, b: EXALTED, rate: [15759 / 473, null], low: [26, null], high: [40, null], stockA: none, stockB: none, volumeEx: [15759, null],
  });
  // lowest_ratio {Chaos: 11, Divine: 1}, highest_ratio {Chaos: 14, Divine: 1}: Divine per Chaos
  assert.deepEqual(pair(CHAOS, DIVINE), {
    a: CHAOS, b: DIVINE, rate: [8060 / 104360, null], low: [1 / 14, null], high: [1 / 11, null], stockA: none, stockB: none, volumeEx: [8060 * RATE, null],
  });
  assert.deepEqual(pair(RUNE, EXALTED)?.rate, [10, null]);
  assert.equal(pair(CORE, OMEN), undefined, "a pair that cannot be valued in Exalted is left out");
  assert.equal(file.pairs.length, 4);
});

test("UC-09.2 each side's lowest stock is kept, 0 included", async (t) => {
  const offered: Market = { ...runeExalted, lowest_stock: { [RUNE]: 5, [EXALTED]: 0 }, highest_stock: { [RUNE]: 9, [EXALTED]: 30 } };
  const file = await pairsOf(t, { [T0]: [divineExalted, offered] });
  const rune = file.pairs.find((p) => p.a === RUNE)!;
  assert.deepEqual([rune.stockA, rune.stockB], [[5], [0]]);
});

test("UC-09.2 every id in a pair has a name", async (t) => {
  const file = await pairsOf(t, { [T0]: [divineExalted, chaosExalted, runeExalted] });
  assert.deepEqual(file.names[CHAOS], { name: "Chaos Orb", reviewed: true });
  assert.deepEqual(file.names[RUNE], { name: "Rune Special 12", reviewed: false });
  for (const { a, b } of file.pairs) assert.ok(file.names[a] && file.names[b]);
});
