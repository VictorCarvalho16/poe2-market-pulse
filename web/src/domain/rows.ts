// Turns the published series into table rows. Pure functions, no React.

import type { LeaguePrices } from "../../../src/pricing/types.ts";
import { EXALTED } from "../../../src/pricing/hour.ts";
import { CHANGE_TOLERANCE_HOURS, DISAGREE_RATIO, PRICE_HOURS, PRICE_WINDOW_HOURS } from "./rules.ts";
import { EXALTED_UNIT, ratesFor, slugFor } from "./units.ts";

export const HOUR = 3600;
/** The row trend covers 7 days, like the chart's 7d range. */
const TREND_HOURS = 168;

/** The display currency, named by its slug, e.g. "divine-orb". */
export type Unit = string;
export type Reason = "thin" | "few-hours" | "disagree" | "no-divine";

export type Row = {
  id: string;
  /** URL-safe name, used instead of the internal id. */
  slug: string;
  name: string;
  category: string;
  price: number | null;
  change: number | null;
  low: number | null;
  high: number | null;
  volume: number | null;
  /** Why the price should be taken with care; empty when it can be trusted. */
  reasons: Reason[];
  /** Traded hours behind the price, up to 3. */
  hoursUsed: number;
  /** Hours between the latest price and the newest hour of the league. */
  ageHours: number | null;
  /** The last 7 days of hourly prices in the display currency, empty where nothing traded. */
  trend: (number | null)[];
};

export type SortKey = "name" | "price" | "change" | "low" | "volume";
export type SortDirection = "asc" | "desc";

/** `rates` is the Exalted price of `unit` per hour (see ratesFor). */
export function inUnit(valuesEx: (number | null)[], rates: (number | null)[], unit: Unit): (number | null)[] {
  if (unit === EXALTED_UNIT) return valuesEx;
  return valuesEx.map((value, i) => {
    const rate = rates[i];
    return value === null || !rate ? null : value / rate;
  });
}

export function toRows(prices: LeaguePrices, unit: Unit): Row[] {
  const { hours } = prices;
  const rates = ratesFor(prices, unit);
  const newest = leagueNewest(prices);
  const divineEx = median(lastTraded(prices.divineRate, newest, PRICE_HOURS).map((i) => prices.divineRate[i]!));
  const lastDay = (i: number) => i <= newest && hours[i] > hours[newest] - 24 * HOUR;

  return prices.currencies.map((c) => {
    const values = inUnit(c.priceEx, rates, unit);
    const inWindow = (i: number) => i <= newest && hours[i] > hours[newest] - PRICE_WINDOW_HOURS * HOUR;
    // The hours behind a price come from the market itself (Exalted), so switching the
    // display currency changes the numbers, never the hours, reasons or age.
    const used = lastTraded(c.priceEx, newest, PRICE_HOURS).filter(inWindow);
    const latest = used.at(-1);
    const price = median(used.flatMap((i) => (values[i] === null ? [] : [values[i]!])));

    const day = values.flatMap((v, i) => (v !== null && lastDay(i) ? [v] : []));
    const volumes = inUnit(c.volumeEx, rates, unit).filter((v, i): v is number => v !== null && lastDay(i));

    return {
      id: c.id,
      slug: slugFor(c.name),
      name: c.name,
      category: c.category,
      price,
      change: latest === undefined || price === null ? null : change(price, baseline(hours, values, hours[latest] - 24 * HOUR)),
      low: day.length ? Math.min(...day) : null,
      high: day.length ? Math.max(...day) : null,
      volume: volumes.length ? volumes.reduce((a, b) => a + b, 0) : null,
      reasons: c.id === EXALTED || latest === undefined ? [] : reasonsFor(used.map((i) => c.priceEx[i]!), used.map((i) => c.volumeEx[i] ?? 0), divineEx, prices.lowConfidenceBelowDiv),
      hoursUsed: used.length,
      ageHours: latest === undefined ? null : (hours[newest] - hours[latest]) / HOUR,
      // The series hold every hour, traded or not (pricing fills the gaps), so 168 entries
      // are exactly 7 days, ending where the chart's 7d range ends.
      trend: values.slice(-TREND_HOURS),
    };
  });
}

/** Index of the league's newest hour: the last one in which anything traded. */
export function leagueNewest({ hours, currencies }: LeaguePrices): number {
  const last = Math.max(-1, ...currencies.map((c) => c.priceEx.findLastIndex((v) => v !== null)));
  return last < 0 ? hours.length - 1 : last;
}

/** Indexes of the last `count` non-empty values up to and including `until`, oldest first. */
function lastTraded(values: (number | null)[], until: number, count: number): number[] {
  const found: number[] = [];
  for (let i = until; i >= 0 && found.length < count; i--) if (values[i] !== null) found.unshift(i);
  return found;
}

/** Median of up to 3 traded hours nearest to `target`, within the tolerance. */
export function baseline(hours: number[], values: (number | null)[], target: number): number | null {
  const near = values
    .map((value, i) => ({ value, off: Math.abs(hours[i] - target), hour: hours[i] }))
    .filter((h): h is { value: number; off: number; hour: number } => h.value !== null && h.off <= CHANGE_TOLERANCE_HOURS * HOUR)
    .sort((a, b) => a.off - b.off || b.hour - a.hour)
    .slice(0, PRICE_HOURS);
  return median(near.map((h) => h.value));
}

export function change(now: number, before: number | null): number | null {
  return before ? ((now - before) / before) * 100 : null;
}

function reasonsFor(pricesEx: number[], volumesEx: number[], divineEx: number | null, belowDiv: number): Reason[] {
  const reasons: Reason[] = [];
  const tradedEx = volumesEx.reduce((a, b) => a + b, 0);
  if (divineEx === null) reasons.push("no-divine");
  else if (tradedEx < belowDiv * divineEx) reasons.push("thin");
  if (pricesEx.length < PRICE_HOURS) reasons.push("few-hours");
  if (Math.max(...pricesEx) > DISAGREE_RATIO * Math.min(...pricesEx)) reasons.push("disagree");
  return reasons;
}

export function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

export function filterRows(rows: Row[], { query, category }: { query: string; category: string }): Row[] {
  const needle = query.trim().toLowerCase();
  return rows.filter((r) => r.name.toLowerCase().includes(needle) && (!category || r.category === category));
}

export function sortRows(rows: Row[], key: SortKey, direction: SortDirection): Row[] {
  const sign = direction === "asc" ? 1 : -1;
  return [...rows].sort((a, b) => {
    const [x, y] = [a[key], b[key]];
    if (x === null || y === null) return x === y ? 0 : x === null ? 1 : -1;
    return sign * (typeof x === "string" ? x.localeCompare(y as string) : x - (y as number));
  });
}
