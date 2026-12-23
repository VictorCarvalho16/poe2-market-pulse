// Downloads the item icons that are missing into <data>/public/icons.
// Behaviour: docs/use-cases/15-icons-and-motion.md (UC-15.3, UC-15.4)

import { access, mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { ICON_SOURCE, iconFile, type IconFile } from "./catalog/icons.ts";

const TIMEOUT_MS = 20_000;
/** After this many requests in a row without an answer, the source is taken to be out of reach. */
const MAX_UNANSWERED = 5;
/** A longer list would hide the message. */
const FAILURES_NAMED = 5;

export type IconOptions = {
  dataDir: string;
  /** Items that need an icon. */
  ids: string[];
  fetch?: (url: string) => Promise<Response>;
  log?: (msg: string) => void;
};

/** `failed` holds the ids of the items left without an icon. */
export type IconSummary = { downloaded: number; failed: string[] };

type ItemExport = Record<string, { visual_identity?: { dds_file?: string } } | undefined>;

const realFetch = (url: string) => fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });

/** Throws only when the list of items cannot be read from the source, or the disk refuses a file. */
export async function syncIcons({ dataDir, ids, fetch = realFetch, log = () => {} }: IconOptions): Promise<IconSummary> {
  const folder = join(dataDir, "public", "icons");
  const indexPath = join(dataDir, "public", "icons.json");
  const known = await readIndex(indexPath);
  const index: Record<string, string> = {};
  const missing: string[] = [];
  for (const id of ids) {
    if (Object.hasOwn(known, id) && (await exists(join(folder, known[id])))) index[id] = known[id];
    else missing.push(id);
  }
  if (missing.length === 0) return { downloaded: 0, failed: [] };

  log(`looking for the icons of ${missing.length} items`);
  const items = await readItems(fetch);
  await mkdir(folder, { recursive: true });

  const problems = new Map<string, string>(); // item id -> why it has no icon
  const tried = new Map<string, string | null>(); // file -> why it failed, null when it is there
  let downloaded = 0;
  let unanswered = 0;

  /** Null when the picture is on disk, otherwise what went wrong. */
  const bring = async ({ url, file }: IconFile): Promise<string | null> => {
    const path = join(folder, file);
    if (await exists(path)) return null; // left by a run that was interrupted
    if (unanswered >= MAX_UNANSWERED) return "not tried, the source stopped answering";
    let picture: Buffer;
    try {
      const res = await fetch(url);
      unanswered = 0;
      if (!res.ok) return `HTTP ${res.status}`;
      const type = res.headers.get("content-type") ?? "no type";
      if (!type.startsWith("image/webp")) return `not a WebP image (${type})`;
      picture = Buffer.from(await res.arrayBuffer());
    } catch (err) {
      unanswered++;
      return (err as Error).message;
    }
    await writeAside(path, picture);
    downloaded++;
    return null;
  };

  for (const id of missing) {
    const artPath = Object.hasOwn(items, id) ? items[id]?.visual_identity?.dds_file : undefined;
    const icon = typeof artPath === "string" ? iconFile(artPath) : null;
    if (!icon) {
      problems.set(id, artPath === undefined ? "unknown to the source" : `unexpected art path ${artPath}`);
      continue;
    }
    if (!tried.has(icon.file)) tried.set(icon.file, await bring(icon));
    const problem = tried.get(icon.file);
    if (problem) problems.set(id, problem);
    else index[id] = icon.file;
  }

  await writeAside(indexPath, JSON.stringify(index));
  for (const [id, problem] of [...problems].slice(0, FAILURES_NAMED)) log(`no icon for ${id}: ${problem}`);
  if (problems.size > FAILURES_NAMED) log(`and ${problems.size - FAILURES_NAMED} more items without an icon`);
  return { downloaded, failed: [...problems.keys()] };
}

async function readItems(fetch: (url: string) => Promise<Response>): Promise<ItemExport> {
  const res = await fetch(`${ICON_SOURCE}/base_items.min.json`);
  if (!res.ok) throw new Error(`HTTP ${res.status} for the item list of ${ICON_SOURCE}`);
  return (await res.json()) as ItemExport;
}

/** A missing or damaged index only means downloading again. */
async function readIndex(path: string): Promise<Record<string, string>> {
  try {
    const saved: unknown = JSON.parse(await readFile(path, "utf8"));
    if (typeof saved !== "object" || saved === null) return {};
    return Object.fromEntries(Object.entries(saved).filter(([, file]) => typeof file === "string"));
  } catch {
    return {};
  }
}

async function exists(path: string): Promise<boolean> {
  return access(path).then(
    () => true,
    () => false,
  );
}

/** Written aside, so an interrupted run never leaves half a file under its final name. */
async function writeAside(path: string, data: string | Buffer): Promise<void> {
  await writeFile(`${path}.tmp`, data);
  await rename(`${path}.tmp`, path);
}
