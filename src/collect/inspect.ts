// Summarises one hour of markets, to look at the data without storing it.

import type { Market } from "../shared/market.ts";

export type HourSummary = {
  markets: number;
  byLeague: Record<string, number>;
  topByVolume: { marketId: string; volume: number }[];
};

export function summariseHour(markets: Market[], top = 5): HourSummary {
  const byLeague: Record<string, number> = {};
  for (const m of markets) byLeague[m.league] = (byLeague[m.league] ?? 0) + 1;

  const topByVolume = markets
    .map((m) => ({ marketId: m.market_id, volume: Object.values(m.volume_traded).reduce((a, b) => a + b, 0) }))
    .sort((a, b) => b.volume - a.volume)
    .slice(0, top);

  return { markets: markets.length, byLeague, topByVolume };
}
