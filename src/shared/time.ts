// Hour arithmetic. An hour id is the unix time (seconds) at the start of an hour.

export const HOUR_SECONDS = 3600;

/**
 * Days of history downloaded and published by default: the least that feeds every number on
 * the page. The longest one is the 7-day change, whose baseline sits up to 8 hours earlier.
 */
export const WINDOW_DAYS = 8;

/** Truncates a unix time (seconds) to the start of its hour. */
export function toHourId(unixSeconds: number): number {
  return Math.floor(unixSeconds / HOUR_SECONDS) * HOUR_SECONDS;
}

/** "2026-11-27 10:00 UTC" */
export function formatHour(id: number): string {
  return `${new Date(id * 1000).toISOString().slice(0, 16).replace("T", " ")} UTC`;
}
