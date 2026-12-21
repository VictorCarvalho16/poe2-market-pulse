// Ranks the map mechanics of one league's farming file. Pure, no React.

import type { LeaguePrices } from "../../../src/pricing/types.ts";
import type { Reason } from "./rows.ts";

export type FarmItem = {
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
  items: FarmItem[];
};

export function rankMechanics(_prices: LeaguePrices): Mechanic[] {
  throw new Error("not implemented");
}
