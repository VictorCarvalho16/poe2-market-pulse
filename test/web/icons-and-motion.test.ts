// Use cases: docs/use-cases/15-icons-and-motion.md

import { test } from "node:test";
import assert from "node:assert/strict";
import { loadIcons, type Get } from "../../web/src/data/load.ts";
import { slide } from "../../web/src/domain/motion.ts";

const reply = (body: string, status = 200): Get => async () => new Response(body, { status });

test("UC-15.7 gives the address of each item's icon", async () => {
  const urls: string[] = [];
  const get: Get = async (url) => {
    urls.push(url);
    return new Response('{"Metadata/A":"Currency.A.webp"}');
  };
  assert.deepEqual(await loadIcons(get), { "Metadata/A": "/icons/Currency.A.webp" });
  assert.deepEqual(urls, ["/icons.json"]);
});

test("UC-15.7 a missing, unreadable or differently shaped file means no icons, not an error", async () => {
  const offline: Get = async () => {
    throw new TypeError("fetch failed");
  };
  for (const get of [reply("", 404), reply("", 500), reply("<!doctype html>"), reply("null"), reply("[]"), reply('"text"'), offline]) {
    assert.deepEqual(await loadIcons(get), {});
  }
});

test("UC-15.7 an entry that is not a plain file name is ignored", async () => {
  const body = JSON.stringify({ a: "good.webp", b: "../b.webp", c: "https://example.com/c.webp", d: 4, e: "e.svg", f: "x/f.webp" });
  assert.deepEqual(await loadIcons(reply(body)), { a: "/icons/good.webp" });
});

test("UC-15.8 the change runs inside the browser's transition when there is one", () => {
  const steps: string[] = [];
  slide(() => steps.push("update"), {
    start: (update) => {
      steps.push("start");
      update();
    },
    reduced: false,
  });
  assert.deepEqual(steps, ["start", "update"]);
});

test("UC-15.8 without support, or with less motion asked for, the change runs at once and only once", () => {
  const steps: string[] = [];
  slide(() => steps.push("no support"), { start: undefined, reduced: false });
  slide(() => steps.push("reduced"), { start: () => steps.push("start"), reduced: true });
  assert.deepEqual(steps, ["no support", "reduced"]);
});
