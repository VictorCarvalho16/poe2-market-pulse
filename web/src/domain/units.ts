// The currencies the page can show values in.

import type { LeaguePrices } from "../../../src/pricing/types.ts";
import type { Unit } from "./rows.ts";

export const UNITS: Record<Unit, string> = { ex: "Exalted", div: "Divine", chaos: "Chaos", mirror: "Mirror" };

const CURRENCY_NAME = { chaos: "Chaos Orb", mirror: "Mirror of Kalandra" };

/** Exalted paid for one `unit`, per hour. */
export function ratesFor(prices: LeaguePrices, unit: Unit): (number | null)[] {
  if (unit === "ex") return prices.hours.map(() => 1);
  if (unit === "div") return prices.divineRate;
  const series = prices.currencies.find((c) => c.name === CURRENCY_NAME[unit]);
  return series ? series.priceEx : prices.hours.map(() => null);
}

/** Exalted, plus every other unit the league traded at least once. */
export function availableUnits(prices: LeaguePrices): Unit[] {
  return (Object.keys(UNITS) as Unit[]).filter(
    (unit) => unit === "ex" || ratesFor(prices, unit).some((rate) => rate !== null),
  );
}
