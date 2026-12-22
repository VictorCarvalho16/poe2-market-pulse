// The Plays tab (spec 11): spreads to work with orders, sized to what the player holds.

import { useMemo, useState } from "react";
import type { LeaguePrices, PairsFile } from "../../../src/pricing/types.ts";
import { loadPairs, MissingData, type Get } from "../data/load.ts";
import { useLoad } from "../data/use-load.ts";
import { convert } from "../domain/convert.ts";
import type { KeyValueStore } from "../domain/favourites.ts";
import { formatNumber } from "../domain/format.ts";
import { loadPlaySettings, savePlaySettings } from "../domain/play-settings.ts";
import { CORES, findSpreads, type Balances, type PlaySettings, type Spread } from "../domain/plays.ts";
import { MIN_MARGIN, PLAY_HOURS } from "../domain/rules.ts";
import { EXALTED_UNIT } from "../domain/units.ts";
import type { Unit } from "../domain/rows.ts";
import { Failure, Loading, NoData } from "./Status.tsx";
import { useLayout } from "./use-layout.ts";

/** More would not fit a second screen; the list is ordered best first. */
const SHOWN = 15;

type Props = { get: Get; league: string; prices: LeaguePrices; unit: Unit; unitName: string; store: KeyValueStore | null };

export function Plays({ get, league, prices, unit, unitName, store }: Props) {
  const [attempt, setAttempt] = useState(0);
  const pairs = useLoad(`${league}#pairs#${attempt}`, () => loadPairs(get, league));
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
          <NoData title="No plays yet" />
        ) : (
          <Failure error={pairs.error} onRetry={() => setAttempt((n) => n + 1)} />
        ))}
      {pairs.status === "ready" && <Spreads file={pairs.data} settings={settings} prices={prices} unit={unit} unitName={unitName} />}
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
  const phone = useLayout() === "phone";
  const hasBalances = CORES.some(([, field]) => settings.balances[field] > 0);
  const name = (id: string) => file.names[id]?.name ?? id;
  const inUnit = (ex: number) => (unit === EXALTED_UNIT ? ex : convert(prices, ex, EXALTED_UNIT, unit)?.value ?? null);

  return (
    <>
      <p className="muted">
        A spread pays only when both your orders fill. These are past trades: check the live book in game before placing them.
      </p>
      {!hasBalances && <p className="muted">Enter what you hold to see how much to put in each order and what you would gain.</p>}
      {phone && spreads.length > 0 && (
        <p className="muted">The percentage is the spread {settings.feePct ? "after" : "before"} the gold fee. Tap one to see its orders.</p>
      )}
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
  const phone = useLayout() === "phone";
  const percent = (m: number) => `${(m * 100).toFixed(1)}%`;
  const quote = name(s.quote);
  const title = (
    <strong>
      {name(s.item)} <span className="muted">in {quote}</span>
    </strong>
  );
  const details = (
    <>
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
    </>
  );

  // On a phone the list is scanned first and one spread is opened at a time (spec 13).
  if (phone) {
    return (
      <li className="trip">
        <details>
          <summary>
            {title}
            <span className="up">{percent(feePct ? s.spreadAfterFee : s.spread)}</span>
            {s.gain !== null && (
              <span className="muted trip-gain">
                gain about {formatNumber(s.gain)} {quote}
              </span>
            )}
          </summary>
          {details}
        </details>
      </li>
    );
  }
  return (
    <li className="trip">
      <header>
        {title}
        <span className="up">
          {percent(s.spread)} spread before gold fee{feePct ? `, ${percent(s.spreadAfterFee)} after` : ""}
        </span>
      </header>
      {details}
    </li>
  );
}
