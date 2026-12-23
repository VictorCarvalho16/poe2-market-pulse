// Ranks the map mechanics of one league's farming file. Pure, no React.

import type { LeaguePrices } from "../../../src/pricing/types.ts";
import { FARM_MIN_DIVINE, FARM_TOP_ITEMS } from "./rules.ts";
import { baseline, change, HOUR, inUnit, leagueNewest, toRows, type Reason } from "./rows.ts";
import { ratesFor } from "./units.ts";

const DIVINE = "divine-orb";
const WEEK_HOURS = 168;

export type FarmItem = {
  id: string;
  name: string;
  /** Divine traded in the last 24 hours. */
  traded: number;
  /** Price in Divine; null when it did not trade recently enough. */
  price: number | null;
  /** 7-day change in percent; null when the item did not trade around 7 days ago. */
  change: number | null;
  reasons: Reason[];
};

export type Mechanic = {
  name: string;
  /** Divine traded in the last 24 hours by all the mechanic's items: the ranking. */
  traded: number;
  /** Median of its items' 7-day changes weighted by traded value, in percent. */
  change: number | null;
  /** Percent of `traded` that comes from the top item. */
  topShare: number;
  /** `traded` as a percent of the first mechanic's: how far behind it is. */
  ofFirst: number;
  items: FarmItem[];
};

/**
 * Ranks the mechanics (the category of each series) by Divine traded in the last 24 hours.
 * Prices and reasons come from `toRows`, so they follow the same rules as the price table.
 */
export function rankMechanics(prices: LeaguePrices): Mechanic[] {
  if (!prices.divineRate.some((rate) => rate !== null)) return [];
  const rows = toRows(prices, DIVINE);
  const rates = ratesFor(prices, DIVINE);
  const newestHour = prices.hours[leagueNewest(prices)];

  const byMechanic = new Map<string, FarmItem[]>();
  prices.currencies.forEach((series, i) => {
    const row = rows[i];
    if (!row.volume) return;
    const item: FarmItem = {
      id: row.id,
      name: row.name,
      traded: row.volume,
      price: row.price,
      change: weekChange(prices.hours, inUnit(series.priceEx, rates, DIVINE), row.price, row.ageHours, newestHour),
      reasons: row.reasons,
    };
    byMechanic.set(row.category, [...(byMechanic.get(row.category) ?? []), item]);
  });

  const ranked = [...byMechanic.entries()]
    .map(([name, items]): Omit<Mechanic, "ofFirst"> => {
      const sorted = items.sort((a, b) => b.traded - a.traded);
      const traded = sorted.reduce((sum, item) => sum + item.traded, 0);
      const steady = sorted.filter((item) => item.change !== null && item.reasons.length === 0);
      return {
        name,
        traded,
        change: weightedMedian(steady.map((item) => [item.change!, item.traded])),
        topShare: (sorted[0].traded / traded) * 100,
        items: sorted.slice(0, FARM_TOP_ITEMS),
      };
    })
    .filter((m) => m.traded >= FARM_MIN_DIVINE)
    .sort((a, b) => b.traded - a.traded);
  return ranked.map((m) => ({ ...m, ofFirst: (m.traded / ranked[0].traded) * 100 }));
}

/** Price now against the median of up to 3 traded hours near 7 days before the item's latest one. */
function weekChange(hours: number[], values: (number | null)[], price: number | null, ageHours: number | null, newestHour: number): number | null {
  if (price === null || ageHours === null) return null;
  return change(price, baseline(hours, values, newestHour - ageHours * HOUR - WEEK_HOURS * HOUR));
}

/** The first value, from the lowest, at which the weights reach half of their total. */
function weightedMedian(pairs: [value: number, weight: number][]): number | null {
  if (pairs.length === 0) return null;
  const total = pairs.reduce((sum, [, weight]) => sum + weight, 0);
  let reached = 0;
  for (const [value, weight] of pairs.sort((a, b) => a[0] - b[0])) {
    reached += weight;
    if (reached >= total / 2) return value;
  }
  return null;
}
