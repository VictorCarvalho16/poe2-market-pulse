// Loot filter text for the reviewed bases (spec 09).

import type { PublishedBase } from "../../../src/pricing/types.ts";

const STYLE: Record<PublishedBase["tier"], string[]> = {
  top: ["    SetFontSize 45", "    SetBorderColor 255 200 0"],
  good: ["    SetFontSize 40", "    SetBorderColor 200 200 200"],
};
const TIER_ORDER: PublishedBase["tier"][] = ["top", "good"];

/** One Show block per tier and item level: top tier first, higher item level first. */
export function filterBlock(bases: PublishedBase[]): string {
  const groups = new Map<string, { tier: PublishedBase["tier"]; level: number; names: string[] }>();
  for (const { base, tier, minItemLevel } of bases) {
    const key = `${tier}|${minItemLevel}`;
    const group = groups.get(key) ?? { tier, level: minItemLevel, names: [] };
    groups.set(key, group);
    if (!group.names.includes(base)) group.names.push(base);
  }

  return [...groups.values()]
    .sort((p, q) => TIER_ORDER.indexOf(p.tier) - TIER_ORDER.indexOf(q.tier) || q.level - p.level)
    .map(({ tier, level, names }) =>
      [
        `Show # poe2-market-pulse: ${tier} bases`,
        `    BaseType == ${names.map((n) => `"${n}"`).join(" ")}`,
        `    ItemLevel >= ${level}`,
        ...STYLE[tier],
        "",
      ].join("\n"),
    )
    .join("\n");
}
