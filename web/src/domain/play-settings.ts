// Balances and gold fee typed in the Plays tab, kept in the browser (spec 11).

import type { KeyValueStore } from "./favourites.ts";
import type { PlaySettings } from "./plays.ts";

const KEY = "poe2-market-pulse.plays";

export const EMPTY_SETTINGS: PlaySettings = { balances: { chaos: 0, exalted: 0, divine: 0 }, feePct: null };

const amount = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v > 0 ? v : 0);

/** Never throws: blocked or damaged storage gives empty balances. */
export function loadPlaySettings(store: KeyValueStore | null): PlaySettings {
  try {
    const saved = JSON.parse(store?.getItem(KEY) ?? "null") as { balances?: Record<string, unknown>; feePct?: unknown } | null;
    if (!saved || typeof saved !== "object") return EMPTY_SETTINGS;
    const b = saved.balances ?? {};
    const fee = saved.feePct;
    return {
      balances: { chaos: amount(b.chaos), exalted: amount(b.exalted), divine: amount(b.divine) },
      feePct: typeof fee === "number" && Number.isFinite(fee) && fee >= 0 ? fee : null,
    };
  } catch {
    return EMPTY_SETTINGS;
  }
}

export function savePlaySettings(store: KeyValueStore | null, settings: PlaySettings): void {
  try {
    store?.setItem(KEY, JSON.stringify(settings));
  } catch {
    // Private mode or a full quota: the values last until the page is reloaded.
  }
}
