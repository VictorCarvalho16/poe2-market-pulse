import { useMemo } from "react";
import type { LeaguePrices } from "../../../src/pricing/types.ts";
import { formatChange } from "../domain/format.ts";
import { findMovers } from "../domain/movers.ts";
import type { Row, Unit } from "../domain/rows.ts";
import { MOVER_MIN_CHANGE } from "../domain/rules.ts";
import { changeClass } from "./Detail.tsx";
import { HowPricesLink } from "./HowPrices.tsx";
import { ItemIcon } from "./ItemIcon.tsx";

type Props = { prices: LeaguePrices; unit: Unit; unitName: string; onSelect: (slug: string) => void };

/** "What moved in 24h" (spec 14): the largest trusted rises and falls. Shows nothing when there are none. */
export function MoversPanel({ prices, unit, unitName, onSelect }: Props) {
  const { up, down } = useMemo(() => findMovers(prices, unit), [prices, unit]);
  if (up.length + down.length === 0) return null;

  return (
    <section className="movers" aria-labelledby="movers-title">
      <h2 id="movers-title">What moved in 24h</h2>
      <p className="muted">
        Priced in {unitName}, <HowPricesLink className="inline">well-traded currencies only</HowPricesLink>.
      </p>
      <div className="movers-lists">
        <MoverList title="Rose" rows={up} onSelect={onSelect} />
        <MoverList title="Fell" rows={down} onSelect={onSelect} />
      </div>
    </section>
  );
}

function MoverList({ title, rows, onSelect }: { title: string; rows: Row[]; onSelect: (slug: string) => void }) {
  return (
    <div>
      <h3>{title}</h3>
      {rows.length === 0 && <p className="muted">Nothing by {MOVER_MIN_CHANGE}% or more.</p>}
      <ul>
        {rows.map((row) => (
          <li key={row.id}>
            <button onClick={() => onSelect(row.slug)}>
              <span>
                <ItemIcon id={row.id} size={24} />
                {row.name}
              </span>
              <span data-priced className={changeClass(row.change)}>{formatChange(row.change)}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
