// Use cases: docs/use-cases/04-catalog.md

import { test } from "node:test";
import assert from "node:assert/strict";

import { loadCatalog, validateCatalog } from "../../src/catalog/catalog.ts";
import { DIVINE, EXALTED } from "../../src/pricing/hour.ts";

const entry = (id: string, name: string, category = "Core") => ({ id, name, category });

test("UC-04.1 the repository catalog is valid and has about 40 items", () => {
  const catalog = loadCatalog();
  assert.deepEqual(validateCatalog(catalog), []);
  assert.ok(catalog.length >= 35 && catalog.length <= 45, `${catalog.length} items`);
  assert.equal(catalog.find((e) => e.id === EXALTED)?.name, "Exalted Orb");
  assert.equal(catalog.find((e) => e.id === DIVINE)?.name, "Divine Orb");
});

test("UC-04.1 duplicates, empty fields and unknown categories are reported", () => {
  const base = [entry(EXALTED, "Exalted Orb"), entry(DIVINE, "Divine Orb")];
  const problems = (...extra: ReturnType<typeof entry>[]) => validateCatalog([...base, ...extra]).join("\n");
  assert.match(problems(entry(DIVINE, "Other")), /duplicate id/);
  assert.match(problems(entry("x", "Divine Orb")), /duplicate name/);
  assert.match(problems(entry("x", "  ")), /empty name/);
  assert.match(problems(entry("", "X")), /empty id/);
  assert.match(problems(entry("x", "X", "Nope")), /unknown category/);
  assert.match(validateCatalog([base[0]]).join("\n"), /Divine/);
});
