import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import type { CatalogEntry } from "../../src/catalog/catalog.ts";
import { FileStorage } from "../../src/collect/storage.ts";
import { buildPrices } from "../../src/pricing/build.ts";
import { findMissing } from "../../src/pricing/missing.ts";
import type { LeaguePrices } from "../../src/pricing/types.ts";
import type { Market } from "../../src/shared/market.ts";
import { CHAOS, DIVINE, EXALTED, chaosExalted, divineExalted, market } from "./fixtures.ts";

const T0 = 1795773600;
const MIRROR = "Metadata/Items/Currency/CurrencyDuplicate";
const VAAL = "Metadata/Items/Currency/CurrencyCorrupt";
const OMEN = "Metadata/Items/Currency/OmenOnChaosPrefix";

const catalog: CatalogEntry[] = [
  { id: DIVINE, name: "Divine Orb", category: "Core" },
  { id: EXALTED, name: "Exalted Orb", category: "Core" },
  { id: CHAOS, name: "Chaos Orb", category: "Core" },
];

const against = (id: string, exalted: number, league = "Forbidden Rites") =>
  market([id, 1, 1, 1], [EXALTED, exalted, 1, 1], league);

async function dataWith(t: TestContext, markets: Market[]): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), "pmp-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  await new FileStorage(dir).putRawHour(T0, JSON.stringify({ next_change_id: T0 + 3600, markets }));
  return dir;
}

test("UC-04.2 only catalog items are published, named and in catalog order", async (t) => {
  const dir = await dataWith(t, [chaosExalted, divineExalted, against(MIRROR, 500)]);
  await buildPrices({ dataDir: dir, catalog });
  const prices: LeaguePrices = JSON.parse(await readFile(join(dir, "public/forbidden-rites/prices.json"), "utf8"));
  assert.deepEqual(
    prices.currencies.map((c) => [c.id, c.name, c.category]),
    catalog.map((e) => [e.id, e.name, e.category]),
  );
});

test("UC-04.3 unlisted currencies are ranked by traded value, public leagues only", async (t) => {
  const dir = await dataWith(t, [
    chaosExalted,
    divineExalted,
    against(VAAL, 100),
    against(MIRROR, 900),
    against(OMEN, 5000),
    against(VAAL, 50, "Standard"),
    against(VAAL, 10000, "Race (PL1)"),
  ]);
  assert.deepEqual(await findMissing({ dataDir: dir, catalog }), [
    { id: MIRROR, volumeEx: 900 },
    { id: VAAL, volumeEx: 150 },
  ]);
  assert.equal((await findMissing({ dataDir: dir, catalog, limit: 1 })).length, 1);
});
