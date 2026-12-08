import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";

import { FileStorage, rawHourKey } from "../../src/collect/storage.ts";

const T0 = 1795773600; // 2026-11-27T10:00:00Z

test("FileStorage writes gzipped raw hours under a folder per day", async () => {
  const dir = await mkdtemp(join(tmpdir(), "pmp-"));
  try {
    await new FileStorage(dir).putRawHour(T0, '{"a":1}');
    assert.equal(rawHourKey(T0), "raw/2026/11/27/1795773600.json.gz");
    const raw = gunzipSync(await readFile(join(dir, rawHourKey(T0)))).toString();
    assert.equal(raw, '{"a":1}');
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
