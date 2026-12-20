// "Bring everything up to date": sync, then price (spec 09).
// Hours that fail stay missing until the next run; prices are built from what is stored.

import type { ClientOptions, Sleep } from "./collect/api.ts";
import { FileStorage } from "./collect/storage.ts";
import { sync, type SyncSummary } from "./collect/sync.ts";
import { buildPrices, type BuildSummary } from "./pricing/build.ts";

export type RefreshOptions = {
  dataDir: string;
  days?: number;
  minDelayMs?: number;
  client?: ClientOptions;
  sleep?: Sleep;
  now?: () => number;
  log?: (msg: string) => void;
};

export type RefreshSummary = { sync: SyncSummary; price: BuildSummary };

export async function refresh(opts: RefreshOptions): Promise<RefreshSummary> {
  const { dataDir, days, now, log } = opts;
  const synced = await sync({ storage: new FileStorage(dataDir), days, minDelayMs: opts.minDelayMs, client: opts.client, sleep: opts.sleep, now, log });
  const price = await buildPrices({ dataDir, days, now });
  return { sync: synced, price };
}
