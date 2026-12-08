// Turns the published series into table rows. Pure functions, no React.

import type { LeaguePrices } from "../../../src/pricing/types.ts";
import { ratesFor } from "./units.ts";

const HOUR = 3600;

export type Unit = "ex" | "div" | "chaos" | "mirror";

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
  doubtful: boolean;
  /** Hours between the latest price and the newest hour of the league. */
  ageHours: number | null;
};

export type SortKey = "name" | "price" | "change" | "low" | "volume";
export type SortDirection = "asc" | "desc";

/** `rates` is the Exalted price of `unit` per hour (see ratesFor). */
export function inUnit(valuesEx: (number | null)[], rates: (number | null)[], unit: Unit): (number | null)[] {
  if (unit === "ex") return valuesEx;
  return valuesEx.map((value, i) => {
    const rate = rates[i];
    return value === null || !rate ? null : value / rate;
  });
}

/** Percent change of the latest value against the one 24 hours before it. */
export function change24h(hours: number[], values: (number | null)[]): number | null {
  const last = values.findLastIndex((v) => v !== null);
  if (last < 0) return null;

  const target = hours[last] - 24 * HOUR;
  let before: number | null = null;
  let distance = 3 * HOUR + 1; // up to 3 hours off
  values.forEach((value, i) => {
    const off = Math.abs(hours[i] - target);
    if (value !== null && off < distance) [before, distance] = [value, off];
  });

  return before ? ((values[last]! - before) / before) * 100 : null;
}

export function toRows(prices: LeaguePrices, unit: Unit): Row[] {
  const { hours, lowConfidenceBelowEx } = prices;
  const rates = ratesFor(prices, unit);
  const newest = hours.at(-1) ?? 0;
  const lastDay = (values: (number | null)[]) =>
    values.filter((v, i): v is number => v !== null && hours[i] > newest - 24 * HOUR);

  return prices.currencies.map((c) => {
    const values = inUnit(c.priceEx, rates, unit);
    const last = values.findLastIndex((v) => v !== null);
    const lows = lastDay(inUnit(c.lowEx, rates, unit));
    const highs = lastDay(inUnit(c.highEx, rates, unit));
    const volumes = lastDay(inUnit(c.volumeEx, rates, unit));
    const tradedEx = c.volumeEx[last] ?? null;

    return {
      id: c.id,
      slug: slugFor(c.name),
      name: c.name,
      category: c.category,
      price: values[last] ?? null,
      change: change24h(hours, values),
      low: lows.length ? Math.min(...lows) : null,
      high: highs.length ? Math.max(...highs) : null,
      volume: volumes.length ? volumes.reduce((a, b) => a + b, 0) : null,
      doubtful: tradedEx !== null && tradedEx < lowConfidenceBelowEx,
      ageHours: last < 0 ? null : (newest - hours[last]) / HOUR,
    };
  });
}

function slugFor(name: string): string {
  return name.toLowerCase().replace(/'/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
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
