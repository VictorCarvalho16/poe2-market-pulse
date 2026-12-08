import type { Market } from "../shared/market.ts";
import type { HourPrice } from "./types.ts";

export const EXALTED = "Metadata/Items/Currency/CurrencyAddModToRare";
export const DIVINE = "Metadata/Items/Currency/CurrencyModValues";
export const LOW_CONFIDENCE_BELOW_EX = 100;

export type PricedHour = { divineRate: number | null; prices: Map<string, HourPrice> };

/** Prices every currency from the markets of ONE league in ONE hour. */
export function priceHour(markets: Market[]): PricedHour {
  const prices = new Map<string, HourPrice>([[EXALTED, { priceEx: 1, lowEx: 1, highEx: 1, volumeEx: null }]]);

  const base = markets.find((m) => m.market_pair.includes(DIVINE) && m.market_pair.includes(EXALTED));
  const divine = base && priceAgainst(base, DIVINE, EXALTED, 1);
  if (divine) prices.set(DIVINE, divine);
  const divineRate = divine?.priceEx ?? null;

  const quotes = [
    { id: EXALTED, inExalted: 1 },
    { id: DIVINE, inExalted: divineRate },
  ];

  for (const market of markets) {
    for (const quote of quotes) {
      if (quote.inExalted === null || !market.market_pair.includes(quote.id)) continue;
      const currency = market.market_pair.find((id) => id !== quote.id);
      if (currency === undefined || currency === EXALTED || currency === DIVINE) continue;

      const candidate = priceAgainst(market, currency, quote.id, quote.inExalted);
      if (candidate && (candidate.volumeEx ?? 0) > (prices.get(currency)?.volumeEx ?? 0)) {
        prices.set(currency, candidate);
      }
    }
  }

  return { divineRate, prices };
}

/** Price of `currency` in one market. `quoteInExalted` converts the quote side. Null without trade. */
function priceAgainst(market: Market, currency: string, quote: string, quoteInExalted: number): HourPrice | null {
  const sold = market.volume_traded[currency];
  const paid = market.volume_traded[quote];
  if (!(sold > 0 && paid > 0)) return null;

  // The ratio field names do not follow price order, so sort after converting.
  const range = [market.lowest_ratio, market.highest_ratio]
    .filter((ratio) => ratio[currency] > 0 && ratio[quote] > 0)
    .map((ratio) => (ratio[quote] / ratio[currency]) * quoteInExalted);

  return {
    priceEx: (paid / sold) * quoteInExalted,
    lowEx: range.length ? Math.min(...range) : null,
    highEx: range.length ? Math.max(...range) : null,
    volumeEx: paid * quoteInExalted,
  };
}
