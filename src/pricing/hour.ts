import type { Market } from "../shared/market.ts";
import type { HourPrice } from "./types.ts";

export const EXALTED = "Metadata/Items/Currency/CurrencyAddModToRare";
export const DIVINE = "Metadata/Items/Currency/CurrencyModValues";
/** Traded value, in Divine, below which the page calls a price doubtful (spec 06). */
export const LOW_CONFIDENCE_BELOW_DIV = 1;
/** The days, up to the league's newest hour, that choose the market a currency is priced in. */
export const MARKET_DAYS = 7;

export type PricedHour = { divineRate: number | null; prices: Map<string, HourPrice> };

/** The currency on the other side of a market, which prices are first read in. */
export type Quote = typeof EXALTED | typeof DIVINE;
/** What one currency was worth in each of its markets that traded. */
export type Quotes = Partial<Record<Quote, HourPrice>>;
export type QuotedHour = { divineRate: number | null; quotes: Map<string, Quotes> };

/** Reads both markets of every currency, for ONE league in ONE hour. Exalted itself is left out. */
export function quoteHour(markets: Market[]): QuotedHour {
  const quotes = new Map<string, Quotes>();

  const base = markets.find((m) => m.market_pair.includes(DIVINE) && m.market_pair.includes(EXALTED));
  const divine = base && priceAgainst(base, DIVINE, EXALTED, 1);
  if (divine) quotes.set(DIVINE, { [EXALTED]: divine });
  const divineRate = divine?.priceEx ?? null;

  const sides: { id: Quote; inExalted: number | null }[] = [
    { id: EXALTED, inExalted: 1 },
    { id: DIVINE, inExalted: divineRate },
  ];

  for (const market of markets) {
    for (const side of sides) {
      if (side.inExalted === null || !market.market_pair.includes(side.id)) continue;
      const currency = market.market_pair.find((id) => id !== side.id);
      if (currency === undefined || currency === EXALTED || currency === DIVINE) continue;

      const price = priceAgainst(market, currency, side.id, side.inExalted);
      if (price) quotes.set(currency, { ...quotes.get(currency), [side.id]: price });
    }
  }

  return { divineRate, quotes };
}

/** Prices every currency of ONE league from ONE hour alone, each in its larger market. */
export function priceHour(markets: Market[]): PricedHour {
  const { divineRate, quotes } = quoteHour(markets);
  const prices = new Map<string, HourPrice>([[EXALTED, { priceEx: 1, volumeEx: null }]]);
  for (const [id, quote] of quotes) prices.set(id, quote[largerMarket([quote])]!);
  return { divineRate, prices };
}

/**
 * The market in which more units traded over all of `quotes`. Exalted on a tie. Units and not
 * value, because value would favour whichever market pays more.
 */
export function largerMarket(quotes: Quotes[]): Quote {
  const units = (price: HourPrice | undefined) => (price ? (price.volumeEx ?? 0) / price.priceEx : 0);
  const total = (side: Quote) => quotes.reduce((sum, quote) => sum + units(quote[side]), 0);
  return total(DIVINE) > total(EXALTED) ? DIVINE : EXALTED;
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
