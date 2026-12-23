// Use cases: docs/use-cases/09-what-to-farm.md (UC-09.12)
// git, npm and curl are replaced by fakes that log their arguments, so nothing real runs.

import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmod, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const SCRIPT = fileURLToPath(new URL("../scripts/start.sh", import.meta.url));
const UPDATE = ["git pull --ff-only origin main", "npm run setup", "npm run refresh"];
const ROOT = fileURLToPath(new URL("..", import.meta.url)).replace(/\/$/, "");
const PAGE = "npm run dev -- -- --open --strictPort";

/** Runs the script; a command whose line contains one of `failing` exits 1. `servedFrom` is the copy whose page is open. */
async function start(t: TestContext, { running = false, failing = [] as string[], servedFrom = "" } = {}) {
  const dir = await mkdtemp(join(tmpdir(), "pmp-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const log = join(dir, "log");
  const fake = (name: string) => `#!/bin/sh\necho "${name} $*" >> "${log}"\ncase "$*" in ${[...failing, "nothing"].map((f) => `*"${f}"*`).join("|")}) exit 1;; esac\n`;
  for (const name of ["git", "npm"]) await writeFile(join(dir, name), fake(name));
  await writeFile(join(dir, "curl"), `#!/bin/sh\n${running ? 'echo "<title>PoE2 Market Pulse</title>"' : "exit 7"}\n`);
  // Without `servedFrom` there is no lsof, as on a system that lacks it.
  if (servedFrom) {
    await writeFile(join(dir, "lsof"), `#!/bin/sh\ncase "$*" in *cwd*) printf 'p123\\nfcwd\\nn%s\\n' "${servedFrom}/web";; *) echo 123;; esac\n`);
    await chmod(join(dir, "lsof"), 0o755);
  }
  for (const name of ["git", "npm", "curl"]) await chmod(join(dir, name), 0o755);

  const res = spawnSync("/bin/sh", [SCRIPT], { encoding: "utf8", env: { PATH: `${dir}:/usr/bin:/bin` } });
  return { out: res.stdout + res.stderr, calls: (await readFile(log, "utf8").catch(() => "")).trim().split("\n") };
}

test("UC-09.12 start updates the code, the packages and the data, then opens the page", async (t) => {
  const { calls } = await start(t);
  assert.deepEqual(calls, [...UPDATE, PAGE]);
});

test("UC-09.12 a step that fails is named and the page still opens", async (t) => {
  for (const failing of ["pull", "run setup", "run refresh"]) {
    const { calls, out } = await start(t, { failing: [failing] });
    assert.deepEqual(calls, [...UPDATE, PAGE], failing);
    assert.match(out, /^! /m, failing);
  }
});

test("UC-09.12 when the page is already running, the data is updated and no second copy starts", async (t) => {
  const { calls, out } = await start(t, { running: true });
  assert.deepEqual(calls, UPDATE);
  assert.match(out, /already running.*reload http:\/\/localhost:5173/i);
});

test("UC-09.12 a page running from this copy only needs a reload", async (t) => {
  const { calls, out } = await start(t, { running: true, servedFrom: ROOT });
  assert.deepEqual(calls, UPDATE);
  assert.match(out, /already running.*reload/i);
  assert.doesNotMatch(out, /another copy/i);
});

test("UC-09.12 a page running from another copy is named, not called up to date", async (t) => {
  const { calls, out } = await start(t, { running: true, servedFrom: "/other/my copy" });
  assert.deepEqual(calls, UPDATE);
  assert.match(out, /^! .*another copy.*\/other\/my copy$/m);
  assert.doesNotMatch(out, /already running: reload/i);
});
