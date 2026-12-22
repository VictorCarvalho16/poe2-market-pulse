// Use cases: docs/use-cases/11-plays.md and 12-drops.md

import { test } from "node:test";
import assert from "node:assert/strict";

import { loadCatalog, loadFarming } from "../../src/catalog/catalog.ts";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { FileStorage } from "../../src/collect/storage.ts";
import { deriveName, loadNames, nameFor, validateNames } from "../../src/catalog/names.ts";
import { buildPrices } from "../../src/pricing/build.ts";
import { divineExalted } from "../pricing/fixtures.ts";

test("UC-11.9 a name is derived from the id, split on case and digits", () => {
  assert.equal(deriveName("Metadata/Items/Currency/RuneSpecial12"), "Rune Special 12");
  assert.equal(deriveName("Metadata/Items/Currency/OmenOnAbyssRerollOptions"), "Omen On Abyss Reroll Options");
  assert.equal(deriveName("Metadata/Items/Currency/SkillGemUncut9"), "Skill Gem Uncut 9");
  assert.equal(deriveName("Metadata/Items/SoulCores/RuneWarpingCreateJewelSocket"), "Rune Warping Create Jewel Socket");
});

test("UC-11.9 catalog ids keep their reviewed name, others are marked not reviewed", () => {
  const catalog = loadCatalog();
  assert.deepEqual(nameFor("Metadata/Items/Currency/CurrencyRerollRare", catalog), { name: "Chaos Orb", reviewed: true });
  assert.deepEqual(nameFor("Metadata/Items/Currency/RuneSpecial12", catalog), { name: "Rune Special 12", reviewed: false });
});

test("UC-12.6 a name from names.json makes the item reviewed", () => {
  const catalog = loadCatalog();
  const id = "Metadata/Items/Currency/RuneSpecial12";
  assert.deepEqual(nameFor(id, catalog, { [id]: "Test Rune" }), { name: "Test Rune", reviewed: true });
  assert.deepEqual(nameFor("Metadata/Items/Currency/CurrencyRerollRare", catalog, { "Metadata/Items/Currency/CurrencyRerollRare": "Other" }), {
    name: "Chaos Orb",
    reviewed: true,
  });
  assert.deepEqual(validateNames(loadNames(), catalog), [], "the repository file is valid");
});

test("UC-12.6 each problem in names.json is reported in words", () => {
  const catalog = loadCatalog();
  const cases: [Record<string, string>, RegExp][] = [
    [{ "Metadata/a": " " }, /empty name for Metadata\/a/],
    [{ Foo: "A" }, /id "Foo" is not under Metadata\//],
    [{ "Metadata/a": "A", "Metadata/b": "A" }, /name "A" is used twice/],
    [{ "Metadata/a": "Chaos Orb" }, /"Chaos Orb" is already the name of a catalog item/],
  ];
  for (const [names, expected] of cases) {
    const problems = validateNames(names, catalog);
    assert.equal(problems.length, 1, JSON.stringify(names));
    assert.match(problems[0], expected);
  }
});

test("UC-12.6 an invalid names.json stops price", async (t) => {
  const dir = await mkdtemp(join(tmpdir(), "pmp-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  await new FileStorage(dir).putRawHour(1795773600, JSON.stringify({ next_change_id: 1795777200, markets: [divineExalted] }));
  await assert.rejects(buildPrices({ dataDir: dir, names: { Foo: "A" } }), /invalid names\.json:\nid "Foo" is not under Metadata\//);
});

test("UC-12.6 the repository names are the in-game ones and agree with the farming list", () => {
  const names = loadNames();
  assert.equal(names["Metadata/Items/Currency/OmenOnDeathPreventExpLoss"], "Omen of Amelioration");
  for (const { id, name } of loadFarming()) assert.equal(names[id], name, id);
});
