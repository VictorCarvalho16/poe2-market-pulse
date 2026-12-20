// The Plays tab (spec 09): spreads to work with orders, sized to what the player holds, and bases worth keeping.

import { useMemo, useState } from "react";
import type { ItemsFile, LeaguePrices, PairsFile, PublishedBase } from "../../../src/pricing/types.ts";
import { loadBases, loadItems, loadPairs, MissingData, type Get } from "../data/load.ts";
import { useLoad } from "../data/use-load.ts";
import { filterBlock } from "../domain/bases.ts";
import { dropFilterBlock, findDrops, loadDropMin, saveDropMin } from "../domain/drops.ts";
import { convert } from "../domain/convert.ts";
import type { KeyValueStore } from "../domain/favourites.ts";
import { formatNumber } from "../domain/format.ts";
import { loadPlaySettings, savePlaySettings } from "../domain/play-settings.ts";
import { CORES, findSpreads, type Balances, type PlaySettings, type Spread } from "../domain/plays.ts";
import { MIN_DROP_UNITS_PER_HOUR, MIN_MARGIN, PLAY_HOURS } from "../domain/rules.ts";
import { EXALTED_UNIT } from "../domain/units.ts";
import type { Unit } from "../domain/rows.ts";
import { Failure, Loading } from "./Status.tsx";

/** More would not fit a second screen; the list is ordered best first. */
const SHOWN = 15;
/** The drops table is a priority list: the top of it is what matters. */
const DROPS_SHOWN = 30;

type Props = { get: Get; league: string; prices: LeaguePrices; unit: Unit; unitName: string; store: KeyValueStore | null };

export function Plays({ get, league, prices, unit, unitName, store }: Props) {
  const [attempt, setAttempt] = useState(0);
  const pairs = useLoad(`${league}#pairs#${attempt}`, () => loadPairs(get, league));
  const bases = useLoad(`bases#${attempt}`, () => loadBases(get));
  const items = useLoad(`${league}#items#${attempt}`, () => loadItems(get, league));
  const [settings, setSettings] = useState(() => loadPlaySettings(store));
  const update = (next: PlaySettings) => {
    setSettings(next);
    savePlaySettings(store, next);
  };

  return (
    <section aria-label="Plays">
      <Wallet settings={settings} onChange={update} />
      {pairs.status === "loading" && <Loading />}
      {pairs.status === "failed" &&
        (pairs.error instanceof MissingData ? (
          <NoPairs />
        ) : (
          <Failure error={pairs.error} onRetry={() => setAttempt((n) => n + 1)} />
        ))}
      {pairs.status === "ready" && <Spreads file={pairs.data} settings={settings} prices={prices} unit={unit} unitName={unitName} />}
      {items.status === "ready" && <Drops items={items.data} prices={prices} unit={unit} unitName={unitName} store={store} />}
      {bases.status === "ready" && <Bases bases={bases.data} />}
    </section>
  );
}

function Wallet({ settings, onChange }: { settings: PlaySettings; onChange: (s: PlaySettings) => void }) {
  const names: Record<keyof Balances, string> = { chaos: "Chaos", exalted: "Exalted", divine: "Divine" };
  const number = (value: string) => {
    const n = Number(value);
    return Number.isFinite(n) && n > 0 ? n : 0;
  };
  return (
    <form className="converter" aria-label="What you hold" onSubmit={(e) => e.preventDefault()}>
      <span>I hold</span>
      {CORES.map(([, field]) => (
        <label key={field}>
          <input
            type="number"
            inputMode="decimal"
            min="0"
            step="any"
            value={settings.balances[field] || ""}
            placeholder="0"
            onChange={(e) => onChange({ ...settings, balances: { ...settings.balances, [field]: number(e.target.value) } })}
          />
          {names[field]}
        </label>
      ))}
      <label>
        Gold fee per trade
        <input
          type="number"
          inputMode="decimal"
          min="0"
          step="any"
          value={settings.feePct ?? ""}
          placeholder="optional"
          onChange={(e) => onChange({ ...settings, feePct: e.target.value === "" ? null : number(e.target.value) })}
        />
        %
      </label>
    </form>
  );
}

