// Which items need an icon, and where the picture of each one is (spec 15).

import { loadCatalog, loadFarming } from "./catalog.ts";
import { loadNames } from "./names.ts";

/** Community export of the game's files, already the source of the names. */
export const ICON_SOURCE = "https://repoe-fork.github.io/poe2";

export type IconFile = { url: string; file: string };

/** Ids of every item in the currency, farming and names lists, each once. */
export function iconIds(): string[] {
  return [...new Set([...loadCatalog().map((c) => c.id), ...loadFarming().map((f) => f.id), ...Object.keys(loadNames())])];
}

/** Address and local file name of an art path, or null when the path is not one we accept. */
export function iconFile(artPath: string): IconFile | null {
  const inside = /^Art\/2DItems\/([\w-]+(?:\/[\w-]+)*)\.dds$/.exec(artPath)?.[1];
  if (!inside) return null;
  // Folders become dots, which no part of an accepted path can hold, so two paths never share a file.
  return { url: `${ICON_SOURCE}/Art/2DItems/${inside}.webp`, file: `${inside.replaceAll("/", ".")}.webp` };
}
