import { useMemo } from "react";
import type { LeaguePrices } from "../../../src/pricing/types.ts";
import { formatChange, formatNumber } from "../domain/format.ts";
import { inUnit, type Row, type Unit } from "../domain/rows.ts";
import { ratesFor } from "../domain/units.ts";
import { lastHours, RANGES, type Range } from "../domain/view.ts";
import { Chart } from "./Chart.tsx";
import { ItemIcon } from "./ItemIcon.tsx";
import { Toggle } from "./Toggle.tsx";
import { Trust } from "./Trust.tsx";

type Props = { row: Row; prices: LeaguePrices; unit: Unit; unitName: string; range: Range; onRange: (range: Range) => void };

export function Detail({ row, prices, unit, unitName, range, onRange }: Props) {
  const [hours, values] = useMemo(() => {
    const series = prices.currencies.find((c) => c.id === row.id)!;
    return lastHours(prices.hours, inUnit(series.priceEx, ratesFor(prices, unit), unit), range);
  }, [prices, row.id, unit, range]);

  const traded = values.filter((v) => v !== null);

  return (
    <section className="detail" aria-label={`${row.name} history`}>
      <header>
        <h2>
          <ItemIcon id={row.id} size={32} />
          {row.name}
        </h2>
        <Toggle label="Chart range" value={range} options={RANGES.map((r) => [r, r])} onChange={onRange} />
      </header>
      <p className="price" data-priced>
        <strong>{formatNumber(row.price)}</strong> {unitName}
        <span className={changeClass(row.change)}>{formatChange(row.change)} in 24h</span>
        <Trust row={row} />
      </p>
      {traded.length > 0 ? (
        <>
          <Chart hours={hours} values={values} label={unitName} />
          <p className="muted">
            Over {range}: low {formatNumber(Math.min(...traded))}, high {formatNumber(Math.max(...traded))}. Gaps are
            hours without trades.
          </p>
        </>
      ) : (
        <p className="muted">No trades in the last {range}.</p>
      )}
      <p className="muted">
        24h low–high {formatNumber(row.low)} – {formatNumber(row.high)} · 24h volume {formatNumber(row.volume)} {unitName}
      </p>
    </section>
  );
}

export function changeClass(change: number | null): string {
  if (change === null || Math.abs(change) < 0.05) return "change";
  return change > 0 ? "change up" : "change down";
}
