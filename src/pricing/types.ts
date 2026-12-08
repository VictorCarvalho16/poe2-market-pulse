// What pricing publishes. The web page depends only on these shapes.

export type HourPrice = {
  priceEx: number;
  lowEx: number | null;
  highEx: number | null;
  /** Value traded in the source market, in Exalted. Null for Exalted itself. */
  volumeEx: number | null;
};

export type CurrencySeries = {
  id: string;
  priceEx: (number | null)[];
  lowEx: (number | null)[];
  highEx: (number | null)[];
  volumeEx: (number | null)[];
};

export type LeaguePrices = {
  updatedAt: string;
  lowConfidenceBelowEx: number;
  hours: number[];
  divineRate: (number | null)[];
  currencies: CurrencySeries[];
};

export type LeagueEntry = { slug: string; name: string; markets: number };
