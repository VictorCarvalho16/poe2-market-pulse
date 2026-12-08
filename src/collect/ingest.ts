// Follows next_change_id from the stored cursor until it catches up with the newest
// published hour (or hits maxHours). Safe to rerun: the cursor only moves after the
// raw hour is stored, so a crash at worst refetches one hour.

import { HOUR_SECONDS } from "../shared/time.ts";
import { fetchHour, realSleep, type ClientOptions, type Sleep } from "./api.ts";
import type { Storage } from "./storage.ts";

export type IngestOptions = {
  storage: Storage;
  /** Used only when there is no cursor yet. */
  startId: number;
  /** Stop after this many hours in one run (keeps a Lambda run short and a backfill polite). */
  maxHours?: number;
  /** Minimum pause between requests, on top of what the rate-limit headers ask for. */
  minDelayMs?: number;
  client?: ClientOptions;
  sleep?: Sleep;
  /** Clock in ms, injectable for tests. */
  now?: () => number;
  log?: (msg: string) => void;
};

export type IngestSummary = {
  fetched: number;
  markets: number;
  from: number;
  cursor: number;
  caughtUp: boolean;
};

export async function ingest(opts: IngestOptions): Promise<IngestSummary> {
  const { storage, maxHours = 24, minDelayMs = 1000 } = opts;
  const sleep = opts.sleep ?? realSleep;
  const log = opts.log ?? (() => {});
  const now = opts.now ?? Date.now;
  const client = { log, sleep, ...opts.client };

  const from = (await storage.getCursor()) ?? opts.startId;
  let cursor = from;
  let fetched = 0;
  let markets = 0;

  while (fetched < maxHours) {
    // An hour is published some time after it ends (11:00 was there at 12:48; 12:00 was not).
    // Don't ask for an hour that hasn't ended: the CDN answers 404 with a 1-year cache header.
    if (cursor + HOUR_SECONDS > now() / 1000) {
      log(`hour ${cursor} has not ended yet, caught up`);
      return { fetched, markets, from, cursor, caughtUp: true };
    }

    const res = await fetchHour(cursor, client);
    if (res.kind === "not_ready") {
      log(`hour ${cursor} not published yet, caught up`);
      return { fetched, markets, from, cursor, caughtUp: true };
    }

    await storage.putRawHour(res.id, res.body);
    await storage.setCursor(res.nextId);
    fetched++;
    markets += res.data.markets.length;
    log(`stored ${res.id} (${new Date(res.id * 1000).toISOString()}): ${res.data.markets.length} markets`);
    cursor = res.nextId;

    if (fetched < maxHours) await sleep(Math.max(minDelayMs, res.delayMs));
  }

  return { fetched, markets, from, cursor, caughtUp: false };
}
