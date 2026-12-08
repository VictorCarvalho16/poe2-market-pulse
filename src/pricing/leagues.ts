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

/** Public leagues seen anywhere, ordered by market count in the newest hour (default first). */
export function rankLeagues(newest: Market[], all: Iterable<string>): LeagueEntry[] {
  const counts = new Map<string, number>();
  for (const m of newest) counts.set(m.league, (counts.get(m.league) ?? 0) + 1);

  return [...new Set(all)]
    .filter((name) => !PRIVATE_LEAGUE.test(name))
    .map((name) => ({ slug: slugFor(name), name, markets: counts.get(name) ?? 0 }))
    .sort((a, b) => b.markets - a.markets || a.name.localeCompare(b.name));
}
