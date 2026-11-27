# poe2-market-pulse

Hourly price history for the Path of Exile 2 currency exchange, built to run for under US$1 a month.

> This product isn't affiliated with or endorsed by Grinding Gear Games in any way.

## Why

I've played PoE2 since 0.1. At work I built a pricing pipeline that publishes price data for every SKU to a Kafka topic consumed company-wide. This is the same problem with game currency: pull an hourly market snapshot, turn ratios into prices, and keep a history that's cheap to store and quick to query.

It's a portfolio piece, not a competitor to poe.ninja.

## Data source

`GET https://web.poecdn.com/api/currency-exchange/poe2/<unixHour>`: a public endpoint, no OAuth needed. Details in [docs/api-notes.md](docs/api-notes.md).

## Status

- [x] `src/fetch-hour.ts`: fetches one hour and prints markets per league plus the top 5 pairs by volume
- [x] Ingest: follows `next_change_id` from a stored cursor, honours `Retry-After` and the `X-Rate-Limit-*` headers, retries 5xx with backoff, never retries other 4xx. Raw hours stored gzipped as `raw/YYYY/MM/DD/<hour>.json.gz` (~80 KB per hour). Safe to rerun: the cursor moves only after the hour is stored.
- [ ] Store: raw hour as gzipped JSON in S3, plus an aggregated table (league, pair, hour, low/high ratio, volume)
- [ ] Price: convert pairs into a price in one base currency (Exalted or Divine) per league per hour
- [ ] Backfill: walk history from league start, slowly, within the rate limits
- [ ] UI: a React page with a chart and table for the main currencies of the current league
- [ ] Infra: Terraform, a scheduled Lambda, measured monthly cost recorded here
- [ ] Write-up: architecture, cost, and what I'd do differently

## Run

Requires Node.js 22.6+ (native TypeScript type stripping). No dependencies yet.

```bash
npm test                                         # unit tests (node:test, fake API)
node src/cli.ts ingest --hours-ago 24 --max 24   # first run: backfill the last 24h into ./data
node src/cli.ts ingest                           # later runs: resume from data/state/cursor.json
node src/fetch-hour.ts            # hour that ended 2 hours ago
node src/fetch-hour.ts 1795773600 # a specific hour (unix seconds, truncated to the hour)
```

## Planned architecture

```
EventBridge (hourly) -> Lambda ingest -> S3 raw/<league>/<hour>.json.gz
                                      -> aggregate -> S3 / DynamoDB prices
React page (CloudFront + S3) <- small read API
```

## Ground rules

- Only documented endpoints. No scraping, no reverse-engineered endpoints.
- User-Agent follows GGG's format: `OAuth {clientId}/{version} (contact: {contact})`.
- Read `X-Rate-Limit-*` headers and stay under them. Repeated 4xx can get you restricted.
- No commercial use, no GGG logos.
