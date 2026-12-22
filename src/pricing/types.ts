// What pricing publishes. The web page depends only on these shapes.

export type HourPrice = {
  priceEx: number;
  /** Value traded in the source market, in Exalted. Null for Exalted itself. */
  volumeEx: number | null;
};

export type CurrencySeries = {
  id: string;
  priceEx: (number | null)[];
  /** Value traded in the market behind the price, in Exalted: what the price rests on. */
  volumeEx: (number | null)[];
  /** Value traded against Exalted and Divine together, in Exalted: how much the currency trades. */
  tradedEx: (number | null)[];
};

export type PublishedSeries = CurrencySeries & { name: string; category: string };

export type LeaguePrices<Series extends CurrencySeries = PublishedSeries> = {
  updatedAt: string;
  /** Below this traded value, in Divine, a price is doubtful. */
  lowConfidenceBelowDiv: number;
  hours: number[];
  divineRate: (number | null)[];
  currencies: Series[];
};

export type LeagueEntry = {
  slug: string;
  name: string;
  /** Markets in the newest stored hour; orders the leagues. */
  markets: number;
  /** Newest hour in which the league had any market. */
  lastTradedHour: number;
};

import type { ItemName } from "../catalog/names.ts";

export type { ItemName };
export type { Base as PublishedBase } from "../catalog/bases.ts";

/** One market of a league, hour by hour, published in pairs.json (spec 11). */
export type PairSeries = {
  a: string;
  b: string;
  /** How many `b` one `a` traded for: volume_traded[b] / volume_traded[a]. Null when it did not trade. */
  rate: (number | null)[];
  /** Lowest and highest price traded in the hour, in `b` per `a`, from lowest_ratio and highest_ratio. */
  low: (number | null)[];
  high: (number | null)[];
  /** lowest_stock of each side: how much was on offer at the thinnest moment of the hour. */
  stockA: (number | null)[];
  stockB: (number | null)[];
  /** Value traded in Exalted, from that hour's price of `b`, or of `a` when `b` has none. */
  volumeEx: (number | null)[];
};

export type PairsFile = {
  updatedAt: string;
  hours: number[];
  names: Record<string, ItemName>;
  pairs: PairSeries[];
};

/** Every priced item, for the drops list (spec 12). */
export type PublishedItem = PublishedSeries & { reviewed: boolean };
export type ItemsFile = LeaguePrices<PublishedItem>;
