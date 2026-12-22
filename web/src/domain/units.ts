// The currency the page shows values in: any currency the league traded.

import type { LeaguePrices } from "../../../src/pricing/types.ts";
import type { Unit } from "./rows.ts";

export const EXALTED_UNIT: Unit = "exalted-orb";
export const DIVINE_UNIT: Unit = "divine-orb";

/** Offered first, in this order; the rest follow in catalog order. */
const USUAL: [Unit, string][] = [
  [EXALTED_UNIT, "Exalted Orb"],
  [DIVINE_UNIT, "Divine Orb"],
  ["chaos-orb", "Chaos Orb"],
  ["mirror-of-kalandra", "Mirror of Kalandra"],
];

/** Values of the `unit` URL parameter before the select, kept so old links still work. */
export const LEGACY_UNITS: Record<string, Unit> = {
  ex: EXALTED_UNIT,
  div: DIVINE_UNIT,
  chaos: "chaos-orb",
  mirror: "mirror-of-kalandra",
};

/** URL-safe name of a currency, also used for table rows. */
export function slugFor(name: string): string {
  return name.toLowerCase().replace(/'/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

/** Exalted paid for one `unit`, per hour. */
export function ratesFor(prices: LeaguePrices, unit: Unit): (number | null)[] {
  if (unit === EXALTED_UNIT) return prices.hours.map(() => 1);
  // Published for every hour, even when Divine is left out of the catalog.
  if (unit === DIVINE_UNIT) return prices.divineRate;
  const series = prices.currencies.find((c) => slugFor(c.name) === unit);
  return series ? series.priceEx : prices.hours.map(() => null);
}

/** Exalted, plus every currency the league traded at least once: the usual four first. */
export function unitOptions(prices: LeaguePrices): [Unit, string][] {
  const catalog = prices.currencies.map((c): [Unit, string] => [slugFor(c.name), c.name]);
  const usual = USUAL.map(([unit, name]): [Unit, string] => [unit, catalog.find(([u]) => u === unit)?.[1] ?? name]);
  const rest = catalog.filter(([unit]) => !USUAL.some(([u]) => u === unit));
  return [...usual, ...rest].filter(([unit]) => unit === EXALTED_UNIT || ratesFor(prices, unit).some((rate) => rate !== null));
}

/** The requested unit when the league offers it, otherwise Exalted. */
export function pickUnit(requested: Unit, options: [Unit, string][]): Unit {
  return options.some(([unit]) => unit === requested) ? requested : EXALTED_UNIT;
}
