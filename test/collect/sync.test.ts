// Use cases: docs/use-cases/02-collection.md

import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

import type { FetchLike } from "../../src/collect/api.ts";
import { FileStorage, rawHourKey, type Storage } from "../../src/collect/storage.ts";
import { exitCodeFor, sync, type SyncOptions } from "../../src/collect/sync.ts";

const H = 3600;
const T0 = 1795773600; // 2026-11-27T10:00:00Z

/** 24 hours after T0, half way into an hour: a 1-day window is T0 .. T0+23h. */
const now = () => (T0 + 24 * H + 1800) * 1000;
const DAY = Array.from({ length: 24 }, (_, i) => T0 + i * H);
const noSleep = async () => {};

function json(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), { status, headers });
}

type Reply = () => Response;

/** Fake API. Publishes every hour up to lastPublished; `replies` overrides specific hours every time. */
function fakeApi({ lastPublished = Infinity, replies = {} as Record<number, Reply> } = {}) {
  const calls: number[] = [];
  const fetch: FetchLike = async (url) => {
    const id = Number(url.split("/").pop());
    calls.push(id);
    if (replies[id]) return replies[id]();
    if (id > lastPublished) return json({ next_change_id: id, markets: [] }, 404);
    return json({ next_change_id: id + H, markets: [] });
  };
  return { fetch, calls };
}

class MemStorage implements Storage {
  raw: Set<number>;
  constructor(stored: number[] = []) {
    this.raw = new Set(stored);
  }
  async hasRawHour(id: number) {
    return this.raw.has(id);
  }
  async putRawHour(id: number) {
    this.raw.add(id);
  }
  ids() {
    return [...this.raw].sort((a, b) => a - b);
  }
}

function run(api: { fetch: FetchLike }, storage: Storage, extra: Partial<SyncOptions> = {}) {
  return sync({
    storage,
    days: 1,
    now,
    sleep: noSleep,
    client: { fetch: api.fetch, sleep: noSleep, maxRetries: 1 },
    ...extra,
  });
}

test("UC-02.1 a first run stores every hour in the window, oldest first", async () => {
  const api = fakeApi();
  const storage = new MemStorage();
  const summary = await run(api, storage);
  assert.deepEqual(api.calls, DAY);
  assert.deepEqual(storage.ids(), DAY);
  assert.deepEqual(summary, { downloaded: 24, alreadyPresent: 0, failed: [], notPublished: 0 });
});

test("UC-02.1 the default window is 14 days", async () => {
  const api = fakeApi();
  const summary = await run(api, new MemStorage(), { days: undefined });
  assert.equal(summary.downloaded, 336);
});

test("UC-02.2 running again makes no request", async () => {
  const api = fakeApi();
  const summary = await run(api, new MemStorage(DAY));
  assert.deepEqual(api.calls, []);
  assert.equal(summary.alreadyPresent, 24);
});

test("UC-02.3 only the missing hours are requested", async () => {
  const missing = [DAY[0], DAY[11], DAY[23]];
  const api = fakeApi();
  const storage = new MemStorage(DAY.filter((id) => !missing.includes(id)));
  const summary = await run(api, storage);
  assert.deepEqual(api.calls, missing);
  assert.deepEqual(storage.ids(), DAY);
  assert.equal(summary.downloaded, 3);
});

test("UC-02.4 the running hour is never requested", async () => {
  const api = fakeApi();
  await run(api, new MemStorage());
  assert.equal(Math.max(...api.calls), T0 + 23 * H);
});

test("UC-02.5 stops without error at the first hour not published yet", async () => {
  const api = fakeApi({ lastPublished: DAY[21] });
  const storage = new MemStorage();
  const summary = await run(api, storage);
  assert.equal(api.calls.at(-1), DAY[22]);
  assert.deepEqual(summary, { downloaded: 22, alreadyPresent: 0, failed: [], notPublished: 2 });
});

