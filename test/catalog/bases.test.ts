// Use cases: docs/use-cases/11-plays.md

import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { loadBases, validateBases, type Base } from "../../src/catalog/bases.ts";
import { FileStorage } from "../../src/collect/storage.ts";
import { buildPrices } from "../../src/pricing/build.ts";
import { divineExalted } from "../pricing/fixtures.ts";

const good: Base = { base: "Absent Amulet", slot: "amulet", minItemLevel: 82, tier: "top", note: "", source: "https://example.org" };

test("UC-11.10 a valid list has no problems, and so has the repository list", () => {
  assert.deepEqual(validateBases([good, { ...good, base: "Gold Ring", slot: "ring", tier: "good" }]), []);
  assert.deepEqual(validateBases(loadBases()), []);
});

test("UC-11.10 each problem is reported in words", () => {
  const cases: [Partial<Base> | Record<string, unknown>, RegExp][] = [
    [{ base: " " }, /empty base/],
    [{ slot: "hat" }, /unknown slot "hat" for Absent Amulet/],
    [{ tier: "great" }, /unknown tier "great" for Absent Amulet/],
    [{ minItemLevel: 0 }, /item level of Absent Amulet must be a positive whole number/],
    [{ minItemLevel: 82.5 }, /item level of Absent Amulet must be a positive whole number/],
    [{ source: "" }, /no source for Absent Amulet/],
  ];
  for (const [change, expected] of cases) {
    const problems = validateBases([{ ...good, ...change } as Base]);
    assert.equal(problems.length, 1, JSON.stringify(change));
    assert.match(problems[0], expected);
  }
  assert.deepEqual(validateBases([good, good]), ["duplicate base Absent Amulet"]);
});

async function dataDir(t: TestContext): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), "pmp-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  await new FileStorage(dir).putRawHour(1795773600, JSON.stringify({ next_change_id: 1795777200, markets: [divineExalted] }));
  return dir;
}

test("UC-11.10 price publishes the bases", async (t) => {
  const dir = await dataDir(t);
  await buildPrices({ dataDir: dir, bases: [good] });
  assert.deepEqual(JSON.parse(await readFile(join(dir, "public/bases.json"), "utf8")), [good]);
});

test("UC-11.10 an invalid list stops price", async (t) => {
  const dir = await dataDir(t);
  await assert.rejects(buildPrices({ dataDir: dir, bases: [good, good] }), /invalid bases\.json:\nduplicate base Absent Amulet/);
});
