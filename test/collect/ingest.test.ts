import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";

import { fetchHour, rateLimitDelayMs, type FetchLike } from "../../src/collect/api.ts";
import { ingest } from "../../src/collect/ingest.ts";
import { FileStorage, rawHourKey, type Storage } from "../../src/collect/storage.ts";
import { toHourId } from "../../src/shared/time.ts";

const H = 3600;
const T0 = 1795773600; // 2026-11-27T10:00:00Z

function json(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), { status, headers });
}

/** Fake API that has published hours [first, lastPublished]. */
function fakeApi(lastPublished: number, overrides: Record<number, Response[]> = {}) {
  const calls: number[] = [];
  const fetch: FetchLike = async (url) => {
    const id = Number(url.split("/").pop());
    calls.push(id);
    const queued = overrides[id]?.shift();
    if (queued) return queued;
    if (id > lastPublished) return json({ next_change_id: id, markets: [] }, 404);
    return json({ next_change_id: id + H, markets: [{ league: "L", market_id: `m${id}` }] });
  };
  return { fetch, calls };
}

class MemStorage implements Storage {
  raw = new Map<number, string>();
  cursor: number | null = null;
  async putRawHour(id: number, body: string) {
    this.raw.set(id, body);
  }
  async getCursor() {
    return this.cursor;
  }
  async setCursor(id: number) {
    this.cursor = id;
  }
}

const noSleep = async () => {};
const farFuture = () => (T0 + 1000 * H) * 1000;

test("toHourId truncates to the hour", () => {
  assert.equal(toHourId(T0 + 1799), T0);
});

test("ingest follows next_change_id until caught up", async () => {
  const api = fakeApi(T0 + 2 * H);
  const storage = new MemStorage();
  const summary = await ingest({ storage, startId: T0, client: { fetch: api.fetch }, sleep: noSleep, now: farFuture });

  assert.deepEqual([...storage.raw.keys()], [T0, T0 + H, T0 + 2 * H]);
  assert.equal(storage.cursor, T0 + 3 * H);
  assert.equal(summary.caughtUp, true);
  assert.equal(summary.fetched, 3);
});

test("ingest resumes from the stored cursor, not startId", async () => {
  const api = fakeApi(T0 + 2 * H);
  const storage = new MemStorage();
  storage.cursor = T0 + 2 * H;
  await ingest({ storage, startId: T0, client: { fetch: api.fetch }, sleep: noSleep, now: farFuture });
  assert.deepEqual(api.calls, [T0 + 2 * H, T0 + 3 * H]);
});

test("ingest stops at maxHours without claiming it caught up", async () => {
  const api = fakeApi(T0 + 10 * H);
  const storage = new MemStorage();
  const summary = await ingest({ storage, startId: T0, maxHours: 2, client: { fetch: api.fetch }, sleep: noSleep, now: farFuture });
  assert.equal(summary.fetched, 2);
  assert.equal(summary.caughtUp, false);
  assert.equal(storage.cursor, T0 + 2 * H);
});

test("429 waits Retry-After and then succeeds", async () => {
  const waits: number[] = [];
  const api = fakeApi(T0, { [T0]: [json({}, 429, { "retry-after": "7" })] });
  const res = await fetchHour(T0, { fetch: api.fetch, sleep: async (ms) => void waits.push(ms) });
  assert.equal(res.kind, "ok");
  assert.deepEqual(waits, [7000]);
});

test("5xx retries with backoff, then gives up", async () => {
  const fail = () => json({}, 503);
  const api = fakeApi(T0, { [T0]: [fail(), fail(), fail()] });
  await assert.rejects(
    fetchHour(T0, { fetch: api.fetch, sleep: noSleep, maxRetries: 2 }),
    /HTTP 503/,
  );
  assert.equal(api.calls.length, 3);
});

test("other 4xx is not retried", async () => {
  const api = fakeApi(T0, { [T0]: [json({}, 403)] });
  await assert.rejects(fetchHour(T0, { fetch: api.fetch, sleep: noSleep }), /not retrying/);
  assert.equal(api.calls.length, 1);
});

test("failed fetch leaves the cursor where it was", async () => {
  const api = fakeApi(T0 + 5 * H, { [T0 + H]: [json({}, 403)] });
  const storage = new MemStorage();
  await assert.rejects(ingest({ storage, startId: T0, client: { fetch: api.fetch }, sleep: noSleep }));
  assert.equal(storage.cursor, T0 + H);
  assert.deepEqual([...storage.raw.keys()], [T0]);
});

test("rateLimitDelayMs waits a full period when one hit from the limit", () => {
  const headers = new Headers({
    "x-rate-limit-rules": "Ip",
    "x-rate-limit-ip": "45:60:120,240:300:1800",
    "x-rate-limit-ip-state": "44:60:0,10:300:0",
  });
  assert.equal(rateLimitDelayMs(headers), 60_000);
});

test("rateLimitDelayMs honours an active restriction", () => {
  const headers = new Headers({
    "x-rate-limit-rules": "ip",
    "x-rate-limit-ip": "45:60:120",
    "x-rate-limit-ip-state": "0:60:90",
  });
  assert.equal(rateLimitDelayMs(headers), 90_000);
});

test("rateLimitDelayMs is 0 with headroom or no headers", () => {
  assert.equal(rateLimitDelayMs(new Headers()), 0);
  const headers = new Headers({
    "x-rate-limit-rules": "ip",
    "x-rate-limit-ip": "45:60:120",
    "x-rate-limit-ip-state": "3:60:0",
  });
  assert.equal(rateLimitDelayMs(headers), 0);
});

test("FileStorage writes gzipped raw hours and persists the cursor", async () => {
  const dir = await mkdtemp(join(tmpdir(), "pmp-"));
  try {
    const storage = new FileStorage(dir);
    assert.equal(await storage.getCursor(), null);
    await storage.putRawHour(T0, '{"a":1}');
    await storage.setCursor(T0 + H);

    assert.equal(rawHourKey(T0), "raw/2026/11/27/1795773600.json.gz");
    const raw = gunzipSync(await readFile(join(dir, rawHourKey(T0)))).toString();
    assert.equal(raw, '{"a":1}');
    assert.equal(await new FileStorage(dir).getCursor(), T0 + H);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("unpublished hour (404 with same next_change_id) means caught up, not an error", async () => {
  const api = fakeApi(T0);
  const res = await fetchHour(T0 + H, { fetch: api.fetch, sleep: noSleep });
  assert.equal(res.kind, "not_ready");
});

test("ingest does not request an hour that has not ended", async () => {
  const api = fakeApi(T0 + 10 * H);
  const storage = new MemStorage();
  const now = () => (T0 + 2 * H + 1800) * 1000; // 12:30, so 12:00 has not ended
  const summary = await ingest({ storage, startId: T0, client: { fetch: api.fetch }, sleep: noSleep, now });
  assert.deepEqual(api.calls, [T0, T0 + H]);
  assert.equal(summary.caughtUp, true);
  assert.equal(storage.cursor, T0 + 2 * H);
});
