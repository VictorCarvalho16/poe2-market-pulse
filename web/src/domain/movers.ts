// The currencies whose price moved most in 24 hours (spec 14).

import type { LeaguePrices } from "../../../src/pricing/types.ts";
import { toRows, type Row, type Unit } from "./rows.ts";
import { MOVER_MIN_CHANGE, MOVER_MIN_DIVINE, MOVERS_SHOWN } from "./rules.ts";
import { DIVINE_UNIT } from "./units.ts";

/** Rows of the table, the largest move first. */
export type Movers = { up: Row[]; down: Row[] };

export function findMovers(prices: LeaguePrices, unit: Unit): Movers {
  // Volume is judged in Divine, so the display currency never decides who qualifies by it.
  const enough = new Set(toRows(prices, DIVINE_UNIT).flatMap((r) => ((r.volume ?? 0) >= MOVER_MIN_DIVINE ? [r.id] : [])));
  const moved = toRows(prices, unit).filter(
    (r) => enough.has(r.id) && r.reasons.length === 0 && r.change !== null && Math.abs(r.change) >= MOVER_MIN_CHANGE,
  );
  const bySize = moved.sort((a, b) => Math.abs(b.change!) - Math.abs(a.change!));
  return {
    up: bySize.filter((r) => r.change! > 0).slice(0, MOVERS_SHOWN),
    down: bySize.filter((r) => r.change! < 0).slice(0, MOVERS_SHOWN),
  };
}