test("UC-02.6 a server failure is reported, the rest is downloaded and the next run retries", async () => {
  const storage = new MemStorage();
  const broken = fakeApi({ replies: { [DAY[5]]: () => json({}, 503) } });
  const summary = await run(broken, storage);
  assert.deepEqual(summary.failed, [DAY[5]]);
  assert.equal(summary.downloaded, 23);

  const healthy = fakeApi();
  await run(healthy, storage);
  assert.deepEqual(healthy.calls, [DAY[5]]);
});

test("UC-02.6 a network failure is treated like a server failure", async () => {
  const offline = () => {
    throw new TypeError("fetch failed");
  };
  const summary = await run(fakeApi({ replies: { [DAY[5]]: offline } }), new MemStorage());
  assert.deepEqual(summary.failed, [DAY[5]]);
  assert.equal(summary.downloaded, 23);
});

test("UC-02.7 a client error stops at once and keeps what was stored", async () => {
  const storage = new MemStorage();
  const api = fakeApi({ replies: { [DAY[2]]: () => json({}, 403) } });
  await assert.rejects(run(api, storage), /403/);
  assert.deepEqual(api.calls, DAY.slice(0, 3));
  assert.deepEqual(storage.ids(), DAY.slice(0, 2));

  const healthy = fakeApi();
  await run(healthy, storage);
  assert.deepEqual(healthy.calls, DAY.slice(2));
});

test("UC-02.7 429 after all retries also stops", async () => {
  const api = fakeApi({ replies: { [DAY[2]]: () => json({}, 429, { "retry-after": "1" }) } });
  await assert.rejects(run(api, new MemStorage()), /429/);
  assert.equal(Math.max(...api.calls), DAY[2]);
});

test("UC-02.8 pauses between requests only, not for stored hours", async () => {
  const waits: number[] = [];
  const storage = new MemStorage(DAY.slice(2));
  await run(fakeApi(), storage, { sleep: async (ms) => void waits.push(ms) });
  assert.deepEqual(waits, [1000]);
});

test("UC-02.8 waits longer when the rate limit headers ask for it", async () => {
  const waits: number[] = [];
  const nearLimit = () =>
    json({ next_change_id: DAY[1], markets: [] }, 200, {
      "x-rate-limit-rules": "ip",
      "x-rate-limit-ip": "45:60:120",
      "x-rate-limit-ip-state": "44:60:0",
    });
  const storage = new MemStorage(DAY.slice(2));
  await run(fakeApi({ replies: { [DAY[0]]: nearLimit } }), storage, { sleep: async (ms) => void waits.push(ms) });
  assert.deepEqual(waits, [60_000]);
});

test("UC-02.9 reports position, total and hour", async () => {
  const lines: string[] = [];
  await run(fakeApi(), new MemStorage(), { log: (msg) => lines.push(msg) });
  assert.ok(lines.includes("1/24 hours, 2026-11-27 10:00 UTC"), lines[0]);
  assert.ok(lines.includes("24/24 hours, 2026-11-28 09:00 UTC"), lines.at(-1));
});

test("UC-02.10 a half-written file counts as missing", async () => {
  const dir = await mkdtemp(join(tmpdir(), "pmp-"));
  try {
    const storage = new FileStorage(dir);
    const leftover = join(dir, `${rawHourKey(T0)}.tmp`);
    await mkdir(dirname(leftover), { recursive: true });
    await writeFile(leftover, "partial");
    assert.equal(await storage.hasRawHour(T0), false);

    await storage.putRawHour(T0, "{}");
    assert.equal(await storage.hasRawHour(T0), true);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("UC-02.11 the exit code is 1 only when an hour failed", () => {
  const ok = { downloaded: 1, alreadyPresent: 0, failed: [], notPublished: 2 };
  assert.equal(exitCodeFor(ok), 0);
  assert.equal(exitCodeFor({ ...ok, failed: [T0] }), 1);
});

test("UC-02.12 a storage error stops the run", async () => {
  const storage = new MemStorage();
  storage.putRawHour = async () => {
    throw new Error("ENOSPC: no space left on device");
  };
  const api = fakeApi();
  await assert.rejects(run(api, storage), /ENOSPC/);
  assert.equal(api.calls.length, 1);
});
