// What pricing publishes. The web page depends only on these shapes.

export type HourPrice = {
  priceEx: number;
  /** Value traded in the source market, in Exalted. Null for Exalted itself. */
  volumeEx: number | null;
};

export type CurrencySeries = {
  id: string;
  priceEx: (number | null)[];
  volumeEx: (number | null)[];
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
