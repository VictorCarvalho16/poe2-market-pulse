// Hourly rate and traded value of every market of one league, for the plays (spec 11).

import type { CatalogEntry } from "../catalog/catalog.ts";
import { nameFor, type ItemName } from "../catalog/names.ts";
import type { Market } from "../shared/market.ts";
import { priceHour } from "./hour.ts";
import type { PairSeries, PairsFile } from "./types.ts";

/** Hours published in pairs.json, ending at the newest stored hour. */
export const PAIR_HOURS = 6;

export function buildPairs(
  hours: number[],
  byHour: Map<number, Market[]>,
  catalog: CatalogEntry[],
  updatedAt: string,
  names: Record<string, string> = {},
): PairsFile {
  const kept = hours.slice(-PAIR_HOURS);
  const pairs = new Map<string, PairSeries>();

  kept.forEach((hour, i) => {
    const markets = byHour.get(hour) ?? [];
    const { prices } = priceHour(markets);
    for (const market of markets) {
      const [a, b] = market.market_pair;
      const sold = market.volume_traded[a];
      const paid = market.volume_traded[b];
      if (!(sold > 0 && paid > 0)) continue;

      // Valued by b when it has a price this hour, otherwise by a.
      const priceB = prices.get(b)?.priceEx;
      const priceA = prices.get(a)?.priceEx;
      const volumeEx = priceB !== undefined ? paid * priceB : priceA !== undefined ? sold * priceA : null;
      if (volumeEx === null) continue;

      const key = `${a}|${b}`;
      let series = pairs.get(key);
      if (!series) {
        const empty = () => kept.map(() => null);
        series = { a, b, rate: empty(), low: empty(), high: empty(), stockA: empty(), stockB: empty(), volumeEx: empty() };
        pairs.set(key, series);
      }
      series.rate[i] = paid / sold;
      const traded = [priceOf(market.lowest_ratio, a, b), priceOf(market.highest_ratio, a, b)].filter((p) => p !== null);
      series.low[i] = traded.length ? Math.min(...traded) : null;
      series.high[i] = traded.length ? Math.max(...traded) : null;
      series.stockA[i] = market.lowest_stock[a] ?? null;
      series.stockB[i] = market.lowest_stock[b] ?? null;
      series.volumeEx[i] = volumeEx;
    }
  });

  const itemNames: Record<string, ItemName> = {};
  for (const { a, b } of pairs.values()) {
    for (const id of [a, b]) itemNames[id] ??= nameFor(id, catalog, names);
  }

  return { updatedAt, hours: kept, names: itemNames, pairs: [...pairs.values()] };
}

/** A ratio {a: x, b: y} as a price in b per a. Null when a side is missing or zero. */
function priceOf(ratio: Record<string, number>, a: string, b: string): number | null {
  const x = ratio[a];
  const y = ratio[b];
  return x > 0 && y > 0 ? y / x : null;
}
