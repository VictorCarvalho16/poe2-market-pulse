// Downloads every ended hour of the window that is not stored yet.
// The stored files are the only state, so rerunning is always safe.
// Behaviour: docs/use-cases/02-collection.md

import { HOUR_SECONDS, toHourId, WINDOW_DAYS } from "../shared/time.ts";
import { ClientError, fetchHour, realSleep, type ClientOptions, type Sleep } from "./api.ts";
import type { Storage } from "./storage.ts";

export type SyncOptions = {
  storage: Storage;
  /** Size of the window in days. Default WINDOW_DAYS. */
  days?: number;
  /** Minimum pause between requests. Default 1000. */
  minDelayMs?: number;
  client?: ClientOptions;
  sleep?: Sleep;
  /** Clock in ms, injectable for tests. */
  now?: () => number;
  log?: (msg: string) => void;
};

export type SyncSummary = {
  downloaded: number;
  alreadyPresent: number;
  /** Hours that failed on the server or network side. */
  failed: number[];
  /** Hours at the end of the window that the API does not have yet. */
  notPublished: number;
};

export async function sync(opts: SyncOptions): Promise<SyncSummary> {
  const { storage, days = WINDOW_DAYS, minDelayMs = 1000 } = opts;
  const sleep = opts.sleep ?? realSleep;
  const log = opts.log ?? (() => {});
  const now = opts.now ?? Date.now;
  const client = { log, sleep, ...opts.client };

  const hours = endedHours(days, now() / 1000);
  const summary: SyncSummary = { downloaded: 0, alreadyPresent: 0, failed: [], notPublished: 0 };
  let pauseMs = 0; // owed before the next request

  for (const [index, id] of hours.entries()) {
    if (await storage.hasRawHour(id)) {
      summary.alreadyPresent++;
      continue;
    }

    if (pauseMs > 0) await sleep(pauseMs);
    pauseMs = minDelayMs;

    let res: Awaited<ReturnType<typeof fetchHour>>;
    try {
      res = await fetchHour(id, client);
    } catch (err) {
      if (err instanceof ClientError) throw err;
      summary.failed.push(id);
      log(`hour ${id} failed, will be retried on the next run: ${String(err)}`);
      continue;
    }

    if (res.kind === "not_ready") {
      // Nothing newer exists either, and asking for it would cache a 404 on the CDN.
      summary.notPublished = hours.length - index;
      log(`${formatHour(id)} is not published yet, stopping here`);
      break;
    }

    // Outside the try: a disk error is not an API failure and must stop the run.
    await storage.putRawHour(id, res.body);
    summary.downloaded++;
    pauseMs = Math.max(minDelayMs, res.delayMs);
    log(`${index + 1}/${hours.length} hours, ${formatHour(id)}`);
  }

  return summary;
}

export function exitCodeFor(summary: SyncSummary): number {
  return summary.failed.length > 0 ? 1 : 0;
}

/** The last `days` days of hours that have already ended, oldest first. */
function endedHours(days: number, nowSeconds: number): number[] {
  const current = toHourId(nowSeconds);
  const count = days * 24;
  return Array.from({ length: count }, (_, i) => current - (count - i) * HOUR_SECONDS);
}

/** "2026-11-27 10:00 UTC" */
function formatHour(id: number): string {
  return `${new Date(id * 1000).toISOString().slice(0, 16).replace("T", " ")} UTC`;
}
