// Entry point: reads arguments, calls one module, prints the result.

import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { fetchHour } from "./collect/api.ts";
import { summariseHour } from "./collect/inspect.ts";
import { FileStorage } from "./collect/storage.ts";
import { exitCodeFor, sync, type SyncSummary } from "./collect/sync.ts";
import { iconIds } from "./catalog/icons.ts";
import { syncIcons } from "./icons.ts";
import { refresh } from "./refresh.ts";
import { buildPrices } from "./pricing/build.ts";
import { findMissing } from "./pricing/missing.ts";
import { namesTodo } from "./pricing/names-todo.ts";
import type { ItemsFile, LeagueEntry } from "./pricing/types.ts";
import { NoDataError } from "./pricing/window.ts";
import { HOUR_SECONDS, toHourId, WINDOW_DAYS } from "./shared/time.ts";

const HELP = `usage: node src/cli.ts <command> [options]

commands:
  sync [--data dir] [--days N]
      Download the hours of the last N days (default ${WINDOW_DAYS}) that are not stored yet.
      example: node src/cli.ts sync --days 2

  refresh [--data dir] [--days N]
      Run sync, price with the stored hours, then icons: the one command to update.
      example: node src/cli.ts refresh

  price [--data dir]
      Rebuild the prices in <data>/public from the stored hours.
      example: node src/cli.ts price

  icons [--data dir]
      Download the item icons that are missing into <data>/public/icons.
      example: node src/cli.ts icons

  catalog missing [--data dir]
      List traded currencies that src/catalog/currencies.json lacks.
      example: node src/cli.ts catalog missing

  names todo [--data dir] [--league slug] [--min N] [--limit N]
      Unreviewed items worth naming, most valuable first (default: busiest league, 1 Exalted, 30 items).
      Paste each line into src/catalog/names.json and write the in-game name.
      example: node src/cli.ts names todo --min 20

  inspect [unixHour]
      Print a summary of one hour without storing it (default: 2 hours ago).
      example: node src/cli.ts inspect 1795773600
`;

class UsageError extends Error {}

function positiveInteger(value: string, name: string): number {
  const n = Number(value);
  if (!Number.isInteger(n) || n <= 0) throw new UsageError(`${name} must be a positive whole number, got "${value}"`);
  return n;
}

function hoursAgo(hours: number): number {
  return toHourId(Date.now() / 1000) - hours * HOUR_SECONDS;
}

const updateOptions = {
  data: { type: "string", default: "./data" },
  days: { type: "string", default: String(WINDOW_DAYS) },
} as const;

async function runSync(args: string[]): Promise<void> {
  const { values } = parseArgs({ args, options: updateOptions });
  process.exitCode = exitCodeFor(await syncStep(values.data, positiveInteger(values.days, "--days")));
}

/** Downloads the missing hours and prints the totals. */
async function syncStep(data: string, days: number): Promise<SyncSummary> {
  const summary = await sync({ storage: new FileStorage(data), days, log: (msg) => console.log(msg) });
  console.log(
    `done: ${summary.downloaded} downloaded, ${summary.alreadyPresent} already present, ` +
      `${summary.failed.length} failed, ${summary.notPublished} not published yet`,
  );
  return summary;
}

async function priceStep(data: string): Promise<void> {
  const summary = await buildPrices({ dataDir: data });
  console.log(`done: ${summary.leagues} leagues, ${summary.hours} hours, written to ${data}/public`);
}

async function runPrice(args: string[]): Promise<void> {
  const { values } = parseArgs({ args, options: { data: { type: "string", default: "./data" } } });
  await priceStep(values.data);
}

async function iconStep(data: string): Promise<void> {
  const { downloaded, failed } = await syncIcons({ dataDir: data, ids: iconIds(), log: (msg) => console.log(msg) });
  console.log(`done: ${downloaded} icons downloaded, ${failed.length} items without one`);
}

async function runIcons(args: string[]): Promise<void> {
  const { values } = parseArgs({ args, options: { data: { type: "string", default: "./data" } } });
  try {
    await iconStep(values.data);
  } catch (err) {
    console.error(`error: the icons were not updated: ${(err as Error).message}`);
    process.exitCode = 1;
  }
}

async function runRefresh(args: string[]): Promise<void> {
  const { values } = parseArgs({ args, options: updateOptions });
  const days = positiveInteger(values.days, "--days");
  process.exitCode = await refresh({
    sync: async () => (await syncStep(values.data, days)).failed,
    price: () => priceStep(values.data),
    icons: () => iconStep(values.data),
    log: (msg) => console.error(msg),
  });
}

