// Rebuilds data/public from the raw hours. Nothing there is edited by hand,
// so a change in the price rules only needs another run.

import { cp, mkdir, rename, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { loadBases, validateBases, type Base } from "../catalog/bases.ts";
import { loadCatalog, loadFarming, type CatalogEntry, type FarmingEntry } from "../catalog/catalog.ts";
import { loadNames, nameFor, validateNames } from "../catalog/names.ts";
import { WINDOW_DAYS } from "../shared/time.ts";
import { rankLeagues } from "./leagues.ts";
import { buildPairs, PAIR_HOURS } from "./pairs.ts";
import { buildSeries } from "./series.ts";
import type { CurrencySeries, LeaguePrices, PublishedItem, PublishedSeries } from "./types.ts";
import { readWindow } from "./window.ts";

export type BuildOptions = {
  dataDir: string;
  /** Length of the series in days, ending at the newest stored hour. Default WINDOW_DAYS. */
  days?: number;
  now?: () => number;
  /** Items to publish. Defaults to the repository catalog. */
  catalog?: CatalogEntry[];
  /** Farming items to publish. Defaults to the repository farming list. */
  farming?: FarmingEntry[];
  /** Bases to publish. Defaults to the repository list. */
  bases?: Base[];
  /** In-game names of items outside the catalog. Defaults to the repository file. */
  names?: Record<string, string>;
};

export type BuildSummary = { leagues: number; hours: number };

export async function buildPrices(opts: BuildOptions): Promise<BuildSummary> {
  const { dataDir, days = WINDOW_DAYS, now = Date.now, catalog = loadCatalog(), farming = loadFarming(), bases = loadBases(), names = loadNames() } = opts;
  const baseProblems = validateBases(bases);
  if (baseProblems.length > 0) throw new Error(`invalid bases.json:\n${baseProblems.join("\n")}`);
  const nameProblems = validateNames(names, catalog);
  if (nameProblems.length > 0) throw new Error(`invalid names.json:\n${nameProblems.join("\n")}`);
  const { hours, leagues, lastTraded, newestMarkets } = await readWindow(dataDir, days);

  // Write aside and swap, so a failed run leaves the previous output in place.
  const target = join(dataDir, "public");
  const staging = `${target}.tmp`;
  await rm(staging, { recursive: true, force: true });

  const entries = rankLeagues(newestMarkets, lastTraded);
  const updatedAt = new Date(now()).toISOString();
  for (const { name, slug } of entries) {
    const series = buildSeries(hours, leagues.get(name)!, updatedAt);
    const currencies = publish(series.currencies, catalog);
    await writeJson(join(staging, slug, "prices.json"), { ...series, currencies });
    await writeJson(join(staging, slug, "farming.json"), { ...series, currencies: publish(series.currencies, farming) });
    await writeJson(join(staging, slug, "pairs.json"), buildPairs(hours, leagues.get(name)!, catalog, updatedAt, names));
    await writeJson(join(staging, slug, "items.json"), publishItems(series, catalog, names));
  }
  await writeJson(join(staging, "leagues.json"), entries);
  await writeJson(join(staging, "bases.json"), bases);

  await keepIcons(target, staging);

  await rm(target, { recursive: true, force: true });
  await rename(staging, target);
  return { leagues: entries.length, hours: hours.length };
}

/** Keeps the listed items that traded, in list order, with their names. */
function publish(series: CurrencySeries[], catalog: { id: string; name: string; category: string }[]): PublishedSeries[] {
  const byId = new Map(series.map((s) => [s.id, s]));
  return catalog.flatMap(({ id, name, category }) => {
    const found = byId.get(id);
    return found ? [{ ...found, name, category }] : [];
  });
}

/** Every priced item over the last hours, named and marked reviewed or not (spec 12). */
function publishItems(series: LeaguePrices<CurrencySeries>, catalog: CatalogEntry[], names: Record<string, string>): LeaguePrices<PublishedItem> {
  const last = <T>(values: T[]) => values.slice(-PAIR_HOURS);
  return {
    ...series,
    hours: last(series.hours),
    divineRate: last(series.divineRate),
    currencies: series.currencies
      .map((c) => {
        const { name, reviewed } = nameFor(c.id, catalog, names);
        const category = catalog.find((e) => e.id === c.id)?.category ?? (reviewed ? "Other" : "Unreviewed");
        return { id: c.id, name, category, reviewed, priceEx: last(c.priceEx), volumeEx: last(c.volumeEx), tradedEx: last(c.tradedEx) };
      })
      .filter((c) => c.priceEx.some((p) => p !== null)),
  };
}

/** The icons are downloaded, not built from the raw hours, so they move to the new output (UC-15.6). */
async function keepIcons(from: string, to: string): Promise<void> {
  for (const name of ["icons", "icons.json"]) {
    try {
      await cp(join(from, name), join(to, name), { recursive: true });
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== "ENOENT") throw err;
    }
  }
}

async function writeJson(path: string, value: unknown): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, JSON.stringify(value));
}
