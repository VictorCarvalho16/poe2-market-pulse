import type { Market } from "../shared/market.ts";
import type { HourPrice } from "./types.ts";

export const EXALTED = "Metadata/Items/Currency/CurrencyAddModToRare";
export const DIVINE = "Metadata/Items/Currency/CurrencyModValues";
/** Traded value, in Divine, below which the page calls a price doubtful (spec 06). */
export const LOW_CONFIDENCE_BELOW_DIV = 1;

export type PricedHour = { divineRate: number | null; prices: Map<string, HourPrice> };

/** Prices every currency from the markets of ONE league in ONE hour. */
export function priceHour(markets: Market[]): PricedHour {
  const prices = new Map<string, HourPrice>([[EXALTED, { priceEx: 1, volumeEx: null }]]);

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

  return {
    priceEx: (paid / sold) * quoteInExalted,
    volumeEx: paid * quoteInExalted,
  };
}
