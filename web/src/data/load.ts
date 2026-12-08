// Reads the JSON written by `price`.

import type { LeagueEntry, LeaguePrices } from "../../../src/pricing/types.ts";

/** The files are not there yet, as opposed to a request that failed. */
export class MissingData extends Error {}

export type Get = (url: string) => Promise<Response>;

export async function loadLeagues(get: Get): Promise<LeagueEntry[]> {
  const leagues = await readJson<LeagueEntry[]>(get, "/leagues.json");
  if (leagues.length === 0) throw new MissingData("no leagues");
  return leagues;
}

export async function loadPrices(get: Get, slug: string): Promise<LeaguePrices> {
  return readJson<LeaguePrices>(get, `/${slug}/prices.json`);
}

async function readJson<T>(get: Get, url: string): Promise<T> {
  const res = await get(url);
  if (res.status === 404) throw new MissingData(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  const body = await res.text();
  try {
    return JSON.parse(body) as T;
  } catch {
    // A dev or static server may answer an unknown path with the page itself.
    throw new MissingData(url);
  }
}
