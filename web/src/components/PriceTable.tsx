import { formatChange, formatNumber } from "../domain/format.ts";
import type { Row, SortDirection, SortKey } from "../domain/rows.ts";
import { trendPath } from "../domain/trend.ts";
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
  favourites: Set<string>;
  onFavourite: (slug: string) => void;
};

const COLUMNS: { key: SortKey; title: string; className?: string; tip?: string }[] = [
  { key: "name", title: "Currency" },
  { key: "price", title: "Price" },
  { key: "change", title: "24h" },
  { key: "low", title: "24h low–high", className: "wide range", tip: "Lowest and highest hourly price in the last 24 hours, not single trades" },
  { key: "volume", title: "24h volume", className: "wide" },
];

const TREND = { width: 80, height: 20 };

export function PriceTable({ rows, selected, sort, onSort, onSelect, favourites, onFavourite }: Props) {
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
          <th className="wide">
            <span className="column-title">7 days</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.id} className={row.slug === selected ? "selected" : undefined} onClick={() => onSelect(row.slug)}>
            <th scope="row">
              <button
                className="star"
                aria-pressed={favourites.has(row.slug)}
                aria-label={`Favourite: ${row.name}`}
                title={favourites.has(row.slug) ? "Unpin" : "Pin to the top"}
                onClick={(e) => {
                  e.stopPropagation(); // pinning is not selecting
                  onFavourite(row.slug);
                }}
              >
                {favourites.has(row.slug) ? "★" : "☆"}
              </button>
              <button aria-pressed={row.slug === selected}>{row.name}</button>
              <Trust row={row} />
            </th>
            <td>{formatNumber(row.price)}</td>
            <td className={changeClass(row.change)}>{formatChange(row.change)}</td>
            <td className="wide range">
              {formatNumber(row.low)} – {formatNumber(row.high)}
            </td>
            <td className="wide">{formatNumber(row.volume)}</td>
            <td className="wide trend">
              <svg width={TREND.width} height={TREND.height} viewBox={`-1 -1 ${TREND.width + 2} ${TREND.height + 2}`} aria-hidden>
                <path d={trendPath(row.trend, TREND.width, TREND.height)} />
              </svg>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
