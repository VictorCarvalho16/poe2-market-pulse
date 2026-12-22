// Use cases: docs/use-cases/12-drops.md

import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { FileStorage } from "../../src/collect/storage.ts";
import { buildPrices } from "../../src/pricing/build.ts";
import type { ItemsFile } from "../../src/pricing/types.ts";
import type { Market } from "../../src/shared/market.ts";
import { CHAOS, DIVINE, EXALTED, RATE, chaosExalted, divineExalted, market } from "./fixtures.ts";

const H = 3600;
const T0 = 1795773600;
const RUNE = "Metadata/Items/Currency/RuneSpecial12";
const OMEN = "Metadata/Items/Currency/OmenOnAbyssRerollOptions";

const runeExalted = market([RUNE, 10, 1, 1], [EXALTED, 100, 10, 10]);
const omenExalted = market([OMEN, 2, 1, 1], [EXALTED, 1200, 600, 600]);

async function itemsOf(t: TestContext, hours: Record<number, Market[]>, names: Record<string, string> = {}): Promise<ItemsFile> {
  const dir = await mkdtemp(join(tmpdir(), "pmp-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const storage = new FileStorage(dir);
  for (const [id, markets] of Object.entries(hours)) {
    await storage.putRawHour(Number(id), JSON.stringify({ next_change_id: Number(id) + H, markets }));
  }
  await buildPrices({ dataDir: dir, now: () => 0, names });
  return JSON.parse(await readFile(join(dir, "public/forbidden-rites/items.json"), "utf8"));
}

test("UC-12.1 items.json covers the last 6 stored hours", async (t) => {
  const hours = Object.fromEntries(Array.from({ length: 8 }, (_, i) => [T0 + i * H, [divineExalted]]));
  const items = await itemsOf(t, hours);
  assert.deepEqual(items.hours, Array.from({ length: 6 }, (_, i) => T0 + (i + 2) * H));
  assert.deepEqual(items.divineRate, items.hours.map(() => RATE));
  assert.equal(items.lowConfidenceBelowDiv, 1);
});

test("UC-12.1 every priced item is published, named and marked reviewed or not", async (t) => {
  const items = await itemsOf(t, { [T0]: [divineExalted, chaosExalted, runeExalted, omenExalted] }, { [RUNE]: "Test Rune" });
  const byId = (id: string) => items.currencies.find((c) => c.id === id);

  assert.deepEqual(byId(CHAOS), { id: CHAOS, name: "Chaos Orb", category: "Core", reviewed: true, priceEx: [15759 / 473], volumeEx: [15759], tradedEx: [15759] });
  assert.deepEqual(byId(RUNE), { id: RUNE, name: "Test Rune", category: "Other", reviewed: true, priceEx: [10], volumeEx: [100], tradedEx: [100] });
  assert.deepEqual(byId(OMEN), {
    id: OMEN,
    name: "Omen On Abyss Reroll Options",
    category: "Unreviewed",
    reviewed: false,
    priceEx: [600],
    volumeEx: [1200], tradedEx: [1200],
  });
  assert.ok(byId(DIVINE) && byId(EXALTED));
});
