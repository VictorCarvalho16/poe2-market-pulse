// Downloads the item icons that are missing into <data>/public/icons.
// Behaviour: docs/use-cases/15-icons-and-motion.md (UC-15.3, UC-15.4, UC-15.11)

import { access, mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { ICON_SOURCE, iconFile, type IconFile } from "./catalog/icons.ts";

const TIMEOUT_MS = 20_000;
/** After this many requests in a row without an answer, the source is taken to be out of reach. */
const MAX_UNANSWERED = 5;
/** A longer list would hide the message. */
const FAILURES_NAMED = 5;
/** The first run takes minutes: silence looks like a hang. */
const PROGRESS_EVERY = 50;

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
  const wanted = new Map<string, { icon: IconFile; ids: string[] }>(); // by file: items share pictures
  for (const id of missing) {
    const artPath = Object.hasOwn(items, id) ? items[id]?.visual_identity?.dds_file : undefined;
    const icon = typeof artPath === "string" ? iconFile(artPath) : null;
    if (!icon) problems.set(id, artPath === undefined ? "unknown to the source" : `unexpected art path ${artPath}`);
    else if (await exists(join(folder, icon.file))) index[id] = icon.file; // brought for another item
    else if (wanted.has(icon.file)) wanted.get(icon.file)!.ids.push(id);
    else wanted.set(icon.file, { icon, ids: [id] });
  }

  let downloaded = 0;
  let done = 0;
  let unanswered = 0;

  /** The picture, or a sentence saying what went wrong. */
  const download = async (url: string): Promise<Buffer | string> => {
    if (unanswered >= MAX_UNANSWERED) return "not tried, the source stopped answering";
    try {
      const res = await fetch(url);
      unanswered = 0;
      if (!res.ok) return `HTTP ${res.status}`;
      const type = res.headers.get("content-type") ?? "no type";
      if (!type.startsWith("image/webp")) return `not a WebP image (${type})`;
      return Buffer.from(await res.arrayBuffer());
    } catch (err) {
      unanswered++;
      return (err as Error).message;
    }
  };

  await writeAside(indexPath, JSON.stringify(index));
  for (const { icon, ids: sharing } of wanted.values()) {
    const picture = await download(icon.url);
    if (typeof picture === "string") {
      for (const id of sharing) problems.set(id, picture);
    } else {
      await writeAside(join(folder, icon.file), picture);
      for (const id of sharing) index[id] = icon.file;
      // Written every time, so stopping the command loses nothing (UC-15.11).
      await writeAside(indexPath, JSON.stringify(index));
      downloaded++;
    }
    done++;
    if (done % PROGRESS_EVERY === 0 || done === wanted.size) log(`${done} of ${wanted.size} pictures`);
  }

  const failed = ids.filter((id) => problems.has(id));
  for (const id of failed.slice(0, FAILURES_NAMED)) log(`no icon for ${id}: ${problems.get(id)}`);
  if (failed.length > FAILURES_NAMED) log(`and ${failed.length - FAILURES_NAMED} more items without an icon`);
  return { downloaded, failed };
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
