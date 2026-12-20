// Use cases: docs/use-cases/09-plays.md

import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { access, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import type { FetchLike } from "../src/collect/api.ts";
import { refresh } from "../src/refresh.ts";
import { chaosExalted, divineExalted } from "./pricing/fixtures.ts";

const H = 3600;
const T0 = 1795773600;
const now = () => (T0 + 24 * H + 1800) * 1000; // a 1-day window is T0 .. T0+23h

async function tempDir(t: TestContext): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), "pmp-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  return dir;
}

function fakeApi(failing: number[] = []): FetchLike {
  return async (url) => {
    const id = Number(url.split("/").pop());
    if (failing.includes(id)) return new Response("down", { status: 500 });
    return new Response(JSON.stringify({ next_change_id: id + H, markets: [divineExalted, chaosExalted] }));
  };
}

const options = (dataDir: string, fetch: FetchLike) => ({
  dataDir,
  days: 1,
  now,
  minDelayMs: 0,
  sleep: async () => {},
  client: { fetch, maxRetries: 0 },
});

test("UC-09.1 refresh syncs, then builds prices and pairs", async (t) => {
  const dir = await tempDir(t);
  const summary = await refresh(options(dir, fakeApi()));
  assert.equal(summary.sync.downloaded, 24);
  assert.deepEqual(summary.price, { leagues: 1, hours: 24 });
  await access(join(dir, "public/forbidden-rites/prices.json"));
  await access(join(dir, "public/forbidden-rites/pairs.json"));
});

test("UC-09.1 failed hours don't stop the prices, and are named", async (t) => {
  const dir = await tempDir(t);
  const summary = await refresh(options(dir, fakeApi([T0 + 5 * H])));
  assert.deepEqual(summary.sync.failed, [T0 + 5 * H]);
  assert.equal(summary.price.leagues, 1);
  await access(join(dir, "public/forbidden-rites/pairs.json"));
});
