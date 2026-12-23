import { useEffect, useMemo, useState } from "react";
import { flushSync } from "react-dom";
import type { LeagueEntry } from "../../../src/pricing/types.ts";
import { loadIcons, loadLeagues, loadPrices } from "../data/load.ts";
import { useLoad } from "../data/use-load.ts";
import { filterRows, sortRows, toRows, type SortKey } from "../domain/rows.ts";
import { EXALTED_UNIT, pickUnit, unitOptions } from "../domain/units.ts";
import { DEFAULT_ITEM, delayedHours, isInactive, parseView, toSearch, type ViewState } from "../domain/view.ts";
import { loadFavourites, pinFirst, saveFavourites, type KeyValueStore } from "../domain/favourites.ts";
import { Converter } from "./Converter.tsx";
import { FarmPanel } from "./FarmPanel.tsx";
import { Detail } from "./Detail.tsx";
import { Drops } from "./Drops.tsx";
import { HowPrices } from "./HowPrices.tsx";
import { Icons } from "./ItemIcon.tsx";
import { MoversPanel } from "./MoversPanel.tsx";
import { Plays } from "./Plays.tsx";
import { PriceTable, type Sort } from "./PriceTable.tsx";
import { Failure, Loading } from "./Status.tsx";
import { Toggle } from "./Toggle.tsx";
import { useLayout } from "./use-layout.ts";
import { slideRows, useFadeOnChange } from "./use-motion.ts";

const get = (url: string) => fetch(url, { cache: "no-cache" });

const NO_ICONS = {};

/** Reading `localStorage` itself throws when site data is blocked. */
function browserStore(): KeyValueStore | null {
  try {
    return localStorage;
  } catch {
    return null;
  }
}

export function App() {
  const [attempt, setAttempt] = useState(0);
  const leagues = useLoad(`leagues#${attempt}`, () => loadLeagues(get));

  const icons = useLoad("icons", () => loadIcons(get));

  return (
    <Icons value={icons.status === "ready" ? icons.data : NO_ICONS}>
      <main>
        <h1>PoE2 Market Pulse</h1>
        {leagues.status === "loading" && <Loading />}
        {leagues.status === "failed" && <Failure error={leagues.error} onRetry={() => setAttempt((n) => n + 1)} />}
        {leagues.status === "ready" && <Market leagues={leagues.data} />}
      </main>
      <footer>This product isn't affiliated with or endorsed by Grinding Gear Games in any way.</footer>
    </Icons>
  );
}

