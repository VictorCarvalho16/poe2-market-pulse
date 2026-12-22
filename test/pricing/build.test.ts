import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { access, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

import { FileStorage, rawHourKey } from "../../src/collect/storage.ts";
import { buildPrices } from "../../src/pricing/build.ts";
import type { LeaguePrices } from "../../src/pricing/types.ts";
import type { Market } from "../../src/shared/market.ts";
import { CHAOS, EXALTED, RATE, chaosExalted, divineExalted, market } from "./fixtures.ts";

const H = 3600;
const T0 = 1795773600; // 2026-11-27T10:00:00Z

async function dataWith(t: TestContext, hours: Record<number, Market[]>): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), "pmp-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const storage = new FileStorage(dir);
  for (const [id, markets] of Object.entries(hours)) {
    await storage.putRawHour(Number(id), JSON.stringify({ next_change_id: Number(id) + H, markets }));
  }
  return dir;
}

const readJson = async (dir: string, path: string) => JSON.parse(await readFile(join(dir, "public", path), "utf8"));

test("UC-03.10 series line up with one entry per hour, empty where unknown", async (t) => {
  // T0+1h was never downloaded; chaos did not trade at T0+2h.
  const dir = await dataWith(t, { [T0]: [divineExalted, chaosExalted], [T0 + 2 * H]: [divineExalted] });
  await buildPrices({ dataDir: dir });

  const prices: LeaguePrices = await readJson(dir, "forbidden-rites/prices.json");
  assert.deepEqual(prices.hours, [T0, T0 + H, T0 + 2 * H]);
  assert.deepEqual(prices.divineRate, [RATE, null, RATE]);
  const chaos = prices.currencies.find((c) => c.id === CHAOS);
  assert.deepEqual(chaos?.priceEx, [15759 / 473, null, null]);
  assert.deepEqual(chaos?.volumeEx, [15759, null, null]);
});

test("UC-03.10 the series cover the last N days of stored data", async (t) => {
  const dir = await dataWith(t, { [T0 - 24 * H]: [divineExalted], [T0]: [divineExalted] });
  const summary = await buildPrices({ dataDir: dir, days: 1 });
  const prices: LeaguePrices = await readJson(dir, "forbidden-rites/prices.json");
  assert.equal(prices.hours.at(-1), T0);
  assert.equal(prices.hours[0], T0);
  assert.deepEqual(summary, { leagues: 1, hours: 1 });
});

test("UC-03.11 rebuilding gives the same output and drops leftovers", async (t) => {
  const dir = await dataWith(t, { [T0]: [divineExalted, chaosExalted] });
  await buildPrices({ dataDir: dir, now: () => 0 });
  const first = await readFile(join(dir, "public/forbidden-rites/prices.json"), "utf8");

  const leftover = join(dir, "public/old-league/prices.json");
  await mkdir(dirname(leftover), { recursive: true });
  await writeFile(leftover, "{}");
  await buildPrices({ dataDir: dir, now: () => 0 });

  assert.equal(await readFile(join(dir, "public/forbidden-rites/prices.json"), "utf8"), first);
  await assert.rejects(access(leftover));
  assert.deepEqual(await readJson(dir, "leagues.json"), [
    { slug: "forbidden-rites", name: "Forbidden Rites", markets: 2, lastTradedHour: T0 },
  ]);
});

test("UC-03.12 no data says to run sync", async (t) => {
  const dir = await dataWith(t, {});
  await assert.rejects(buildPrices({ dataDir: dir }), /run `sync` first/);
});

test("UC-03.12 a damaged file is named", async (t) => {
  const dir = await dataWith(t, { [T0]: [divineExalted] });
  await writeFile(join(dir, rawHourKey(T0)), "not gzip");
  await assert.rejects(buildPrices({ dataDir: dir }), new RegExp(`${T0}\\.json\\.gz`));
});

test("UC-06.10 league files publish the Divine threshold and no range", async (t) => {
  const dir = await dataWith(t, { [T0]: [divineExalted, chaosExalted] });
  await buildPrices({ dataDir: dir });
  const prices = await readJson(dir, "forbidden-rites/prices.json");
  assert.equal(prices.lowConfidenceBelowDiv, 1);
  assert.equal("lowConfidenceBelowEx" in prices, false);
  for (const currency of prices.currencies) {
    assert.deepEqual(Object.keys(currency).sort(), ["category", "id", "name", "priceEx", "tradedEx", "volumeEx"]);
  }
});

test("UC-06.10 the league index gives each league's newest traded hour", async (t) => {
  const standard = market([CHAOS, 1, 1, 1], [EXALTED, 30, 30, 30], "Standard");
  const dir = await dataWith(t, { [T0]: [divineExalted, standard], [T0 + 2 * H]: [divineExalted] });
  await buildPrices({ dataDir: dir });
  assert.deepEqual(await readJson(dir, "leagues.json"), [
    { slug: "forbidden-rites", name: "Forbidden Rites", markets: 1, lastTradedHour: T0 + 2 * H },
    { slug: "standard", name: "Standard", markets: 0, lastTradedHour: T0 },
  ]);
});
