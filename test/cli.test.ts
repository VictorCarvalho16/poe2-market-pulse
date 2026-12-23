// Only paths that fail or exit before any request, so these never reach the real API.

import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const CLI = fileURLToPath(new URL("../src/cli.ts", import.meta.url));
const run = (...args: string[]) => spawnSync(process.execPath, [CLI, ...args], { encoding: "utf8" });

test("UC-02.11 --help lists every command", () => {
  const res = run("--help");
  assert.equal(res.status, 0);
  assert.match(res.stdout, /sync \[--data dir\] \[--days N\]/);
  assert.match(res.stdout, /inspect/);
  assert.match(res.stdout, /catalog missing/);
  assert.match(res.stdout, /price \[--data dir\]/);
  assert.match(res.stdout, /refresh \[--data dir\] \[--days N\]/);
});

test("UC-09.10 refresh validates --days before any request", () => {
  const res = run("refresh", "--days", "abc");
  assert.equal(res.status, 2);
  assert.match(res.stderr, /--days must be a positive whole number, got "abc"/);
});

test("UC-02.11 an invalid value names the argument", () => {
  const res = run("sync", "--days", "abc");
  assert.equal(res.status, 2);
  assert.match(res.stderr, /--days must be a positive whole number, got "abc"/);
});

test("unknown command and unknown option are usage errors", () => {
  assert.equal(run("nope").status, 2);
  assert.equal(run("inspect", "--nope").status, 2);
});

test("UC-02.11 ingest is no longer a command", () => {
  const res = run("ingest", "--max", "abc");
  assert.equal(res.status, 2);
  assert.match(res.stderr, /unknown command "ingest"/);
});

test("inspect refuses an hour that has not ended", () => {
  const res = run("inspect", "4102444800");
  assert.equal(res.status, 2);
  assert.match(res.stderr, /has not ended/);
});

test("UC-03.12 price without data explains what to do, with no stack trace", () => {
  const res = run("price", "--data", "/nonexistent-pmp");
  assert.equal(res.status, 1);
  assert.match(res.stderr, /run `sync` first/);
  assert.doesNotMatch(res.stderr, /\n\s+at /);
});

test("UC-04.4 catalog accepts only `missing`", () => {
  for (const args of [["catalog"], ["catalog", "nope"]]) {
    const res = run(...args);
    assert.equal(res.status, 2);
    assert.match(res.stderr, /usage of catalog: catalog missing/);
  }
});

test("UC-11.1 --help lists refresh", () => {
  const res = run("--help");
  assert.match(res.stdout, /refresh \[--data dir\] \[--days N\]/);
});

test("UC-12.7 --help lists names todo", () => {
  const res = run("--help");
  assert.match(res.stdout, /names todo \[--data dir\] \[--league slug\] \[--min N\] \[--limit N\]/);
});

test("UC-15.3 --help lists icons", () => {
  const res = run("--help");
  assert.match(res.stdout, /icons \[--data dir\]/);
});
