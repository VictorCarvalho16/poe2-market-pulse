// Item bases worth picking up, listed by hand in bases.json and reviewed by the author (spec 09).
// No permitted source has item prices, so this list is checked in game, not computed.

import entries from "./bases.json" with { type: "json" };

export const SLOTS = ["amulet", "ring", "belt", "jewel", "body", "helmet", "gloves", "boots", "shield", "focus", "quiver", "weapon"] as const;
export const TIERS = ["top", "good"] as const;

export type Base = {
  base: string;
  slot: (typeof SLOTS)[number];
  minItemLevel: number;
  tier: (typeof TIERS)[number];
  note: string;
  /** Where the value was checked: a link or "in game, <date>". */
  source: string;
};

export function loadBases(): Base[] {
  return entries as Base[];
}

/** Problems found in a list, as readable sentences. Empty when it is fine. */
export function validateBases(list: { base: string; slot: string; minItemLevel: number; tier: string; note: string; source: string }[]): string[] {
  const problems: string[] = [];
  const seen = new Set<string>();

  for (const { base, slot, minItemLevel, tier, source } of list) {
    const name = base.trim();
    if (!name) {
      problems.push("empty base");
      continue;
    }
    if (!(SLOTS as readonly string[]).includes(slot)) problems.push(`unknown slot "${slot}" for ${name}`);
    if (!(TIERS as readonly string[]).includes(tier)) problems.push(`unknown tier "${tier}" for ${name}`);
    if (!Number.isInteger(minItemLevel) || minItemLevel <= 0) {
      problems.push(`item level of ${name} must be a positive whole number, got ${minItemLevel}`);
    }
    if (!source?.trim()) problems.push(`no source for ${name}`);
    if (seen.has(name)) problems.push(`duplicate base ${name}`);
    seen.add(name);
  }
  return problems;
}
