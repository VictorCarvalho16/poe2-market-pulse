import { useEffect, useMemo, useState } from "react";
import type { LeagueEntry } from "../../../src/pricing/types.ts";
import { loadLeagues, loadPrices } from "../data/load.ts";
import { useLoad } from "../data/use-load.ts";
import { filterRows, sortRows, toRows, type SortKey, type Unit } from "../domain/rows.ts";
import { availableUnits, UNITS } from "../domain/units.ts";
import { isStale, parseView, toSearch, type ViewState } from "../domain/view.ts";
import { Detail } from "./Detail.tsx";
import { PriceTable, type Sort } from "./PriceTable.tsx";
import { Failure, Loading } from "./Status.tsx";
import { Toggle } from "./Toggle.tsx";
import { useNarrow } from "./use-narrow.ts";

const get = (url: string) => fetch(url, { cache: "no-cache" });

export function App() {
  const leagues = useLoad("leagues", () => loadLeagues(get));

  return (
    <>
      <main>
        <h1>PoE2 Market Pulse</h1>
        {leagues.status === "loading" && <Loading />}
        {leagues.status === "failed" && <Failure error={leagues.error} />}
        {leagues.status === "ready" && <Market leagues={leagues.data} />}
      </main>
      <footer>This product isn't affiliated with or endorsed by Grinding Gear Games in any way.</footer>
    </>
  );
}

function Market({ leagues }: { leagues: LeagueEntry[] }) {
  const [view, setView] = useState(() => parseView(location.search, leagues));
  const change = (next: Partial<ViewState>) => setView((current) => ({ ...current, ...next }));
  useEffect(() => history.replaceState(null, "", toSearch(view)), [view]);

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [sort, setSort] = useState<Sort>(null); // null keeps the catalog order

  const narrow = useNarrow();
  const prices = useLoad(view.league, () => loadPrices(get, view.league));
  const data = prices.status === "ready" ? prices.data : null;
  // A shared link may ask for a currency this league never traded.
  const units = data ? availableUnits(data) : null;
  const unit = units && !units.includes(view.unit) ? "ex" : view.unit;
  const rows = useMemo(() => (data ? toRows(data, unit) : []), [data, unit]);

  const filtered = filterRows(rows, { query, category });
  const shown = sort ? sortRows(filtered, sort.key, sort.direction) : filtered;
  const selected = rows.find((r) => r.slug === view.item) ?? rows[0];
  const newest = data?.hours.at(-1);

  const onSort = (key: SortKey) =>
    setSort((s) => ({ key, direction: s?.key === key && s.direction === "desc" ? "asc" : s?.key === key ? "desc" : key === "name" ? "asc" : "desc" }));

  const chart = data && selected && (
    <Detail key="chart" row={selected} prices={data} unit={unit} range={view.range} onRange={(range) => change({ range })} />
  );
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
          onSelect={(item) => {
            change({ item });
            document.querySelector(".detail")?.scrollIntoView({ block: "nearest" });
          }}
        />
      ) : (
        <p className="status">No currency matches the search and category.</p>
      )}
    </section>
  );

  return (
    <>
      <div className="controls">
        <label>
          League
          <select value={view.league} onChange={(e) => change({ league: e.target.value })}>
            {leagues.map((l) => (
              <option key={l.slug} value={l.slug}>
                {l.name}
                {l.markets === 0 ? " (no current trades)" : ""}
              </option>
            ))}
          </select>
        </label>
        <Toggle
          label="Display currency"
          value={unit}
          options={Object.entries(UNITS) as [Unit, string][]}
          disabled={units ? (Object.keys(UNITS) as Unit[]).filter((u) => !units.includes(u)) : []}
          onChange={(unit) => change({ unit })}
        />
        {newest !== undefined && <span className="muted">Data up to {formatTime(newest + 3600)}</span>}
      </div>

      {newest !== undefined && isStale(newest, Date.now()) && (
        <p className="warning" role="status">
          These prices are old. Run <code>npm run sync</code> and <code>npm run price</code>, then reload.
        </p>
      )}

      {prices.status === "loading" && <Loading />}
      {prices.status === "failed" && <Failure error={prices.error} />}
      {/* On a phone the prices come first, so they are visible without scrolling. */}
      {narrow ? [listing, chart] : [chart, listing]}
      {data && !selected && <p className="status">Nothing in the catalog traded in this league.</p>}
    </>
  );
}

function formatTime(unixSeconds: number): string {
  return new Date(unixSeconds * 1000).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });
}