async function runCatalog(args: string[]): Promise<void> {
  const { values, positionals } = parseArgs({
    args,
    allowPositionals: true,
    options: { data: { type: "string", default: "./data" } },
  });
  if (positionals.join(" ") !== "missing") throw new UsageError("usage of catalog: catalog missing");

  const missing = await findMissing({ dataDir: values.data });
  console.log(missing.length ? "traded value (Exalted)  id" : "no traded currency is missing");
  for (const { id, volumeEx } of missing) console.log(`${Math.round(volumeEx).toString().padStart(22)}  ${id}`);
}

async function runNames(args: string[]): Promise<void> {
  const { values, positionals } = parseArgs({
    args,
    allowPositionals: true,
    options: {
      data: { type: "string", default: "./data" },
      league: { type: "string" },
      min: { type: "string", default: "1" },
      limit: { type: "string", default: "30" },
    },
  });
  if (positionals.join(" ") !== "todo") throw new UsageError("usage of names: names todo");
  const minEx = Number(values.min);
  if (!(minEx > 0)) throw new UsageError(`--min must be a positive number, got "${values.min}"`);
  const limit = positiveInteger(values.limit, "--limit");

  const read = async <T>(path: string): Promise<T> => {
    try {
      return JSON.parse(await readFile(join(values.data, "public", path), "utf8")) as T;
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === "ENOENT") throw new NoDataError(`no ${path} in ${values.data}/public, run \`refresh\` first`);
      throw err;
    }
  };
  const league = values.league ?? (await read<LeagueEntry[]>("leagues.json"))[0]?.slug;
  if (!league) throw new NoDataError("no leagues published, run `refresh` first");

  const todo = namesTodo(await read<ItemsFile>(`${league}/items.json`), { minEx, limit });
  if (todo.length === 0) {
    console.log(`every item worth ${minEx}+ Exalted in ${league} has a reviewed name`);
    return;
  }
  console.log(`${todo.length} unreviewed items in ${league}, most valuable first. Paste a line into src/catalog/names.json and write the in-game name:\n`);
  for (const { id, derivedName, priceEx } of todo) {
    console.log(`  # ${derivedName} (${Math.round(priceEx).toLocaleString("en-US")} Exalted)`);
    console.log(`  "${id}": "",`);
  }
}

async function runInspect(args: string[]): Promise<void> {
  const { positionals } = parseArgs({ args, allowPositionals: true, options: {} });
  if (positionals.length > 1) throw new UsageError("inspect takes at most one hour");
  const id = positionals[0] ? toHourId(positiveInteger(positionals[0], "unixHour")) : hoursAgo(2);

  if (id + HOUR_SECONDS > Date.now() / 1000) throw new UsageError(`hour ${id} has not ended yet`);

  const res = await fetchHour(id, { log: (msg) => console.log(msg) });
  if (res.kind === "not_ready") {
    console.log(`hour ${id} is not published yet`);
    return;
  }

  const summary = summariseHour(res.data.markets);
  console.log(`hour ${id} (${new Date(id * 1000).toISOString()}), next_change_id ${res.nextId}`);
  console.log(`markets: ${summary.markets}`, summary.byLeague);
  console.log("top 5 by volume:");
  for (const t of summary.topByVolume) console.log(`  ${t.volume}\t${t.marketId}`);
}

const commands: Record<string, (args: string[]) => Promise<void>> = { sync: runSync, refresh: runRefresh, price: runPrice, icons: runIcons, catalog: runCatalog, names: runNames, inspect: runInspect };
const [name, ...args] = process.argv.slice(2);

if (name === "--help" || name === "-h" || args.includes("--help") || args.includes("-h")) {
  console.log(HELP);
} else {
  try {
    const command = name !== undefined && Object.hasOwn(commands, name) ? commands[name] : undefined;
    if (!command) throw new UsageError(name ? `unknown command "${name}"` : "missing command");
    await command(args);
  } catch (err) {
    const badArgs = err instanceof UsageError || (err as NodeJS.ErrnoException).code?.startsWith("ERR_PARSE_ARGS");
    if (badArgs) {
      console.error(`error: ${(err as Error).message}\n\n${HELP}`);
      process.exitCode = 2;
    } else if (err instanceof NoDataError) {
      console.error(`error: ${err.message}`);
      process.exitCode = 1;
    } else {
      throw err;
    }
  }
}
