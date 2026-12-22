// Names for traded items. Catalog names are reviewed by hand; any other id gets a name
// derived from its last segment, marked as not reviewed (spec 11).

import type { CatalogEntry } from "./catalog.ts";
import reviewed from "./names.json" with { type: "json" };

export type ItemName = { name: string; reviewed: boolean };

/** "Metadata/Items/Currency/RuneSpecial12" → "Rune Special 12". */
export function deriveName(id: string): string {
  const last = id.split("/").pop() ?? id;
  return last
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/([A-Z])([A-Z][a-z])/g, "$1 $2")
    .replace(/([A-Za-z])(\d)/g, "$1 $2")
    .replace(/(\d)([A-Za-z])/g, "$1 $2");
}

/** In-game names of items outside the catalog, read by id from repoe-fork.github.io/poe2 (spec 12). */
export function loadNames(): Record<string, string> {
  return reviewed as Record<string, string>;
}

/** Problems found in names.json, as readable sentences. Empty when it is fine. */
export function validateNames(names: Record<string, string>, catalog: CatalogEntry[]): string[] {
  const problems: string[] = [];
  const catalogNames = new Set(catalog.map((c) => c.name));
  const seen = new Set<string>();

  for (const [id, raw] of Object.entries(names)) {
    const name = typeof raw === "string" ? raw.trim() : "";
    if (!id.startsWith("Metadata/")) problems.push(`id "${id}" is not under Metadata/`);
    if (!name) {
      problems.push(`empty name for ${id}`);
      continue;
    }
    if (catalogNames.has(name)) problems.push(`"${name}" is already the name of a catalog item`);
    else if (seen.has(name)) problems.push(`name "${name}" is used twice`);
    seen.add(name);
  }
  return problems;
}

/** Catalog first, then names.json, then a name derived from the id. */
export function nameFor(id: string, catalog: CatalogEntry[], names: Record<string, string> = {}): ItemName {
  const entry = catalog.find((c) => c.id === id);
  if (entry) return { name: entry.name, reviewed: true };
  const written = names[id]?.trim();
  return written ? { name: written, reviewed: true } : { name: deriveName(id), reviewed: false };
}
