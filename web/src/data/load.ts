// Reads the JSON written by `price`.

import type { ItemsFile, LeagueEntry, LeaguePrices, PairsFile, PublishedBase } from "../../../src/pricing/types.ts";

/** The files are not there yet, as opposed to a request that failed. */
export class MissingData extends Error {}

/** The request never got an answer: offline, or the server is down. */
export class Unreachable extends Error {}

export type Get = (url: string) => Promise<Response>;

export async function loadLeagues(get: Get): Promise<LeagueEntry[]> {
  const leagues = await readJson<LeagueEntry[]>(get, "/leagues.json");
  if (leagues.length === 0) throw new MissingData("no leagues");
  // Written before spec 06: the page would lose its warnings without a word.
  if (leagues.some((l) => typeof l.lastTradedHour !== "number")) throw new MissingData("leagues.json is out of date");
  return leagues;
}

export async function loadPrices(get: Get, slug: string): Promise<LeaguePrices> {
  const prices = await readJson<LeaguePrices>(get, `/${slug}/prices.json`);
  if (typeof prices.lowConfidenceBelowDiv !== "number" || lacksTraded(prices)) throw new MissingData(`${slug}/prices.json is out of date`);
  return prices;
}

/** The farming items of one league, in the shape of `prices.json`. */
export async function loadFarming(get: Get, slug: string): Promise<LeaguePrices> {
  const farming = await readJson<LeaguePrices | null>(get, `/${slug}/farming.json`);
  if (!farming || typeof farming.lowConfidenceBelowDiv !== "number" || !Array.isArray(farming.currencies) || lacksTraded(farming)) {
    throw new MissingData(`${slug}/farming.json is missing or out of date`);
  }
  return farming;
}

/** Written by `price` since spec 11; an older build has no pairs. */
export function loadPairs(get: Get, slug: string): Promise<PairsFile> {
  return readJson<PairsFile>(get, `/${slug}/pairs.json`);
}

/** Written by `price` since spec 12. */
export function loadItems(get: Get, slug: string): Promise<ItemsFile> {
  return readJson<ItemsFile>(get, `/${slug}/items.json`);
}

export function loadBases(get: Get): Promise<PublishedBase[]> {
  return readJson<PublishedBase[]>(get, "/bases.json");
}

/** Address of each item's icon by id. Icons are optional, so any trouble means none (spec 15). */
export async function loadIcons(get: Get): Promise<Record<string, string>> {
  try {
    const files = await readJson<unknown>(get, "/icons.json");
    if (typeof files !== "object" || files === null) return {};
    return Object.fromEntries(
      Object.entries(files).flatMap(([id, file]) => (typeof file === "string" && /^[\w-][\w.-]*\.webp$/.test(file) ? [[id, `/icons/${file}`]] : [])),
    );
  } catch {
    return {};
  }
}

/** Written before both markets were counted: the page would have no 24h volume. */
function lacksTraded({ currencies }: LeaguePrices): boolean {
  return currencies?.some((c) => !Array.isArray(c.tradedEx)) ?? false;
}

async function readJson<T>(get: Get, url: string): Promise<T> {
  let res: Response;
  try {
    res = await get(url);
  } catch (error) {
    throw new Unreachable(`could not reach the server for ${url}`, { cause: error });
  }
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
