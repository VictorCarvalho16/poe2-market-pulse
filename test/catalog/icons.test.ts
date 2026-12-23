// Use cases: docs/use-cases/15-icons-and-motion.md

import { test } from "node:test";
import assert from "node:assert/strict";
import { loadCatalog, loadFarming } from "../../src/catalog/catalog.ts";
import { ICON_SOURCE, iconFile, iconIds } from "../../src/catalog/icons.ts";
import { loadNames } from "../../src/catalog/names.ts";

test("UC-15.1 every item of the three lists needs an icon, each once", () => {
  const ids = iconIds();
  const expected = new Set([...loadCatalog().map((c) => c.id), ...loadFarming().map((f) => f.id), ...Object.keys(loadNames())]);
  assert.equal(ids.length, expected.size);
  assert.deepEqual(new Set(ids), expected);
});

test("UC-15.2 an art path gives the address of its picture and a flat file name", () => {
  const icon = iconFile("Art/2DItems/Currency/CurrencyModValues.dds");
  assert.equal(icon?.url, `${ICON_SOURCE}/Art/2DItems/Currency/CurrencyModValues.webp`);
  assert.match(icon.file, /^[\w.-]+\.webp$/);
});

test("UC-15.2 different art paths never share a file name", () => {
  const paths = ["Art/2DItems/Currency/Abyss/Rib.dds", "Art/2DItems/Currency/Breach/Rib.dds", "Art/2DItems/Currency/Abyss-Rib.dds", "Art/2DItems/Currency/Abyss_Rib.dds"];
  const files = paths.map((p) => iconFile(p)?.file);
  assert.ok(files.every((f) => f !== undefined));
  assert.equal(new Set(files).size, paths.length);
});

test("UC-15.2 any other path is refused", () => {
  assert.ok(iconFile("Art/2DItems/Currency/A.dds"), "a good path is accepted");
  for (const path of [
    "",
    "Art/2DItems/../../secret.dds",
    "Art/2DItems/Currency/..dds",
    "/Art/2DItems/Currency/A.dds",
    "Art/Textures/A.dds",
    "Art/2DItems/Currency/A.png",
    "Art/2DItems/Currency/A.dds?x=1",
    "Art/2DItems/Currency\\A.dds",
    "https://example.com/Art/2DItems/A.dds",
  ]) {
    assert.equal(iconFile(path), null, path);
  }
});
