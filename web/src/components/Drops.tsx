// The Drops tab (specs 11 to 13): what is worth picking up today, and the hand-written bases.

import { useMemo, useState } from "react";
import type { ItemsFile, LeaguePrices, PublishedBase } from "../../../src/pricing/types.ts";
import { loadBases, loadItems, MissingData, type Get } from "../data/load.ts";
import { useLoad } from "../data/use-load.ts";
import { filterBlock } from "../domain/bases.ts";
import { convert } from "../domain/convert.ts";
import { dropFilterBlock, findDrops, loadDropMin, saveDropMin } from "../domain/drops.ts";
import type { KeyValueStore } from "../domain/favourites.ts";
import { formatNumber } from "../domain/format.ts";
import type { Unit } from "../domain/rows.ts";
import { MIN_DROP_UNITS_PER_HOUR } from "../domain/rules.ts";
import { EXALTED_UNIT } from "../domain/units.ts";
import { ItemIcon } from "./ItemIcon.tsx";
import { Failure, Loading, NoData } from "./Status.tsx";

/** The table is a priority list: the top of it is what matters. */
const DROPS_SHOWN = 30;

type Props = { get: Get; league: string; prices: LeaguePrices; unit: Unit; unitName: string; store: KeyValueStore | null };

export function Drops({ get, league, prices, unit, unitName, store }: Props) {
  const [attempt, setAttempt] = useState(0);
  const items = useLoad(`${league}#items#${attempt}`, () => loadItems(get, league));
  const bases = useLoad(`bases#${attempt}`, () => loadBases(get));

  return (
    <>
      {items.status === "loading" && <Loading />}
      {items.status === "failed" &&
        (items.error instanceof MissingData ? (
          <NoData title="No drops yet" />
        ) : (
          <Failure error={items.error} onRetry={() => setAttempt((n) => n + 1)} />
        ))}
      {items.status === "ready" && <DropList items={items.data} prices={prices} unit={unit} unitName={unitName} store={store} />}
      {bases.status === "ready" && <Bases bases={bases.data} />}
    </>
  );
}

function DropList({ items, prices, unit, unitName, store }: { items: ItemsFile; prices: LeaguePrices; unit: Unit; unitName: string; store: KeyValueStore | null }) {
  const [minEx, setMinEx] = useState(() => loadDropMin(store));
  const [copied, setCopied] = useState(false);
  const drops = useMemo(() => findDrops(items, minEx), [items, minEx]);
  const divineEx = useMemo(() => {
    const rates = items.divineRate.filter((r): r is number => r !== null).slice(-3).sort((a, b) => a - b);
    return rates.length ? rates[rates.length >> 1] : Infinity;
  }, [items]);
  const text = dropFilterBlock(drops, divineEx, minEx);
  const waiting = drops.filter((d) => !d.reviewed).length;
  const inUnit = (ex: number) => (unit === EXALTED_UNIT ? ex : convert(prices, ex, EXALTED_UNIT, unit)?.value ?? null);

  return (
    <section className="how" aria-label="Drops worth picking up">
      <h2>Drops worth picking up</h2>
      <p className="drop-min">
        <label>
          Worth at least
          <input
            type="number"
            inputMode="decimal"
            min="0"
            step="any"
            value={minEx}
            onChange={(e) => {
              const value = Number(e.target.value);
              if (!(value > 0)) return;
              setMinEx(value);
              saveDropMin(store, value);
              setCopied(false);
            }}
          />
          Exalted Orb
        </label>
        <span className="muted">and sold {MIN_DROP_UNITS_PER_HOUR}+ an hour</span>
      </p>
      {drops.length === 0 ? (
        <p className="muted">Nothing worth that much trades steadily right now.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Item</th>
              <th>Price ({unitName})</th>
              <th>Sold per hour</th>
            </tr>
          </thead>
          <tbody>
            {drops.slice(0, DROPS_SHOWN).map((d) => (
              <tr key={d.id}>
                <th>
                  <span className="named">
                    <ItemIcon id={d.id} size={24} />
                    {d.name}
                  </span>
                  {!d.reviewed && <span className="badge" title="Derived from the game's internal id; it may differ from the in-game name">name not reviewed</span>}
                </th>
                <td data-priced>{formatNumber(inUnit(d.priceEx))}</td>
                <td>{formatNumber(Math.round(d.unitsPerHour))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {drops.length > DROPS_SHOWN && <p className="muted">Showing the {DROPS_SHOWN} most valuable of {drops.length}.</p>}
      <p>
        <button
          type="button"
          disabled={!text}
          onClick={() =>
            navigator.clipboard?.writeText(text).then(
              () => setCopied(true),
              () => setCopied(false),
            )
          }
        >
          Copy loot filter block
        </button>{" "}
        <span aria-live="polite" className="muted">
          {copied ? "Copied. Paste it near the top of your filter." : waiting > 0 ? `${waiting} listed items wait for a reviewed name in src/catalog/names.json and are not in the block.` : ""}
        </span>
      </p>
      {text && (
        <details>
          <summary className="muted">Show the block</summary>
          <pre>{text}</pre>
        </details>
      )}
    </section>
  );
}

function Bases({ bases }: { bases: PublishedBase[] }) {
  const [copied, setCopied] = useState(false);
  if (bases.length === 0) return null;
  const text = filterBlock(bases);
  return (
    <section className="how" aria-label="Bases to pick up">
      <h2>Bases to pick up</h2>
      <table>
        <thead>
          <tr>
            <th>Base</th>
            <th>Slot</th>
            <th>Item level</th>
            <th>Tier</th>
          </tr>
        </thead>
        <tbody>
          {bases.map((b) => (
            <tr key={b.base} title={b.note}>
              <th>{b.base}</th>
              <td>{b.slot}</td>
              <td>{b.minItemLevel}+</td>
              <td>{b.tier}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>
        <button
          type="button"
          onClick={() =>
            navigator.clipboard?.writeText(text).then(
              () => setCopied(true),
              () => setCopied(false),
            )
          }
        >
          Copy loot filter block
        </button>{" "}
        <span aria-live="polite" className="muted">
          {copied ? "Copied. Paste it near the top of your filter." : "Checked by hand, without live prices."}
        </span>
      </p>
      <details>
        <summary className="muted">Show the block</summary>
        <pre>{text}</pre>
      </details>
    </section>
  );
}
