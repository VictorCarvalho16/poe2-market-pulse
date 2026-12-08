import { test } from "node:test";
import assert from "node:assert/strict";

import { fetchHour, rateLimitDelayMs, type FetchLike } from "../../src/collect/api.ts";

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

const noSleep = async () => {};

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

test("unpublished hour (404 with same next_change_id) means caught up, not an error", async () => {
  const api = fakeApi(T0);
  const res = await fetchHour(T0 + H, { fetch: api.fetch, sleep: noSleep });
  assert.equal(res.kind, "not_ready");
});
