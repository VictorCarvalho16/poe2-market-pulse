// The unreviewed items most worth naming, from a published items.json (spec 12).
// Names are left for the author to write: a filter needs the exact in-game name.

import type { ItemsFile } from "./types.ts";

export type NameTodo = { id: string; derivedName: string; priceEx: number };

export type TodoOptions = { minEx?: number; limit?: number };

/** Price hours, like the headline price of spec 06, and the fewest a name is worth on. */
const PRICE_HOURS = 3;
const MIN_HOURS = 2;

export function namesTodo(items: ItemsFile, { minEx = 1, limit = 30 }: TodoOptions = {}): NameTodo[] {
  return items.currencies
    .flatMap((c): NameTodo[] => {
      if (c.reviewed) return [];
      const traded = c.priceEx.filter((p): p is number => p !== null).slice(-PRICE_HOURS);
      if (traded.length < MIN_HOURS) return [];
      const priceEx = median(traded);
      return priceEx >= minEx ? [{ id: c.id, derivedName: c.name, priceEx }] : [];
    })
    .sort((a, b) => b.priceEx - a.priceEx)
    .slice(0, limit);
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}
