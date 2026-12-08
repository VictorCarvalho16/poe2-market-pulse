// "I have 40 Chaos, how many Divine is that?" (spec 08).

import type { LeaguePrices } from "../../../src/pricing/types.ts";
import { toRows, type Reason, type Row, type Unit } from "./rows.ts";
import { EXALTED_UNIT } from "./units.ts";

export type Conversion = { value: number; reasons: Reason[] };

/**
 * `amount` of `from` expressed in `to`, through the headline prices in Exalted.
 * Null for an amount that is not a positive number, or a currency without a current price.
 */
export function convert(prices: LeaguePrices, amount: number, from: Unit, to: Unit): Conversion | null {
  if (!Number.isFinite(amount) || amount <= 0) return null;
  const rows = exaltedRows(prices);
  const [a, b] = [from, to].map((slug) => rows.find((r) => r.slug === slug));
  if (!a?.price || !b?.price) return null;
  return { value: (amount * a.price) / b.price, reasons: [...new Set([...a.reasons, ...b.reasons])] };
}

/** Rows in Exalted, built once per league file: the converter runs on every keystroke. */
const cache = new WeakMap<LeaguePrices, Row[]>();
function exaltedRows(prices: LeaguePrices): Row[] {
  let rows = cache.get(prices);
  if (!rows) cache.set(prices, (rows = toRows(prices, EXALTED_UNIT)));
  return rows;
}
