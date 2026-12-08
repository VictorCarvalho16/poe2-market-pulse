import { test } from "node:test";
import assert from "node:assert/strict";

import { rankLeagues, slugFor } from "../../src/pricing/leagues.ts";
import { CHAOS, EXALTED, market } from "./fixtures.ts";

const inLeague = (league: string) => market([CHAOS, 1, 1, 1], [EXALTED, 30, 30, 30], league);

test("UC-03.9 busiest current league first, ended last, private ignored", () => {
  const newest = [inLeague("Hardcore"), inLeague("Standard"), inLeague("Standard"), inLeague("Race (PL77825)")];
  const lastTraded = new Map([["Forbidden Rites", 10], ["Standard", 30], ["Hardcore", 30], ["Race (PL77825)", 30]]);
  assert.deepEqual(rankLeagues(newest, lastTraded), [
    { slug: "standard", name: "Standard", markets: 2, lastTradedHour: 30 },
    { slug: "hardcore", name: "Hardcore", markets: 1, lastTradedHour: 30 },
    { slug: "forbidden-rites", name: "Forbidden Rites", markets: 0, lastTradedHour: 10 },
  ]);
});

test("UC-03.9 slugs are safe as folder names", () => {
  assert.equal(slugFor("HC Runes of Aldur"), "hc-runes-of-aldur");
  assert.equal(slugFor("../World's End!"), "world-s-end");
});
