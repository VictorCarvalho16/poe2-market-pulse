// Hour arithmetic. An hour id is the unix time (seconds) at the start of an hour.

export const HOUR_SECONDS = 3600;

/** Truncates a unix time (seconds) to the start of its hour. */
export function toHourId(unixSeconds: number): number {
  return Math.floor(unixSeconds / HOUR_SECONDS) * HOUR_SECONDS;
}
