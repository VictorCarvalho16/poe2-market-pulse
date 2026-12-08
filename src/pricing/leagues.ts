// Which leagues are published, and in what order. No league name is written here.

import type { Market } from "../shared/market.ts";
import type { LeagueEntry } from "./types.ts";

const PRIVATE_LEAGUE = /\(PL\d+\)$/;

export function slugFor(league: string): string {
  return league
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/**
 * Public leagues seen anywhere, ordered by market count in the newest hour (default first).
 * `lastTraded` gives, per league, the newest hour in which it had a market.
 */
export function rankLeagues(newest: Market[], lastTraded: Map<string, number>): LeagueEntry[] {
  const counts = new Map<string, number>();
  for (const m of newest) counts.set(m.league, (counts.get(m.league) ?? 0) + 1);

  return [...lastTraded]
    .filter(([name]) => !PRIVATE_LEAGUE.test(name))
    .map(([name, lastTradedHour]) => ({ slug: slugFor(name), name, markets: counts.get(name) ?? 0, lastTradedHour }))
    .sort((a, b) => b.markets - a.markets || a.name.localeCompare(b.name));
}
