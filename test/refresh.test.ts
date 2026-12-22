import { test } from "node:test";
import assert from "node:assert/strict";
import { refresh } from "../src/refresh.ts";

test("UC-09.10 price runs after a sync that succeeded", async () => {
  const calls: string[] = [];
  const code = await refresh({
    sync: async () => (calls.push("sync"), []),
    price: async () => void calls.push("price"),
  });
  assert.equal(code, 0);
  assert.deepEqual(calls, ["sync", "price"]);
});

const T0 = 1795773600; // 2026-11-27T10:00:00Z

test("UC-09.10 price still runs when hours failed, then they are named and the exit code is 1", async () => {
  const calls: string[] = [];
  const code = await refresh({
    sync: async () => (calls.push("sync"), [T0, T0 + 3600]),
    price: async () => void calls.push("price"),
    log: (m) => calls.push(m),
  });
  assert.equal(code, 1);
  assert.deepEqual(calls.slice(0, 2), ["sync", "price"]);
  assert.equal(calls.length, 3);
  assert.match(calls[2], /2 hours are missing.*2026-11-27 10:00 UTC, 2026-11-27 11:00 UTC\. Run refresh again/);
});

test("UC-09.10 a long list of failed hours is shortened", async () => {
  const logs: string[] = [];
  await refresh({
    sync: async () => Array.from({ length: 192 }, (_, i) => T0 + i * 3600),
    price: async () => {},
    log: (m) => logs.push(m),
  });
  assert.match(logs.join("\n"), /192 hours are missing.*2026-11-27 14:00 UTC and 187 more\./);
});

test("UC-09.10 a clean refresh says nothing about missing hours", async () => {
  const logs: string[] = [];
  await refresh({ sync: async () => [], price: async () => {}, log: (m) => logs.push(m) });
  assert.deepEqual(logs, []);
});

test("UC-09.10 an error thrown by sync also skips price", async () => {
  let priced = false;
  await assert.rejects(
    refresh({ sync: async () => { throw new Error("boom"); }, price: async () => void (priced = true) }),
    /boom/,
  );
  assert.equal(priced, false);
});
