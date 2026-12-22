// Spreads to work with buy and sell orders, found in the published pairs (spec 11).
// The hourly data shows where trades happen and how far apart, not orders to take now,
// so a spread pays only when both of the player's orders fill.

import { DIVINE, EXALTED } from "../../../src/pricing/hour.ts";
import type { PairSeries, PairsFile } from "../../../src/pricing/types.ts";
import { formatNumber } from "./format.ts";
import { MAX_DRIFT, MIN_MARGIN, MIN_VOLUME_DIV, PLAY_HOURS, SIZE_CAP_SHARE, STRAY_RATIO } from "./rules.ts";

export const CHAOS = "Metadata/Items/Currency/CurrencyRerollRare";

export type Balances = { chaos: number; exalted: number; divine: number };
export type PlaySettings = { balances: Balances; /** Gold fee per order, in % of the trade. */ feePct: number | null };

/** The quote currencies, with their balance field. */
export const CORES: [id: string, balance: keyof Balances][] = [
  [CHAOS, "chaos"],
  [EXALTED, "exalted"],
  [DIVINE, "divine"],
];

export type Order = {
  side: "buy" | "sell";
  /** Units of the quote per unit of the item. */
  price: number;
  text: string;
};

export type Spread = {
  item: string;
  /** Chaos, Exalted or Divine. */
  quote: string;
  /** Medians over the play hours, in quote per item. */
  mid: number;
  low: number;
  high: number;
  spread: number;
  spreadAfterFee: number;
  /** How far the hourly average moved over the play hours. */
  drift: number;
  /** Median value traded per hour, in the quote and in Exalted. */
  volumeQuote: number;
  volumeEx: number;
  /** Units of the quote to put in the buy order; null without balances. */
  size: number | null;
  gain: number | null;
  gainEx: number | null;
  orders: [Order, Order];
  /** False when the item's name is derived. */
  reviewed: boolean;
};

export function findSpreads(file: PairsFile, settings: PlaySettings): Spread[] {
  const from = file.hours.length - PLAY_HOURS;
  if (from < 0) return [];
  const window = <T>(values: T[]) => values.slice(from, file.hours.length);
  const byKey = new Map(file.pairs.map((p) => [`${p.a}|${p.b}`, p]));
  const pairOf = (x: string, y: string) => byKey.get(`${x}|${y}`) ?? byKey.get(`${y}|${x}`);

  /** Median price of one core in another, from the hours it traded in. */
  const coreMid = (item: string, quote: string) => {
    const pair = pairOf(item, quote);
    const rates = pair ? window(inQuote(pair, item).rate).filter((r) => r !== null) : [];
    return rates.length ? median(rates) : undefined;
  };
  const divineEx = coreMid(DIVINE, EXALTED);
  if (divineEx === undefined) return [];
  const priceEx: Record<string, number | undefined> = { [EXALTED]: 1, [DIVINE]: divineEx, [CHAOS]: coreMid(CHAOS, EXALTED) };

  const fee = (settings.feePct ?? 0) / 100;
  const balanceOf = (quote: string) => settings.balances[CORES.find(([id]) => id === quote)![1]];
  const hasBalances = CORES.some(([, field]) => settings.balances[field] > 0);
  const name = (id: string) => file.names[id]?.name ?? id;

  const spreads: Spread[] = [];
  for (const pair of file.pairs) {
    const quote = quoteOf(pair, priceEx);
    if (quote === null) continue;
    const item = pair.a === quote ? pair.b : pair.a;
    const quoteEx = priceEx[quote]!;
    if (hasBalances && !(balanceOf(quote) > 0)) continue;

    const view = inQuote(pair, item);
    const rates = window(view.rate);
    const lows = window(view.low);
    const highs = window(view.high);
    const volumes = window(pair.volumeEx);
    if (![rates, lows, highs, volumes].every((values) => values.every((v) => v !== null && v > 0))) continue;
    const [r, l, h, v] = [rates, lows, highs, volumes] as number[][];

    const volumeEx = median(v);
    if (volumeEx < MIN_VOLUME_DIV * divineEx) continue;
    if (!((pair.stockA.at(-1) ?? 0) > 0 && (pair.stockB.at(-1) ?? 0) > 0)) continue;

    const mid = median(r);
    const low = median(l);
    const high = median(h);
    if (low < mid / STRAY_RATIO || high > mid * STRAY_RATIO) continue;
    const drift = Math.max(...r) / Math.min(...r) - 1;
    if (drift > MAX_DRIFT) continue;

    const spread = high / low - 1;
    const spreadAfterFee = spread - 2 * fee;
    if (spreadAfterFee < MIN_MARGIN) continue;

    const volumeQuote = volumeEx / quoteEx;
    // Whole items at the low price: an order cannot buy part of an omen.
    const size = hasBalances ? Math.floor(Math.min(balanceOf(quote), SIZE_CAP_SHARE * volumeQuote) / low) * low : null;
    if (size === 0) continue;
    const gain = size === null ? null : size * spreadAfterFee;
    const [x, q] = [name(item), name(quote)];

    spreads.push({
      item,
      quote,
      mid,
      low,
      high,
      spread,
      spreadAfterFee,
      drift,
      volumeQuote,
      volumeEx,
      size,
      gain,
      gainEx: gain === null ? null : gain * quoteEx,
      orders: [
        {
          side: "buy",
          price: low,
          text: low >= 1 ? `Buy order: pay at most ${formatNumber(low)} ${q} for 1 ${x}` : `Buy order: get at least ${formatNumber(1 / low)} ${x} for 1 ${q}`,
        },
        {
          side: "sell",
          price: high,
          text: high >= 1 ? `Sell order: ask at least ${formatNumber(high)} ${q} for 1 ${x}` : `Sell order: give at most ${formatNumber(1 / high)} ${x} for 1 ${q}`,
        },
      ],
      reviewed: file.names[item]?.reviewed ?? false,
    });
  }

  return hasBalances ? spreads.sort((p, q) => q.gainEx! - p.gainEx!) : spreads.sort((p, q) => q.spread - p.spread);
}

/** The core side of a pair; with two cores, the one worth more. Null when neither side is a core. */
function quoteOf(pair: PairSeries, priceEx: Record<string, number | undefined>): string | null {
  const cores = [pair.a, pair.b].filter((id) => CORES.some(([core]) => core === id));
  if (cores.length === 1) return priceEx[cores[0]] === undefined ? null : cores[0];
  if (cores.length === 2) {
    const [pa, pb] = cores.map((id) => priceEx[id]);
    return pa === undefined || pb === undefined ? null : pa >= pb ? pair.a : pair.b;
  }
  return null;
}

/** Hourly prices in quote per `item`, whichever way round the pair is stored. */
function inQuote(pair: PairSeries, item: string): { rate: (number | null)[]; low: (number | null)[]; high: (number | null)[] } {
  if (pair.a === item) return pair;
  const flip = (v: number | null) => (v === null || v <= 0 ? null : 1 / v);
  return { rate: pair.rate.map(flip), low: pair.high.map(flip), high: pair.low.map(flip) };
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}
