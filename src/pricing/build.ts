// Rebuilds data/public from the raw hours. Nothing there is edited by hand,
// so a change in the price rules only needs another run.

import { mkdir, rename, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { FileStorage } from "../collect/storage.ts";
import type { Market } from "../shared/market.ts";
import { HOUR_SECONDS } from "../shared/time.ts";
import { rankLeagues } from "./leagues.ts";
import { buildSeries } from "./series.ts";

export type BuildOptions = {
  dataDir: string;
  /** Length of the series in days, ending at the newest stored hour. Default 14. */
  days?: number;
  now?: () => number;
};

export type BuildSummary = { leagues: number; hours: number };

/** There is nothing to build from. Carries a message meant for the user. */
export class NoDataError extends Error {}

export async function buildPrices({ dataDir, days = 14, now = Date.now }: BuildOptions): Promise<BuildSummary> {
  const storage = new FileStorage(dataDir);
  const stored = await storage.listRawHours();
  const newest = stored.at(-1);
  if (newest === undefined) throw new NoDataError(`no raw hours in ${dataDir}, run \`sync\` first`);

  // The series start at the oldest stored hour inside the window, not before it.
  const windowStart = newest - (days * 24 - 1) * HOUR_SECONDS;
  const inWindow = stored.filter((id) => id >= windowStart);
  const first = inWindow[0];
  const hours = Array.from({ length: (newest - first) / HOUR_SECONDS + 1 }, (_, i) => first + i * HOUR_SECONDS);

  const leagues = new Map<string, Map<number, Market[]>>();
  let newestMarkets: Market[] = [];
  for (const id of inWindow) {
    const { markets } = await storage.readRawHour(id);
    if (id === newest) newestMarkets = markets;
    for (const market of markets) {
      const byHour = leagues.get(market.league) ?? new Map<number, Market[]>();
      leagues.set(market.league, byHour);
      const list = byHour.get(id) ?? [];
      byHour.set(id, list);
      list.push(market);
    }
  }

  // Write aside and swap, so a failed run leaves the previous output in place.
  const target = join(dataDir, "public");
  const staging = `${target}.tmp`;
  await rm(staging, { recursive: true, force: true });

  const entries = rankLeagues(newestMarkets, leagues.keys());
  const updatedAt = new Date(now()).toISOString();
  for (const { name, slug } of entries) {
    await writeJson(join(staging, slug, "prices.json"), buildSeries(hours, leagues.get(name)!, updatedAt));
  }
  await writeJson(join(staging, "leagues.json"), entries);

  await rm(target, { recursive: true, force: true });
  await rename(staging, target);
  return { leagues: entries.length, hours: hours.length };
}

async function writeJson(path: string, value: unknown): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, JSON.stringify(value));
}
