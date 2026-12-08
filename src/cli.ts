// Entry point: reads arguments, calls one module, prints the result.

import { parseArgs } from "node:util";
import { fetchHour } from "./collect/api.ts";
import { ingest } from "./collect/ingest.ts";
import { summariseHour } from "./collect/inspect.ts";
import { FileStorage } from "./collect/storage.ts";
import { HOUR_SECONDS, toHourId } from "./shared/time.ts";

const HELP = `usage: node src/cli.ts <command> [options]

commands:
  ingest [--data dir] [--from unixHour | --hours-ago N] [--max N]
      Download hours from where the last run stopped.
      --from and --hours-ago only apply on the first run.
      example: node src/cli.ts ingest --hours-ago 24 --max 24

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

async function runIngest(args: string[]): Promise<void> {
  const { values } = parseArgs({
    args,
    options: {
      data: { type: "string", default: "./data" },
      from: { type: "string" },
      "hours-ago": { type: "string", default: "24" },
      max: { type: "string", default: "24" },
    },
  });

  const startId = values.from
    ? toHourId(positiveInteger(values.from, "--from"))
    : hoursAgo(positiveInteger(values["hours-ago"], "--hours-ago"));
  const maxHours = positiveInteger(values.max, "--max");

  const summary = await ingest({
    storage: new FileStorage(values.data),
    startId,
    maxHours,
    log: (msg) => console.log(msg),
  });
  console.log(JSON.stringify(summary));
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

const commands: Record<string, (args: string[]) => Promise<void>> = { ingest: runIngest, inspect: runInspect };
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
    if (!badArgs) throw err;
    console.error(`error: ${(err as Error).message}\n\n${HELP}`);
    process.exitCode = 2;
  }
}
