import { test } from "node:test";
import assert from "node:assert/strict";
import { refresh } from "../src/refresh.ts";

test("UC-09.10 price runs after a sync that succeeded", async () => {
  const calls: string[] = [];
  const code = await refresh({
    sync: async () => (calls.push("sync"), 0),
    price: async () => void calls.push("price"),
  });
  assert.equal(code, 0);
  assert.deepEqual(calls, ["sync", "price"]);
});

test("UC-09.10 price does not run when sync fails, and the exit code is kept", async () => {
  const calls: string[] = [];
  const logs: string[] = [];
  const code = await refresh({
    sync: async () => (calls.push("sync"), 1),
    price: async () => void calls.push("price"),
    log: (m) => logs.push(m),
  });
  assert.equal(code, 1);
  assert.deepEqual(calls, ["sync"]);
  assert.match(logs.join("\n"), /price skipped/);
});

test("UC-09.10 an error thrown by sync also skips price", async () => {
  let priced = false;
  await assert.rejects(
    refresh({ sync: async () => { throw new Error("boom"); }, price: async () => void (priced = true) }),
    /boom/,
  );
  assert.equal(priced, false);
});
