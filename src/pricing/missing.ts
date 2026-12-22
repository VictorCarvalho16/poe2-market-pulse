// Helps keep the catalog current: which traded currencies does it lack?

import { loadCatalog, type CatalogEntry } from "../catalog/catalog.ts";
import { WINDOW_DAYS } from "../shared/time.ts";
import { priceHour } from "./hour.ts";
import { rankLeagues } from "./leagues.ts";
import { readWindow } from "./window.ts";

/** Orbs and currency items. Gems, omens, keys and the like are out of the catalog's scope. */
const CURRENCY_PREFIX = "Metadata/Items/Currency/Currency";

export type MissingOptions = { dataDir: string; days?: number; limit?: number; catalog?: CatalogEntry[] };
export type MissingItem = { id: string; volumeEx: number };

/** Traded currency items that the catalog does not list, largest traded value first. */
export async function findMissing(opts: MissingOptions): Promise<MissingItem[]> {
  const { dataDir, days = WINDOW_DAYS, limit = 20, catalog = loadCatalog() } = opts;
  const { leagues, lastTraded, newestMarkets } = await readWindow(dataDir, days);
  const listed = new Set(catalog.map((entry) => entry.id));
  const totals = new Map<string, number>();

  for (const { name } of rankLeagues(newestMarkets, lastTraded)) {
    for (const markets of leagues.get(name)!.values()) {
      for (const [id, { volumeEx }] of priceHour(markets).prices) {
        if (listed.has(id) || !id.startsWith(CURRENCY_PREFIX)) continue;
        totals.set(id, (totals.get(id) ?? 0) + (volumeEx ?? 0));
      }
    }
  }

  return [...totals]
    .map(([id, volumeEx]) => ({ id, volumeEx }))
    .sort((a, b) => b.volumeEx - a.volumeEx)
    .slice(0, limit);
}
