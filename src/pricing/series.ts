// Lines up the priced hours of one league into one array per value.

import type { Market } from "../shared/market.ts";
import { LOW_CONFIDENCE_BELOW_DIV, priceHour } from "./hour.ts";
import type { CurrencySeries, LeaguePrices } from "./types.ts";

/** `marketsByHour` has this league's markets; an hour that is absent stays empty. */
export function buildSeries(hours: number[], marketsByHour: Map<number, Market[]>, updatedAt: string): LeaguePrices<CurrencySeries> {
  const priced = hours.map((id) => {
    const markets = marketsByHour.get(id);
    return markets ? priceHour(markets) : null;
  });
  const ids = [...new Set(priced.flatMap((hour) => (hour ? [...hour.prices.keys()] : [])))].sort();

  return {
    updatedAt,
    lowConfidenceBelowDiv: LOW_CONFIDENCE_BELOW_DIV,
    hours,
    divineRate: priced.map((hour) => hour?.divineRate ?? null),
    currencies: ids.map((id) => {
      const values = priced.map((hour) => hour?.prices.get(id));
      return {
        id,
        priceEx: values.map((v) => v?.priceEx ?? null),
        volumeEx: values.map((v) => v?.volumeEx ?? null),
      };
    }),
  };
}
