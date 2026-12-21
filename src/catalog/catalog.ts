// Names and categories of the items the project publishes, listed in currencies.json
// in display order. Internal ids do not match item names, so names are never derived from them.

import entries from "./currencies.json" with { type: "json" };

export const CATEGORIES = ["Core", "Rare", "Upgrade", "Corruption", "Sockets", "Quality"] as const;

export type Category = (typeof CATEGORIES)[number];
export type CatalogEntry = { id: string; name: string; category: Category };

const REQUIRED = {
  Exalted: "Metadata/Items/Currency/CurrencyAddModToRare",
  Divine: "Metadata/Items/Currency/CurrencyModValues",
};

export function loadCatalog(): CatalogEntry[] {
  const problems = validateCatalog(entries);
  if (problems.length > 0) throw new Error(`invalid currencies.json:\n${problems.join("\n")}`);
  return entries as CatalogEntry[];
}

/** Problems found in a list, as readable sentences. Empty when it is fine. */
export function validateCatalog(list: { id: string; name: string; category: string }[]): string[] {
  const problems: string[] = [];
  const ids = new Set<string>();
  const names = new Set<string>();

  for (const { id, name, category } of list) {
    if (!id.trim()) problems.push(`empty id for "${name}"`);
    if (!name.trim()) problems.push(`empty name for ${id}`);
    if (ids.has(id)) problems.push(`duplicate id ${id}`);
    if (names.has(name)) problems.push(`duplicate name "${name}"`);
    if (!(CATEGORIES as readonly string[]).includes(category)) problems.push(`unknown category "${category}" for ${id}`);
    ids.add(id);
    names.add(name);
  }

  for (const [label, id] of Object.entries(REQUIRED)) {
    if (!ids.has(id)) problems.push(`the ${label} Orb is required`);
  }
  return problems;
}

// The farming list: items that drop from one of six map mechanics (spec 09).
export const MECHANICS = ["Ritual", "Abyss", "Breach", "Delirium", "Expedition", "Essence"] as const;

export type Mechanic = (typeof MECHANICS)[number];
export type FarmingEntry = { id: string; name: string; category: Mechanic };

export const MIN_PER_MECHANIC = 3;
export const MAX_FARMING_ITEMS = 75;

export function loadFarming(): FarmingEntry[] {
  return [];
}

/** Problems found in a farming list, as readable sentences. Empty when it is fine. */
export function validateFarming(
  list: { id: string; name: string; category: string }[],
  currencyIds: ReadonlySet<string>,
): string[] {
  return [];
}
