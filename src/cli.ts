// node src/cli.ts ingest [--data ./data] [--hours-ago 24] [--from <unixHour>] [--max 24]
//   --from / --hours-ago only apply on the first run (when there is no cursor yet).

import { parseArgs } from "node:util";
import { toHourId } from "./api.ts";
import { ingest } from "./ingest.ts";
import { FileStorage } from "./storage.ts";

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: {
    data: { type: "string", default: "./data" },
    from: { type: "string" },
    "hours-ago": { type: "string", default: "24" },
    max: { type: "string", default: "24" },
  },
});

if (positionals[0] !== "ingest") {
  console.error("usage: node src/cli.ts ingest [--data dir] [--from unixHour | --hours-ago N] [--max N]");
  process.exit(2);
}

const startId = values.from
  ? toHourId(Number(values.from))
  : toHourId(Date.now() / 1000) - Number(values["hours-ago"]) * 3600;

const summary = await ingest({
  storage: new FileStorage(values.data),
  startId,
  maxHours: Number(values.max),
  log: (msg) => console.log(msg),
});

console.log(JSON.stringify(summary));
