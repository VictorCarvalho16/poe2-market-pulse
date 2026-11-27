// Fetches one hour of Path of Exile 2 currency exchange history and prints a summary.
// Run: node src/fetch-hour.ts [unixHour]
// Without an argument it asks for the hour that ended 2 hours ago (the API has no current hour).

const BASE = "https://web.poecdn.com/api/currency-exchange/poe2";
const USER_AGENT = "OAuth poe2-market-pulse/0.1.0 (contact: see README)";

type Market = {
  league: string;
  market_id: string;
  market_pair: [string, string];
  volume_traded: Record<string, number>;
  lowest_ratio: Record<string, number>;
  highest_ratio: Record<string, number>;
};

type ExchangeResponse = { next_change_id: number; markets: Market[] };

function hourId(hoursAgo: number): number {
  return (Math.floor(Date.now() / 1000 / 3600) - hoursAgo) * 3600;
}

async function fetchHour(id: number): Promise<ExchangeResponse> {
  const res = await fetch(`${BASE}/${id}`, { headers: { "User-Agent": USER_AGENT } });
  if (res.status === 429) {
    throw new Error(`Rate limited. Retry-After: ${res.headers.get("retry-after")}s`);
  }
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.json()) as ExchangeResponse;
}

const id = Number(process.argv[2] ?? hourId(2));
const data = await fetchHour(id);

const byLeague = new Map<string, number>();
for (const m of data.markets) byLeague.set(m.league, (byLeague.get(m.league) ?? 0) + 1);

const top = [...data.markets]
  .map((m) => ({ id: m.market_id, volume: Object.values(m.volume_traded).reduce((a, b) => a + b, 0) }))
  .sort((a, b) => b.volume - a.volume)
  .slice(0, 5);

console.log(`hour ${id} (${new Date(id * 1000).toISOString()}), next_change_id ${data.next_change_id}`);
console.log(`markets: ${data.markets.length}`, Object.fromEntries(byLeague));
console.log("top 5 by volume:");
for (const t of top) console.log(`  ${t.volume}\t${t.id}`);
