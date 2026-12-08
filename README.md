# poe2-market-pulse

Hourly price history for the Path of Exile 2 currency exchange, built to run for under US$1 a month.

> This product isn't affiliated with or endorsed by Grinding Gear Games in any way.

## Why

I've played PoE2 since 0.1. At work I built a pricing pipeline that publishes price data for every SKU to a Kafka topic consumed company-wide. This is the same problem with game currency: pull an hourly market snapshot, turn ratios into prices, and keep a history that's cheap to store and quick to query.

It's a portfolio piece, not a competitor to poe.ninja.

## Data source

`GET https://web.poecdn.com/api/currency-exchange/poe2/<unixHour>`: a public endpoint, no OAuth needed. Details in [docs/api-notes.md](docs/api-notes.md).

## Status

Collection, pricing and a catalog of 40 currencies work; the web page is next. See [progress](docs/progress.md) and the [specs](docs/specs/README.md).

## Run

Requires Node.js 22.18+ (runs TypeScript directly). No runtime dependencies.

```bash
npm install                                      # type checking only
npm test                                         # unit tests (node:test, fake API)
npm run typecheck
node src/cli.ts --help                           # every command
node src/cli.ts sync                             # last 14 days into ./data, only what is missing
node src/cli.ts sync --days 2                    # a smaller window
node src/cli.ts price                            # prices from the stored hours into ./data/public
node src/cli.ts catalog missing                  # traded currencies the catalog lacks
node src/cli.ts inspect                          # summary of the hour that started 2 hours ago
node src/cli.ts inspect 1795773600               # a specific hour (unix seconds)
```

How work is done here (goals, red, green, refactor): [CLAUDE.md](CLAUDE.md).

## Layout

```
src/cli.ts     arguments in, one module called
src/collect/   API client, sync, storage
src/pricing/   price rules, league order, published JSON
src/catalog/   names and categories of published currencies
src/shared/    market types, hour arithmetic
test/          mirrors src/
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
