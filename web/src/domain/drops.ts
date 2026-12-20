// Stackable items worth picking up, and a loot filter block for them (spec 10).
// Prices and trust come from the rows of spec 06, so a drop is judged like a headline price.

import type { ItemsFile } from "../../../src/pricing/types.ts";
import type { KeyValueStore } from "./favourites.ts";
import { formatNumber } from "./format.ts";
import { toRows } from "./rows.ts";
import { DEFAULT_MIN_DROP_EX, MIN_DROP_HOURS, MIN_DROP_UNITS_PER_HOUR, PRICE_HOURS, PRICE_WINDOW_HOURS } from "./rules.ts";
import { EXALTED_UNIT } from "./units.ts";

export type Drop = {
  id: string;
  name: string;
  reviewed: boolean;
  /** Headline price of spec 06, in Exalted. */
  priceEx: number;
  /** Units traded per traded hour, over the hours behind the price. */
  unitsPerHour: number;
};

/** Reasons of spec 06 that rule a drop out. "few-hours" is judged by MIN_DROP_HOURS instead. */
const UNTRUSTED = new Set(["thin", "disagree", "no-divine"]);

export function findDrops(items: ItemsFile, minEx: number): Drop[] {
  const byId = new Map(items.currencies.map((c) => [c.id, c]));
  return toRows(items, EXALTED_UNIT)
    .flatMap((row): Drop[] => {
      const series = byId.get(row.id)!;
      if (row.price === null || row.price < minEx || row.hoursUsed < MIN_DROP_HOURS) return [];
      if (row.reasons.some((r) => UNTRUSTED.has(r))) return [];

      const traded = recentTraded(series.volumeEx, series.priceEx);
      const unitsPerHour = traded.reduce((sum, v) => sum + v, 0) / traded.length / row.price;
      if (!(unitsPerHour >= MIN_DROP_UNITS_PER_HOUR)) return [];
      return [{ id: row.id, name: row.name, reviewed: series.reviewed, priceEx: row.price, unitsPerHour }];
    })
    .sort((a, b) => b.priceEx - a.priceEx);
}

/** Traded value of the hours behind the price: the latest PRICE_HOURS traded hours of the window. */
function recentTraded(volumes: (number | null)[], prices: (number | null)[]): number[] {
  const found: number[] = [];
  const from = Math.max(0, prices.length - PRICE_WINDOW_HOURS);
  for (let i = prices.length - 1; i >= from && found.length < PRICE_HOURS; i--) {
    if (prices[i] !== null) found.push(volumes[i] ?? 0);
  }
  return found;
}

const STYLE = {
  top: ["    SetFontSize 45", "    SetBorderColor 255 200 0"],
  good: ["    SetFontSize 40", "    SetBorderColor 200 200 200"],
};

/** A block for reviewed drops worth 1 Divine or more, then one for the rest. */
export function dropFilterBlock(drops: Drop[], divineEx: number, minEx: number): string {
  const reviewed = [...new Map(drops.filter((d) => d.reviewed).map((d) => [d.name, d])).values()];
  const groups: [string, Drop[], string[]][] = [
    ["drops worth 1+ Divine Orb", reviewed.filter((d) => d.priceEx >= divineEx), STYLE.top],
    [`drops worth ${formatNumber(minEx)}+ Exalted Orb`, reviewed.filter((d) => d.priceEx < divineEx), STYLE.good],
  ];
  return groups
    .filter(([, list]) => list.length > 0)
    .map(([title, list, style]) =>
      [`Show # poe2-market-pulse: ${title}`, `    BaseType == ${list.map((d) => `"${d.name}"`).join(" ")}`, ...style, ""].join("\n"),
    )
    .join("\n");
}

const KEY = "poe2-market-pulse.drop-min";

/** Never throws: blocked or damaged storage gives the default. */
export function loadDropMin(store: KeyValueStore | null): number {
  try {
    const value = Number(store?.getItem(KEY) ?? NaN);
    return Number.isFinite(value) && value > 0 ? value : DEFAULT_MIN_DROP_EX;
  } catch {
    return DEFAULT_MIN_DROP_EX;
  }
}

export function saveDropMin(store: KeyValueStore | null, minEx: number): void {
  try {
    store?.setItem(KEY, String(minEx));
  } catch {
    // Private mode or a full quota: the value lasts until the page is reloaded.
  }
}
