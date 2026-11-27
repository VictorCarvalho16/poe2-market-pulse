// Client for the public PoE2 currency exchange history endpoint.
// Docs: https://www.pathofexile.com/developer/docs/reference (Currency Exchange)

export const BASE_URL = "https://web.poecdn.com/api/currency-exchange/poe2";
export const USER_AGENT =
  "OAuth poe2-market-pulse/0.2.0 (contact: https://github.com/VictorCarvalho16/poe2-market-pulse)";

export type Market = {
  league: string;
  market_id: string;
  market_pair: [string, string];
  volume_traded: Record<string, number>;
  lowest_stock: Record<string, number>;
  highest_stock: Record<string, number>;
  lowest_ratio: Record<string, number>;
  highest_ratio: Record<string, number>;
};

export type ExchangeResponse = { next_change_id: number; markets: Market[] };

export type HourResult =
  | { kind: "ok"; id: number; nextId: number; body: string; data: ExchangeResponse }
  | { kind: "not_ready"; id: number };

export type FetchLike = (url: string, init: { headers: Record<string, string> }) => Promise<Response>;
export type Sleep = (ms: number) => Promise<void>;

export const realSleep: Sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export type ClientOptions = {
  fetch?: FetchLike;
  sleep?: Sleep;
  maxRetries?: number;
  log?: (msg: string) => void;
};

/** Truncates a unix time (seconds) to the start of its hour. */
export function toHourId(unixSeconds: number): number {
  return Math.floor(unixSeconds / 3600) * 3600;
}

/**
 * How long to wait before the next request, from GGG's rate-limit headers.
 * X-Rate-Limit-Rules: "ip,account"
 * X-Rate-Limit-Ip: "45:60:120,240:300:1800"   (max hits : period s : restriction s)
 * X-Rate-Limit-Ip-State: "3:60:0,10:300:0"    (current hits : period s : active restriction s)
 * Returns 0 when there is headroom. Leaves one hit of margin per window.
 */
export function rateLimitDelayMs(headers: Headers): number {
  const rules = headers.get("x-rate-limit-rules");
  if (!rules) return 0;
  let waitSeconds = 0;
  for (const rule of rules.split(",").map((r) => r.trim()).filter(Boolean)) {
    const limits = parseTriples(headers.get(`x-rate-limit-${rule}`));
    const states = parseTriples(headers.get(`x-rate-limit-${rule}-state`));
    states.forEach(([hits, period, restricted], i) => {
      if (restricted > 0) waitSeconds = Math.max(waitSeconds, restricted);
      const limit = limits[i];
      if (limit && hits >= limit[0] - 1) waitSeconds = Math.max(waitSeconds, period);
    });
  }
  return waitSeconds * 1000;
}

function parseTriples(value: string | null): number[][] {
  if (!value) return [];
  return value.split(",").map((part) => part.split(":").map(Number));
}

/**
 * Fetches one hour. Retries 429 (honouring Retry-After) and 5xx/network errors with
 * exponential backoff. Throws on other 4xx: repeated 4xx can get the client restricted.
 * Returns { kind: "not_ready" } when the hour is not published yet (next_change_id === id).
 */
export async function fetchHour(id: number, opts: ClientOptions = {}): Promise<HourResult & { delayMs: number }> {
  const doFetch = opts.fetch ?? (fetch as FetchLike);
  const sleep = opts.sleep ?? realSleep;
  const maxRetries = opts.maxRetries ?? 5;
  const log = opts.log ?? (() => {});

  for (let attempt = 0; ; attempt++) {
    let res: Response;
    try {
      res = await doFetch(`${BASE_URL}/${id}`, { headers: { "User-Agent": USER_AGENT } });
    } catch (err) {
      if (attempt >= maxRetries) throw err;
      const wait = backoffMs(attempt);
      log(`network error on ${id}, retry in ${wait}ms: ${String(err)}`);
      await sleep(wait);
      continue;
    }

    if (res.status === 429) {
      if (attempt >= maxRetries) throw new Error(`429 on ${id} after ${attempt} retries`);
      const retryAfter = Number(res.headers.get("retry-after"));
      const wait = Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : backoffMs(attempt);
      log(`429 on ${id}, waiting ${wait}ms`);
      await sleep(wait);
      continue;
    }

    if (res.status >= 500) {
      if (attempt >= maxRetries) throw new Error(`HTTP ${res.status} on ${id} after ${attempt} retries`);
      const wait = backoffMs(attempt);
      log(`HTTP ${res.status} on ${id}, retry in ${wait}ms`);
      await sleep(wait);
      continue;
    }

    // An unpublished hour comes back as 404 with {"next_change_id": <same id>, "markets": []}.
    if (res.status === 404) {
      const body = await res.text().catch(() => "");
      if (safeNextId(body) === id) return { kind: "not_ready", id, delayMs: rateLimitDelayMs(res.headers) };
    }

    if (!res.ok) throw new Error(`HTTP ${res.status} on ${id}; not retrying a client error`);

    const delayMs = rateLimitDelayMs(res.headers);
    const body = await res.text();
    const data = JSON.parse(body) as ExchangeResponse;
    if (data.next_change_id === id) return { kind: "not_ready", id, delayMs };
    return { kind: "ok", id, nextId: data.next_change_id, body, data, delayMs };
  }
}

function safeNextId(body: string): number | undefined {
  try {
    return (JSON.parse(body) as Partial<ExchangeResponse>).next_change_id;
  } catch {
    return undefined;
  }
}

function backoffMs(attempt: number): number {
  return Math.min(60_000, 1000 * 2 ** attempt);
}
