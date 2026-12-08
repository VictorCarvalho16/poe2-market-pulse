// Shapes of the currency exchange response, shared by collection and pricing.

export type Market = {
  league: string;
  market_id: string;
  market_pair: [string, string];
  volume_traded: Record<string, number>;
  lowest_stock: Record<string, number>;
  highest_stock: Record<string, number>;
  lowest_ratio: Record<string, number>;
  highest_ratio: Record<string, number>;
};

export type ExchangeResponse = { next_change_id: number; markets: Market[] };
