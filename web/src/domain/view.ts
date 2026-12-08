// What is on screen (kept in the URL), chart ranges and freshness.

import type { LeagueEntry } from "../../../src/pricing/types.ts";
import type { Unit } from "./rows.ts";
import { UNITS } from "./units.ts";

const RANGE_HOURS = { "24h": 24, "7d": 168, "14d": 336 };

export type Range = keyof typeof RANGE_HOURS;
export type ViewState = { league: string; unit: Unit; item: string; range: Range };

export const RANGES = Object.keys(RANGE_HOURS) as Range[];

export function parseView(search: string, leagues: LeagueEntry[]): ViewState {
  const params = new URLSearchParams(search);
  const league = params.get("league");
  const range = params.get("range") as Range;
  const unit = params.get("unit") ?? "";
  return {
    league: leagues.some((l) => l.slug === league) ? league! : leagues[0].slug,
    unit: Object.hasOwn(UNITS, unit) ? (unit as Unit) : "ex",
    item: params.get("item") || "divine-orb",
    range: RANGES.includes(range) ? range : "7d",
  };
}

export function toSearch(view: ViewState): string {
  return `?${new URLSearchParams(view)}`;
}

export function lastHours(hours: number[], values: (number | null)[], range: Range): [number[], (number | null)[]] {
  return [hours.slice(-RANGE_HOURS[range]), values.slice(-RANGE_HOURS[range])];
}

/** True when the newest hour ended more than 3 hours ago. */
export function isStale(newestHour: number, nowMs: number): boolean {
  return nowMs / 1000 - (newestHour + 3600) > 3 * 3600;
}
