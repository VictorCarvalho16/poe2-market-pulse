// Use cases: docs/use-cases/15-icons-and-motion.md

import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { FileStorage } from "../src/collect/storage.ts";
import { syncIcons } from "../src/icons.ts";
import { buildPrices } from "../src/pricing/build.ts";
import { refresh } from "../src/refresh.ts";
import { divineExalted } from "./pricing/fixtures.ts";

const [EXALTED, GREATER, DIVINE] = ["Metadata/Exalted", "Metadata/GreaterExalted", "Metadata/Divine"];
const ART: Record<string, string> = {
  [EXALTED]: "Art/2DItems/Currency/Exalted.dds",
  [GREATER]: "Art/2DItems/Currency/Exalted.dds", // tiers share a picture in the game too
  [DIVINE]: "Art/2DItems/Currency/Divine.dds",
};

const image = (body = "picture") => new Response(body, { headers: { "content-type": "image/webp" } });

/** Fake source: the item export, plus a picture for any address. `replies` overrides pictures by name. */
function fakeSource({ art = ART, replies = {} as Record<string, () => Response>, down = false } = {}) {
  const calls: string[] = [];
  const fetch = async (url: string) => {
    calls.push(url);
    if (down) throw new TypeError("fetch failed");
    if (url.endsWith(".json")) {
      return Response.json(Object.fromEntries(Object.entries(art).map(([id, dds_file]) => [id, { visual_identity: { dds_file } }])));
    }
    return (replies[url.split("/").pop()!] ?? image)();
  };
  const pictures = () => calls.filter((c) => c.endsWith(".webp")).map((c) => c.split("/").pop());
  return { fetch, calls, pictures };
}

async function dataDir(t: TestContext): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), "pmp-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  return dir;
}

const saved = (dir: string) => readdir(join(dir, "public", "icons")).catch(() => [] as string[]);
const index = async (dir: string) => JSON.parse(await readFile(join(dir, "public", "icons.json"), "utf8")) as Record<string, string>;

test("UC-15.3 each picture is downloaded once and every item is mapped to its file", async (t) => {
  const dir = await dataDir(t);
  const source = fakeSource();
  const summary = await syncIcons({ dataDir: dir, ids: [EXALTED, GREATER, DIVINE], fetch: source.fetch });

  assert.deepEqual(summary, { downloaded: 2, failed: [] });
  assert.deepEqual(source.pictures().sort(), ["Divine.webp", "Exalted.webp"]);
  const icons = await index(dir);
  assert.deepEqual(Object.keys(icons).sort(), [DIVINE, EXALTED, GREATER].sort());
  assert.equal(icons[EXALTED], icons[GREATER]);
  assert.equal(await readFile(join(dir, "public", "icons", icons[DIVINE]), "utf8"), "picture");
});

test("UC-15.3 a second run makes no request, and a new item brings only its own picture", async (t) => {
  const dir = await dataDir(t);
  await syncIcons({ dataDir: dir, ids: [EXALTED], fetch: fakeSource().fetch });
  assert.deepEqual(Object.keys(await index(dir)), [EXALTED]);

  const again = fakeSource();
  await syncIcons({ dataDir: dir, ids: [EXALTED], fetch: again.fetch });
  assert.deepEqual(again.calls, []);

  const more = fakeSource();
  await syncIcons({ dataDir: dir, ids: [EXALTED, DIVINE], fetch: more.fetch });
  assert.deepEqual(more.pictures(), ["Divine.webp"]);
  assert.deepEqual(Object.keys(await index(dir)).sort(), [DIVINE, EXALTED].sort());
});

test("UC-15.3 a picture deleted by hand is downloaded again", async (t) => {
  const dir = await dataDir(t);
  await syncIcons({ dataDir: dir, ids: [EXALTED], fetch: fakeSource().fetch });
  await rm(join(dir, "public", "icons"), { recursive: true });
  const source = fakeSource();
  await syncIcons({ dataDir: dir, ids: [EXALTED], fetch: source.fetch });
  assert.deepEqual(source.pictures(), ["Exalted.webp"]);
  assert.equal((await saved(dir)).length, 1);
});

test("UC-15.11 progress counts the pictures still to download, not the items", async (t) => {
  const dir = await dataDir(t);
  const art = Object.fromEntries(Array.from({ length: 120 }, (_, i) => [`Metadata/${i}`, `Art/2DItems/Item${i}.dds`]));
  art["Metadata/Shared"] = "Art/2DItems/Item0.dds";
  const logs: string[] = [];
  await syncIcons({ dataDir: dir, ids: Object.keys(art), fetch: fakeSource({ art }).fetch, log: (m) => logs.push(m) });
  assert.deepEqual(logs.filter((m) => /pictures$/.test(m)), ["50 of 120 pictures", "100 of 120 pictures", "120 of 120 pictures"]);
});

test("UC-15.11 an interrupted run keeps every icon it brought, and the next one goes on from there", async (t) => {
  const dir = await dataDir(t);
  const ids = [EXALTED, GREATER, DIVINE];
  let atSecond: Record<string, string> = {};
  // What is on disk while the second picture is on its way is what an interruption leaves.
  const source = fakeSource();
  const fetch = async (url: string) => {
    if (url.endsWith("Divine.webp")) atSecond = await index(dir).catch(() => ({}));
    return source.fetch(url);
  };
  await syncIcons({ dataDir: dir, ids, fetch });
  assert.deepEqual(Object.keys(atSecond).sort(), [EXALTED, GREATER].sort());

  await writeFile(join(dir, "public", "icons.json"), JSON.stringify(atSecond));
  await rm(join(dir, "public", "icons", "Currency.Divine.webp"));
  const next = fakeSource();
  await syncIcons({ dataDir: dir, ids, fetch: next.fetch });
  assert.deepEqual(next.pictures(), ["Divine.webp"]);
});

