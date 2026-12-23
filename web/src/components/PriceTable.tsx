import { Fragment, type CSSProperties, type ReactNode } from "react";
import { formatChange, formatNumber } from "../domain/format.ts";
import type { Row, SortDirection, SortKey } from "../domain/rows.ts";
import { trendPath } from "../domain/trend.ts";
import { changeClass } from "./Detail.tsx";
import { HowPricesLink } from "./HowPrices.tsx";
import { ItemIcon } from "./ItemIcon.tsx";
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
  /** Shown under the selected row; null while closed. Undefined when the chart sits outside the table. */
  detail?: ReactNode;
};

const COLUMNS: { key: SortKey; title: string; className?: string; tip?: string }[] = [
  { key: "name", title: "Currency" },
  { key: "price", title: "Price" },
  { key: "change", title: "24h" },
  { key: "low", title: "24h low–high", className: "wide range", tip: "Lowest and highest hourly price in the last 24 hours, not single trades" },
  { key: "volume", title: "24h volume", className: "wide" },
];

const TREND = { width: 80, height: 20 };

export function PriceTable({ rows, selected, sort, onSort, onSelect, favourites, onFavourite, detail }: Props) {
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
        {rows.map((row) => {
          const title = (
            <>
              <ItemIcon id={row.id} size={24} />
              {row.name}
            </>
          );
          return (
            <Fragment key={row.id}>
              <tr
                className={row.slug === selected ? "selected" : undefined}
                style={{ "--row": `row-${row.slug}` } as CSSProperties}
                onClick={() => onSelect(row.slug)}
              >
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
                  {detail === undefined ? (
                    <button aria-pressed={row.slug === selected}>{title}</button>
                  ) : (
                    <button aria-expanded={row.slug === selected && detail !== null}>{title}</button>
                  )}
                  <Trust row={row} />
                </th>
                <td data-priced>{formatNumber(row.price)}</td>
                <td data-priced className={changeClass(row.change)}>{formatChange(row.change)}</td>
                <td data-priced className="wide range">
                  {formatNumber(row.low)} – {formatNumber(row.high)}
                </td>
                <td data-priced className="wide">{formatNumber(row.volume)}</td>
                <td className="wide trend">
                  <svg width={TREND.width} height={TREND.height} viewBox={`-1 -1 ${TREND.width + 2} ${TREND.height + 2}`} aria-hidden>
                    <path d={trendPath(row.trend, TREND.width, TREND.height)} />
                  </svg>
                </td>
              </tr>
              {row.slug === selected && detail && (
                <tr className="detail-row">
                  {/* The three columns a phone shows. */}
                  <td colSpan={3}>{detail}</td>
                </tr>
              )}
            </Fragment>
          );
        })}
      </tbody>
    </table>
  );
}
