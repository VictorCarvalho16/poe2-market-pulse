// Reads the stored hours of the last N days, grouped by league and hour.

import { FileStorage } from "../collect/storage.ts";
import type { Market } from "../shared/market.ts";
import { HOUR_SECONDS } from "../shared/time.ts";

/** There is nothing to read. Carries a message meant for the user. */
export class NoDataError extends Error {}

export type Window = {
  /** Every hour from the first to the newest stored one, including hours never downloaded. */
  hours: number[];
  leagues: Map<string, Map<number, Market[]>>;
  /** Newest hour in which each league had a market. */
  lastTraded: Map<string, number>;
  newestMarkets: Market[];
};

export async function readWindow(dataDir: string, days: number): Promise<Window> {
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
  const lastTraded = new Map<string, number>();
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
      lastTraded.set(market.league, id); // hours are read oldest first
    }
  }

  return { hours, leagues, lastTraded, newestMarkets };
}
