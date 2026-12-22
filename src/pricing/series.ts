// Lines up the priced hours of one league into one array per value.

import type { Market } from "../shared/market.ts";
import { HOUR_SECONDS } from "../shared/time.ts";
import { EXALTED, largerMarket, LOW_CONFIDENCE_BELOW_DIV, MARKET_DAYS, quoteHour, type Quotes } from "./hour.ts";
import type { CurrencySeries, HourPrice, LeaguePrices } from "./types.ts";

/** `marketsByHour` has this league's markets; an hour that is absent stays empty. */
export function buildSeries(hours: number[], marketsByHour: Map<number, Market[]>, updatedAt: string): LeaguePrices<CurrencySeries> {
  const quoted = hours.map((id) => {
    const markets = marketsByHour.get(id);
    return markets ? quoteHour(markets) : null;
  });
  const newest = Math.max(...marketsByHour.keys());
  const isRecent = hours.map((id) => id > newest - MARKET_DAYS * 24 * HOUR_SECONDS);

  const series = (id: string, values: (HourPrice | undefined)[], quotes: (Quotes | undefined)[]): CurrencySeries => ({
    id,
    priceEx: values.map((v) => v?.priceEx ?? null),
    volumeEx: values.map((v) => v?.volumeEx ?? null),
    tradedEx: quotes.map((quote) => (quote ? tradedIn(quote) : null)),
  });
  const exalted = series(EXALTED, quoted.map((hour) => (hour ? { priceEx: 1, volumeEx: null } : undefined)), hours.map(() => undefined));
  const ids = new Set(quoted.flatMap((hour) => (hour ? [...hour.quotes.keys()] : [])));
  const others = [...ids].map((id) => {
    const quotes = quoted.map((hour) => hour?.quotes.get(id));
    return series(id, inOneMarket(quotes, isRecent), quotes);
  });

  return {
    updatedAt,
    lowConfidenceBelowDiv: LOW_CONFIDENCE_BELOW_DIV,
    hours,
    divineRate: quoted.map((hour) => hour?.divineRate ?? null),
    currencies: [exalted, ...others].sort((a, b) => (a.id < b.id ? -1 : 1)),
  };
}

/**
 * One currency's prices, all from the same market. The two markets pay different prices,
 * so choosing hour by hour would show jumps that never happened (UC-03.13).
 */
function inOneMarket(quotes: (Quotes | undefined)[], isRecent: boolean[]): (HourPrice | undefined)[] {
  const traded = (list: (Quotes | undefined)[]) => list.filter((quote) => quote !== undefined);
  const recent = traded(quotes.filter((_, i) => isRecent[i]));
  const market = largerMarket(recent.length > 0 ? recent : traded(quotes));
  return quotes.map((quote) => quote?.[market]);
}

/** Value traded in both markets of one hour, in Exalted. */
function tradedIn(quote: Quotes): number {
  return Object.values(quote).reduce((sum, price) => sum + (price.volumeEx ?? 0), 0);
}
