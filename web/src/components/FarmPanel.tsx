import { useMemo } from "react";
import { loadFarming, type Get } from "../data/load.ts";
import { useLoad } from "../data/use-load.ts";
import { rankMechanics, type FarmItem, type Mechanic } from "../domain/farming.ts";
import { formatChange, formatNumber } from "../domain/format.ts";
import { changeClass } from "./Detail.tsx";
import { HowPricesLink } from "./HowPrices.tsx";
import { ItemIcon } from "./ItemIcon.tsx";
import { reasonText } from "./Trust.tsx";

/**
 * "What to farm now": the map mechanics ranked by the Divine their loot traded in 24 hours.
 * Loads its own file, after the prices. Whatever goes wrong, it shows nothing and the page goes on.
 * Remount it (key) when the league changes.
 */
export function FarmPanel({ league, get }: { league: string; get: Get }) {
  const farming = useLoad(`${league}#farming`, () => loadFarming(get, league));
  const mechanics = useMemo(() => (farming.status === "ready" ? rankMechanics(farming.data) : []), [farming]);
  if (mechanics.length === 0) return null;

  return (
    <section className="farm" aria-labelledby="farm-title">
      <h2 id="farm-title">What to farm now</h2>
      <p className="muted">
        Ranked by Divine traded in the last 24 hours, not profit per hour: <HowPricesLink className="inline">how this is worked out</HowPricesLink>.
      </p>
      {/* On a phone the cards are a strip that scrolls sideways, so it takes keyboard focus. */}
      <ol tabIndex={0} aria-label="Mechanics, best first">
        {mechanics.map((m) => (
          <MechanicRow key={m.name} mechanic={m} />
        ))}
      </ol>
    </section>
  );
}

function MechanicRow({ mechanic: m }: { mechanic: Mechanic }) {
  return (
    <li>
      <h3>{m.name}</h3>
      {/* The number is in the line below, so screen readers skip the bar. */}
      <div className="farm-bar" title={`${m.ofFirst < 1 ? "Under 1" : Math.round(m.ofFirst)}% of the first mechanic's traded value`} aria-hidden>
        <div style={{ width: `${m.ofFirst}%` }} />
      </div>
      <p className="farm-stats">
        <span>
          <strong>{formatNumber(m.traded)}</strong> Divine in 24h
        </span>
        <span className={changeClass(m.change)}>{formatChange(m.change)} in 7 days</span>
        <span title="Share of the mechanic's traded value that comes from its top item. A high share means luck decides the income.">
          top item {Math.round(m.topShare)}%
        </span>
      </p>
      <ul>
        {m.items.map((item) => (
          <ItemRow key={item.name} item={item} />
        ))}
      </ul>
    </li>
  );
}

function ItemRow({ item }: { item: FarmItem }) {
  return (
    <li>
      <span className="farm-name">
        <ItemIcon id={item.id} size={20} />
        {item.name}
      </span>
      <span>{item.price === null ? "—" : `${formatNumber(item.price)} Divine`}</span>
      <span className={changeClass(item.change)}>{formatChange(item.change)}</span>
      {item.reasons.length > 0 && (
        <HowPricesLink className="badge">⚠ Low confidence: {item.reasons.map((r) => reasonText(r)).join(", ")}</HowPricesLink>
      )}
    </li>
  );
}
