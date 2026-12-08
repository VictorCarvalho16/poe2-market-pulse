// Markets copied from a real response (Forbidden Rites, 2026-11-27), without the stock fields.

import { DIVINE, EXALTED } from "../../src/pricing/hour.ts";
import type { Market } from "../../src/shared/market.ts";

export { DIVINE, EXALTED };
export const CHAOS = "Metadata/Items/Currency/CurrencyRerollRare";

type Side = [id: string, volume: number, lowestRatio: number, highestRatio: number];

export function market(a: Side, b: Side, league = "Forbidden Rites"): Market {
  const pick = (i: 1 | 2 | 3) => ({ [a[0]]: a[i], [b[0]]: b[i] });
  return {
    league,
    market_id: `${a[0]}|${b[0]}`,
    market_pair: [a[0], b[0]],
    volume_traded: pick(1),
    lowest_stock: {},
    highest_stock: {},
    lowest_ratio: pick(2),
    highest_ratio: pick(3),
  };
}

export const divineExalted = market([DIVINE, 238, 1, 1], [EXALTED, 105031, 485, 390]);
export const chaosDivine = market([CHAOS, 104360, 11, 14], [DIVINE, 8060, 1, 1]);
export const chaosExalted = market([CHAOS, 473, 1, 1], [EXALTED, 15759, 40, 26]);

/** Exalted per Divine in divineExalted. */
export const RATE = 105031 / 238;
