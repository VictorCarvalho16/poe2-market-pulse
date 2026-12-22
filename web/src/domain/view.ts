// What is on screen (kept in the URL), chart ranges and freshness.

import type { LeagueEntry } from "../../../src/pricing/types.ts";
import type { Unit } from "./rows.ts";
import { DELAYED_AFTER_HOURS, INACTIVE_AFTER_HOURS } from "./rules.ts";
import { EXALTED_UNIT, LEGACY_UNITS } from "./units.ts";

const HOUR = 3600;
/** The currency shown when the link names none. */
export const DEFAULT_ITEM = "divine-orb";
const RANGE_HOURS = { "24h": 24, "7d": 168 };

export type Range = keyof typeof RANGE_HOURS;
export type ViewState = { league: string; unit: Unit; item: string; range: Range; tab: Tab };

/** The screens of the page (spec 13). */
export const TABS = ["prices", "plays", "drops"] as const;
export type Tab = (typeof TABS)[number];

export const RANGES = Object.keys(RANGE_HOURS) as Range[];

export function parseView(search: string, leagues: LeagueEntry[]): ViewState {
  const params = new URLSearchParams(search);
  const league = params.get("league");
  const range = params.get("range") as Range;
  const tab = params.get("tab") as Tab;
  const unit = params.get("unit") ?? "";
  const known = Object.hasOwn(LEGACY_UNITS, unit) ? LEGACY_UNITS[unit] : unit;
  return {
    league: leagues.some((l) => l.slug === league) ? league! : defaultLeague(leagues),
    // Whether the league traded it is checked once its prices are loaded (pickUnit).
    unit: /^[a-z0-9]+(-[a-z0-9]+)*$/.test(known) ? known : EXALTED_UNIT,
    item: params.get("item") || DEFAULT_ITEM,
    range: RANGES.includes(range) ? range : "7d",
    tab: TABS.includes(tab) ? tab : "prices",
  };
}

export function toSearch(view: ViewState): string {
  return `?${new URLSearchParams(view)}`;
}

export function lastHours(hours: number[], values: (number | null)[], range: Range): [number[], (number | null)[]] {
  return [hours.slice(-RANGE_HOURS[range]), values.slice(-RANGE_HOURS[range])];
}

/** Newest hour in which any league traded: how far the site's data goes. */
export function siteNewest(leagues: LeagueEntry[]): number {
  return Math.max(...leagues.map((l) => l.lastTradedHour));
}

/** No market in the 24 hours up to the site's newest hour: the league has probably ended. */
export function isInactive(league: LeagueEntry, leagues: LeagueEntry[]): boolean {
  return siteNewest(leagues) - league.lastTradedHour >= INACTIVE_AFTER_HOURS * HOUR;
}

/** Whole hours since the site's newest hour ended, once that is more than 3; otherwise null. */
export function delayedHours(leagues: LeagueEntry[], nowMs: number): number | null {
  const late = nowMs / 1000 - (siteNewest(leagues) + HOUR);
  return late > DELAYED_AFTER_HOURS * HOUR ? Math.floor(late / HOUR) : null;
}

/** The busiest league that still trades; the index is already ordered busiest first. */
export function defaultLeague(leagues: LeagueEntry[]): string {
  return (leagues.find((l) => !isInactive(l, leagues)) ?? leagues[0]).slug;
}
