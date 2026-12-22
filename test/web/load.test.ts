import { test } from "node:test";
import assert from "node:assert/strict";

import { loadFarming, loadLeagues, loadPrices, MissingData, Unreachable, type Get } from "../../web/src/data/load.ts";

const reply = (body: string, status = 200): Get => async () => new Response(body, { status });

test("UC-05.8 reads the published files", async () => {
  const urls: string[] = [];
  const get: Get = async (url) => {
    urls.push(url);
    return new Response(url.endsWith("leagues.json") ? '[{"slug":"standard","name":"Standard","markets":1,"lastTradedHour":0}]' : '{"hours":[1],"lowConfidenceBelowDiv":1}');
  };
  assert.equal((await loadLeagues(get))[0].slug, "standard");
  assert.deepEqual((await loadPrices(get, "standard")).hours, [1]);
  assert.deepEqual(urls, ["/leagues.json", "/standard/prices.json"]);
});

test("UC-05.8 absent files mean no data yet", async () => {
  await assert.rejects(loadLeagues(reply("", 404)), MissingData);
  // The dev server answers unknown paths with the page itself.
  await assert.rejects(loadLeagues(reply("<!doctype html>")), MissingData);
  await assert.rejects(loadLeagues(reply("[]")), MissingData);
});

test("UC-06.10 files published before spec 06 count as missing, so the page asks for a rebuild", async () => {
  await assert.rejects(loadLeagues(reply('[{"slug":"standard","name":"Standard","markets":1}]')), MissingData);
  await assert.rejects(loadPrices(reply('{"hours":[1],"lowConfidenceBelowEx":100}'), "standard"), MissingData);
});

test("UC-05.8 an unreachable server is told apart from a bug", async () => {
  const offline: Get = async () => {
    throw new TypeError("fetch failed");
  };
  await assert.rejects(loadLeagues(offline), Unreachable);
});

test("UC-05.8 a server error is a failure, not missing data", async () => {
  await assert.rejects(loadPrices(reply("", 500), "standard"), (err) => !(err instanceof MissingData) && /500/.test(String(err)));
});

const FARMING = '{"hours":[1],"lowConfidenceBelowDiv":1,"divineRate":[null],"currencies":[]}';

test("UC-09.9 reads the league's farming file", async () => {
  const urls: string[] = [];
  const get: Get = async (url) => {
    urls.push(url);
    return new Response(FARMING);
  };
  assert.deepEqual((await loadFarming(get, "standard")).hours, [1]);
  assert.deepEqual(urls, ["/standard/farming.json"]);
});

test("UC-09.9 an absent, unreadable or differently shaped farming file is missing data", async () => {
  await assert.rejects(loadFarming(reply("", 404), "standard"), MissingData);
  await assert.rejects(loadFarming(reply("<!doctype html>"), "standard"), MissingData);
  await assert.rejects(loadFarming(reply("[]"), "standard"), MissingData);
  await assert.rejects(loadFarming(reply("null"), "standard"), MissingData);
  await assert.rejects(loadFarming(reply('{"hours":[1],"lowConfidenceBelowEx":100,"currencies":[]}'), "standard"), MissingData);
  await assert.rejects(loadFarming(reply('{"hours":[1],"lowConfidenceBelowDiv":1}'), "standard"), MissingData);
});

test("UC-09.9 a failed request is not missing data", async () => {
  await assert.rejects(loadFarming(reply("", 500), "standard"), (err) => !(err instanceof MissingData) && /500/.test(String(err)));
  const offline: Get = async () => {
    throw new TypeError("fetch failed");
  };
  await assert.rejects(loadFarming(offline, "standard"), Unreachable);
});

test("UC-06.10 files published before the traded value count as missing", async () => {
  const old = '{"hours":[1],"lowConfidenceBelowDiv":1,"divineRate":[null],"currencies":[{"id":"a","priceEx":[1],"volumeEx":[1]}]}';
  await assert.rejects(loadPrices(reply(old), "standard"), MissingData);
  await assert.rejects(loadFarming(reply(old), "standard"), MissingData);
});
