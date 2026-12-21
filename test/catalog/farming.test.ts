// Use cases: docs/use-cases/09-what-to-farm.md

import { test } from "node:test";
import assert from "node:assert/strict";

import { loadCatalog, loadFarming, MECHANICS, validateFarming } from "../../src/catalog/catalog.ts";

const currencyIds = new Set(loadCatalog().map((e) => e.id));

let n = 0;
const entry = (category: string, id = `Metadata/Items/Test/${++n}`, name = `Item ${n}`) => ({ id, name, category });
/** A valid list: three items of every mechanic. */
const valid = () => MECHANICS.flatMap((m) => [entry(m), entry(m), entry(m)]);
const problems = (list: ReturnType<typeof entry>[]) => validateFarming(list, currencyIds).join("\n");

test("UC-09.1 the repository farming list is valid", () => {
  const farming = loadFarming();
  assert.deepEqual(validateFarming(farming, currencyIds), []);
  assert.ok(farming.length <= 75, `${farming.length} items`);
  for (const mechanic of MECHANICS) {
    assert.ok(farming.filter((e) => e.category === mechanic).length >= 3, `${mechanic} has fewer than 3 items`);
  }
});

test("UC-09.1 a fine list has no problems", () => {
  assert.deepEqual(validateFarming(valid(), currencyIds), []);
});

test("UC-09.1 a duplicate id or name is reported", () => {
  const list = valid(); // built once: every call makes new ids
  assert.match(problems([...list, entry("Ritual", list[0].id)]), /duplicate id/);
  assert.match(problems([...list, entry("Ritual", "Metadata/Items/Test/new", list[0].name)]), /duplicate name/);
});

test("UC-09.1 an empty field is reported", () => {
  assert.match(problems([...valid(), entry("Ritual", "", "No id")]), /empty id/);
  assert.match(problems([...valid(), entry("Ritual", "Metadata/Items/Test/e", "  ")]), /empty name/);
  assert.match(problems([...valid(), entry("", "Metadata/Items/Test/c", "No mechanic")]), /unknown mechanic/);
});

test("UC-09.1 only the six mechanics are allowed", () => {
  assert.match(problems([...valid(), entry("Core")]), /unknown mechanic "Core"/);
  assert.match(problems([...valid(), entry("Harvest")]), /unknown mechanic "Harvest"/);
});

test("UC-09.1 a mechanic with fewer than 3 items is reported", () => {
  const withoutOne = valid().filter((e, i) => !(e.category === "Abyss" && i % 3 === 0));
  assert.match(problems(withoutOne), /Abyss has 2 items/);
  assert.match(problems(valid().filter((e) => e.category !== "Essence")), /Essence has 0 items/);
});

test("UC-09.1 more than 75 items are reported", () => {
  const many = [...valid(), ...Array.from({ length: 58 }, () => entry("Ritual"))];
  assert.equal(many.length, 76);
  assert.match(problems(many), /76 items/);
  assert.equal(problems(many.slice(0, 75)), "");
});

test("UC-09.1 an item that is also a currency is reported", () => {
  const [id] = currencyIds;
  assert.match(problems([...valid(), entry("Ritual", id, "Some currency")]), /also in currencies\.json/);
});