function Market({ leagues }: { leagues: LeagueEntry[] }) {
  const [view, setView] = useState(() => parseView(location.search, leagues));
  const change = (next: Partial<ViewState>) => setView((current) => ({ ...current, ...next }));
  // Keep the fragment, so a link to #how-prices survives the first render.
  useEffect(() => history.replaceState(null, "", toSearch(view) + location.hash), [view]);

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [sort, setSort] = useState<Sort>(null); // null keeps the catalog order
  const [favourites, setFavourites] = useState(() => loadFavourites(browserStore()));
  const toggleFavourite = (slug: string) => {
    const next = new Set(favourites);
    if (!next.delete(slug)) next.add(slug);
    slideRows(() => setFavourites(next));
    saveFavourites(browserStore(), next);
  };

  const { tab } = view;
  // On a phone the chart opens inside the list, so it starts closed unless the link names a currency.
  const [chartOpen, setChartOpen] = useState(view.item !== DEFAULT_ITEM);
  const layout = useLayout();
  const [attempt, setAttempt] = useState(0);
  const prices = useLoad(`${view.league}#${attempt}`, () => loadPrices(get, view.league));
  const data = prices.status === "ready" ? prices.data : null;
  // A shared link may ask for a currency this league never traded.
  const units = useMemo(() => (data ? unitOptions(data) : []), [data]);
  const unit = data ? pickUnit(view.unit, units) : view.unit;
  const unitName = units.find(([u]) => u === unit)?.[1] ?? "Exalted Orb";
  useFadeOnChange(unit);
  const rows = useMemo(() => (data ? toRows(data, unit) : []), [data, unit]);

  const filtered = filterRows(rows, { query, category });
  const shown = pinFirst(sort ? sortRows(filtered, sort.key, sort.direction) : filtered, favourites);
  const selected = rows.find((r) => r.slug === view.item) ?? rows[0];
  const newest = data?.hours.at(-1);
  const league = leagues.find((l) => l.slug === view.league)!;
  const active = leagues.filter((l) => !isInactive(l, leagues));
  const inactive = leagues.filter((l) => isInactive(l, leagues));
  const delayed = delayedHours(leagues, Date.now());

  const onSort = (key: SortKey) =>
    setSort((s) => ({ key, direction: s?.key === key && s.direction === "desc" ? "asc" : s?.key === key ? "desc" : key === "name" ? "asc" : "desc" }));

  const showChart = (item: string, open = true) => {
    // Rendered before scrolling: closing the chart of a row above moves the tapped one.
    flushSync(() => {
      setChartOpen(open);
      change({ item });
      // The movers panel can name a currency that the search or category hides.
      if (!shown.some((r) => r.slug === item)) {
        setQuery("");
        setCategory("");
      }
    });
    document.querySelector(".detail")?.scrollIntoView({ block: "nearest" });
    if (layout === "phone") document.querySelector("tr.selected")?.scrollIntoView({ block: "nearest" });
  };

  const chart = data && selected && (
    <Detail key="chart" row={selected} prices={data} unit={unit} unitName={unitName} range={view.range} onRange={(range) => change({ range })} />
  );
  const converter = data && selected && <Converter key={`converter/${view.league}`} prices={data} />;
  const listing = data && selected && (
    <section key="list" aria-label="Prices">
      <div className="controls">
        <label>
          Search
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Chaos Orb" />
        </label>
        <label>
          Category
          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">All</option>
            {[...new Set(rows.map((r) => r.category))].map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
      </div>
      {shown.length > 0 ? (
        <PriceTable
          rows={shown}
          selected={selected.slug}
          sort={sort}
          onSort={onSort}
          favourites={favourites}
          onFavourite={toggleFavourite}
          detail={layout === "phone" ? (chartOpen ? chart : null) : undefined}
          onSelect={(item) => showChart(item, item !== selected.slug || !chartOpen)}
        />
      ) : (
        <p className="status">No currency matches the search and category.</p>
      )}
    </section>
  );

  return (
    <>
      <div className="controls top">
        <label>
          League
          <select value={view.league} onChange={(e) => change({ league: e.target.value })}>
            {active.map((l) => (
              <option key={l.slug} value={l.slug}>
                {l.name}
              </option>
            ))}
            {inactive.length > 0 && (
              <optgroup label="Ended or inactive">
                {inactive.map((l) => (
                  <option key={l.slug} value={l.slug}>
                    {l.name}
                  </option>
                ))}
              </optgroup>
            )}
          </select>
        </label>
        <label>
          Show prices in
          <select value={unit} onChange={(e) => change({ unit: e.target.value })} disabled={!data}>
            {(units.length ? units : [[EXALTED_UNIT, "Exalted Orb"] as const]).map(([u, name]) => (
              <option key={u} value={u}>
                {name}
              </option>
            ))}
          </select>
        </label>
        {newest !== undefined && <span className="muted">Data up to {formatTime(newest + 3600)}</span>}
      </div>
      <Toggle
        label="View"
        value={tab}
        options={[
          ["prices", "Prices"],
          ["plays", "Plays"],
          ["drops", "Drops"],
        ]}
        onChange={(next) => change({ tab: next })}
      />

      {delayed !== null && (
        <p className="warning" role="status">
          This data is {delayed}h old. Run <code>npm run refresh</code>, then reload the page.
        </p>
      )}
      {isInactive(league, leagues) && (
        <p className="warning" role="status">
          No trades since {formatTime(league.lastTradedHour + 3600)}. This league may have ended.
        </p>
      )}

      {prices.status === "loading" && <Loading />}
      {prices.status === "failed" && <Failure error={prices.error} onRetry={() => setAttempt((n) => n + 1)} />}
      {tab === "plays" && data && (
        <Plays key={view.league} get={get} league={view.league} prices={data} unit={unit} unitName={unitName} store={browserStore()} />
      )}
      {tab === "drops" && data && (
        <Drops key={view.league} get={get} league={view.league} prices={data} unit={unit} unitName={unitName} store={browserStore()} />
      )}
      {tab === "prices" && (
        <>
          {data && selected && !isInactive(league, leagues) && (
            <MoversPanel prices={data} unit={unit} unitName={unitName} onSelect={showChart} />
          )}
          {data && selected && !isInactive(league, leagues) && <FarmPanel key={view.league} league={view.league} get={get} />}
          {/* On a phone the chart opens under the tapped row, inside the list (spec 13). */}
          {layout === "phone" && [converter, listing]}
          {layout === "column" && [chart, converter, listing]}
          {layout === "side-by-side" && data && selected && (
            <div className="side-by-side">
              {listing}
              <div className="aside">
                {chart}
                {converter}
              </div>
            </div>
          )}
          {data && !selected && <p className="status">Nothing in the catalog traded in this league.</p>}
          <HowPrices belowDiv={data?.lowConfidenceBelowDiv} />
        </>
      )}
    </>
  );
}

function formatTime(unixSeconds: number): string {
  return new Date(unixSeconds * 1000).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });
}