test("UC-15.4 a picture that fails or is not an image is named, not saved, and tried again", async (t) => {
  const troubles: Record<string, () => Response> = {
    "not found": () => new Response("", { status: 404 }),
    "a web page": () => new Response("<!doctype html>", { headers: { "content-type": "text/html" } }),
    "an error": () => {
      throw new TypeError("fetch failed");
    },
  };
  for (const [name, reply] of Object.entries(troubles)) {
    const dir = await dataDir(t);
    const logs: string[] = [];
    const ids = [EXALTED, DIVINE];
    const summary = await syncIcons({ dataDir: dir, ids, fetch: fakeSource({ replies: { "Exalted.webp": reply } }).fetch, log: (m) => logs.push(m) });
    assert.deepEqual(summary, { downloaded: 1, failed: [EXALTED] }, name);
    assert.match(logs.join("\n"), new RegExp(EXALTED), name);
    assert.deepEqual(Object.keys(await index(dir)), [DIVINE], name);
    assert.equal((await saved(dir)).length, 1, name);

    const next = fakeSource();
    assert.deepEqual(await syncIcons({ dataDir: dir, ids, fetch: next.fetch }), { downloaded: 1, failed: [] }, name);
    assert.deepEqual(next.pictures(), ["Exalted.webp"], name);
  }
});

test("UC-15.4 a refused path or an unknown item is named and never requested", async (t) => {
  const dir = await dataDir(t);
  const source = fakeSource({ art: { ...ART, [EXALTED]: "Art/2DItems/../../../evil.dds" } });
  const summary = await syncIcons({ dataDir: dir, ids: [EXALTED, "Metadata/Unknown", DIVINE], fetch: source.fetch });
  assert.deepEqual(summary, { downloaded: 1, failed: [EXALTED, "Metadata/Unknown"] });
  assert.deepEqual(source.pictures(), ["Divine.webp"]);
  assert.deepEqual(await readdir(dir), ["public"]);
});

test("UC-15.4 after 5 requests in a row get no answer, no more are made", async (t) => {
  const dir = await dataDir(t);
  const art = Object.fromEntries(Array.from({ length: 20 }, (_, i) => [`Metadata/${i}`, `Art/2DItems/Item${i}.dds`]));
  const dead = () => {
    throw new TypeError("fetch failed");
  };
  const source = fakeSource({ art, replies: Object.fromEntries(Object.keys(art).map((_, i) => [`Item${i}.webp`, dead])) });
  const summary = await syncIcons({ dataDir: dir, ids: Object.keys(art), fetch: source.fetch });
  assert.equal(source.pictures().length, 5);
  assert.deepEqual(summary, { downloaded: 0, failed: Object.keys(art) });
});

test("UC-15.4 when the source fails, the icons already there stay", async (t) => {
  const dir = await dataDir(t);
  await syncIcons({ dataDir: dir, ids: [EXALTED], fetch: fakeSource().fetch });
  await assert.rejects(syncIcons({ dataDir: dir, ids: [EXALTED, DIVINE], fetch: fakeSource({ down: true }).fetch }));
  assert.deepEqual(Object.keys(await index(dir)), [EXALTED]);
  assert.equal((await saved(dir)).length, 1);
});

test("UC-15.5 refresh brings the icons after the prices, also when hours failed", async () => {
  for (const failed of [[], [1795773600]]) {
    const calls: string[] = [];
    const code = await refresh({
      sync: async () => (calls.push("sync"), failed),
      price: async () => void calls.push("price"),
      icons: async () => void calls.push("icons"),
    });
    assert.deepEqual(calls, ["sync", "price", "icons"]);
    assert.equal(code, failed.length ? 1 : 0);
  }
});

test("UC-15.5 trouble with icons is reported and does not fail the refresh", async () => {
  const logs: string[] = [];
  const code = await refresh({
    sync: async () => [],
    price: async () => {},
    icons: async () => {
      throw new Error("source is down");
    },
    log: (m) => logs.push(m),
  });
  assert.equal(code, 0);
  assert.match(logs.join("\n"), /icons.*source is down/i);
});

test("UC-15.5 an error thrown by sync also skips the icons", async () => {
  let ran = false;
  await assert.rejects(
    refresh({ sync: async () => { throw new Error("boom"); }, price: async () => {}, icons: async () => void (ran = true) }),
    /boom/,
  );
  assert.equal(ran, false);
});

test("UC-15.6 price keeps the icons already downloaded", async (t) => {
  const dir = await dataDir(t);
  const T0 = 1795773600;
  await new FileStorage(dir).putRawHour(T0, JSON.stringify({ next_change_id: T0 + 3600, markets: [divineExalted] }));
  // Written by hand, so this fails only for `price`.
  await mkdir(join(dir, "public", "icons"), { recursive: true });
  await writeFile(join(dir, "public", "icons", "a.webp"), "picture");
  await writeFile(join(dir, "public", "icons.json"), '{"Metadata/A":"a.webp"}');

  await buildPrices({ dataDir: dir, now: () => 0 });

  assert.ok((await readdir(join(dir, "public"))).includes("leagues.json"));
  assert.deepEqual(await saved(dir), ["a.webp"]);
  assert.deepEqual(await index(dir), { "Metadata/A": "a.webp" });
});
