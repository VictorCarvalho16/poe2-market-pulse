// Only paths that fail or exit before any request, so these never reach the real API.

import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const CLI = fileURLToPath(new URL("../src/cli.ts", import.meta.url));
const run = (...args: string[]) => spawnSync(process.execPath, [CLI, ...args], { encoding: "utf8" });

test("--help lists every command", () => {
  const res = run("--help");
  assert.equal(res.status, 0);
  assert.match(res.stdout, /ingest/);
  assert.match(res.stdout, /inspect/);
});

test("an invalid value names the argument", () => {
  const res = run("ingest", "--max", "abc");
  assert.equal(res.status, 2);
  assert.match(res.stderr, /--max must be a positive whole number, got "abc"/);
});

test("unknown command and unknown option are usage errors", () => {
  assert.equal(run("nope").status, 2);
  assert.equal(run("ingest", "--nope").status, 2);
});

test("inspect refuses an hour that has not ended", () => {
  const res = run("inspect", "4102444800");
  assert.equal(res.status, 2);
  assert.match(res.stderr, /has not ended/);
});
