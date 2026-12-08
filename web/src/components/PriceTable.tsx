import { formatChange, formatNumber } from "../domain/format.ts";
import type { Row, SortDirection, SortKey } from "../domain/rows.ts";
import { changeClass } from "./Detail.tsx";
import { HowPricesLink } from "./HowPrices.tsx";
import { Trust } from "./Trust.tsx";

export type Sort = { key: SortKey; direction: SortDirection } | null;

type Props = {
  rows: Row[];
  selected: string | undefined;
  sort: Sort;
  onSort: (key: SortKey) => void;
  onSelect: (slug: string) => void;
};

const COLUMNS: { key: SortKey; title: string; className?: string; tip?: string }[] = [
  { key: "name", title: "Currency" },
  { key: "price", title: "Price" },
  { key: "change", title: "24h" },
  { key: "low", title: "24h low–high", className: "wide", tip: "Lowest and highest hourly price in the last 24 hours, not single trades" },
  { key: "volume", title: "24h volume", className: "wide" },
];

export function PriceTable({ rows, selected, sort, onSort, onSelect }: Props) {
  return (
    <table>
      <thead>
        <tr>
          {COLUMNS.map(({ key, title, className, tip }) => {
            const active = sort?.key === key ? sort.direction : null;
            return (
              <th key={key} className={className} aria-sort={active === "asc" ? "ascending" : active ? "descending" : "none"}>
                <button onClick={() => onSort(key)}>
                  {title}
                  <span aria-hidden>{active === "asc" ? " ↑" : active ? " ↓" : ""}</span>
                </button>
                {tip && (
                  <HowPricesLink className="tip" tip={tip}>
                    ⓘ
                  </HowPricesLink>
                )}
              </th>
            );
          })}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.id} className={row.slug === selected ? "selected" : undefined} onClick={() => onSelect(row.slug)}>
            <th scope="row">
              <button aria-pressed={row.slug === selected}>{row.name}</button>
              <Trust row={row} />
            </th>
            <td>{formatNumber(row.price)}</td>
            <td className={changeClass(row.change)}>{formatChange(row.change)}</td>
            <td className="wide">
              {formatNumber(row.low)} – {formatNumber(row.high)}
            </td>
            <td className="wide">{formatNumber(row.volume)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