function Spreads({ file, settings, prices, unit, unitName }: { file: PairsFile; settings: PlaySettings; prices: LeaguePrices; unit: Unit; unitName: string }) {
  const spreads = useMemo(() => findSpreads(file, settings), [file, settings]);
  const newest = file.hours.at(-1);
  const hasBalances = CORES.some(([, field]) => settings.balances[field] > 0);
  const name = (id: string) => file.names[id]?.name ?? id;
  const inUnit = (ex: number) => (unit === EXALTED_UNIT ? ex : convert(prices, ex, EXALTED_UNIT, unit)?.value ?? null);

  return (
    <>
      {newest !== undefined && (
        <p className="warning" role="status">
          Based on trades up to {formatTime(newest + 3600)} ({Math.max(0, Math.floor((Date.now() / 1000 - newest - 3600) / 3600))}h ago). A spread pays only
          when both your orders fill. Check the live book in game before placing them.
        </p>
      )}
      {!hasBalances && <p className="muted">Enter what you hold to see how much to put in each order and what you would gain.</p>}
      {spreads.length === 0 ? (
        <p className="status">
          No liquid market has a spread of at least {MIN_MARGIN * 100}%{settings.feePct ? " after the gold fee" : ""} right now.
        </p>
      ) : (
        <ol className="trips">
          {spreads.slice(0, SHOWN).map((s) => (
            <SpreadCard
              key={`${s.item}|${s.quote}`}
              spread={s}
              name={name}
              feePct={settings.feePct}
              gain={s.gainEx === null ? null : inUnit(s.gainEx)}
              unitName={unitName}
            />
          ))}
        </ol>
      )}
    </>
  );
}

function SpreadCard({ spread: s, name, feePct, gain, unitName }: { spread: Spread; name: (id: string) => string; feePct: number | null; gain: number | null; unitName: string }) {
  const percent = (m: number) => `${(m * 100).toFixed(1)}%`;
  const quote = name(s.quote);
  return (
    <li className="trip">
      <header>
        <strong>
          {name(s.item)} <span className="muted">in {quote}</span>
        </strong>
        <span className="up">
          {percent(s.spread)} spread before gold fee{feePct ? `, ${percent(s.spreadAfterFee)} after` : ""}
        </span>
      </header>
      <ol>
        {s.orders.map((o) => (
          <li key={o.side}>{o.text}</li>
        ))}
      </ol>
      {s.size !== null && s.gain !== null && (
        <p>
          Buy <strong>{formatNumber(Math.round(s.size / s.low))}</strong> for <strong>{formatNumber(s.size)}</strong> {quote} in total: about{" "}
          <strong>{formatNumber(s.gain)}</strong> {quote} gained if both orders fill
          {gain !== null && unitName !== quote && <span className="muted"> (≈ {formatNumber(gain)} {unitName})</span>}
        </p>
      )}
      <p className="muted">
        Trades about {formatNumber(s.volumeQuote)} {quote} an hour · average moved {percent(s.drift)} in the last {PLAY_HOURS} hours
      </p>
      {!s.reviewed && <p className="muted">Name not reviewed: derived from the game's internal id, it may differ from the in-game name.</p>}
    </li>
  );
}

function Drops({ items, prices, unit, unitName, store }: { items: ItemsFile; prices: LeaguePrices; unit: Unit; unitName: string; store: KeyValueStore | null }) {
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
                  {d.name}
                  {!d.reviewed && <span className="badge" title="Derived from the game's internal id; it may differ from the in-game name">name not reviewed</span>}
                </th>
                <td>{formatNumber(inUnit(d.priceEx))}</td>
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

function NoPairs() {
  return (
    <div className="status" role="alert">
      <h2>No plays yet</h2>
      <p>Plays update with the prices. Please check back soon.</p>
      {import.meta.env.DEV && (
        <>
          <p className="muted">Development build: bring the data up to date, then reload.</p>
          <pre>npm run refresh</pre>
        </>
      )}
    </div>
  );
}

function formatTime(unixSeconds: number): string {
  return new Date(unixSeconds * 1000).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });
}
