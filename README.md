# poe2-market-pulse

Hourly price history for the Path of Exile 2 currency exchange, built to run for under US$1 a month.

> This product isn't affiliated with or endorsed by Grinding Gear Games in any way.

![Price table and Divine Orb chart](docs/screenshot.png)

A **Plays** tab lists liquid markets with a spread worth working with buy and sell orders, sized to the Chaos, Exalted and Divine you hold, plus **drops worth picking up**: every stackable item on the exchange worth at least a chosen value (1 Exalted by default) that sells 10+ an hour, with a loot filter block for the ones whose in-game name is reviewed (`src/catalog/names.json`), and a hand-written list of item bases (`src/catalog/bases.json`). The hourly data shows past trades, not open orders, so a spread pays only when both orders fill: check the live book in game first.

Values can be shown in any traded currency: Exalted by default, or Divine, Chaos, Mirror, Regal and the rest. Each price is the median of its last 3 traded hours, so one odd hour can't move it, and a doubtful price says why in words. The page explains the rules under "How prices are calculated". A converter turns any amount into another currency, each row shows its last 7 days, and ☆ pins a currency to the top in every league.

## Why

I've played PoE2 since 0.1. At work I built a pricing pipeline that publishes price data for every SKU to a Kafka topic consumed company-wide. This is the same problem with game currency: pull an hourly market snapshot, turn ratios into prices, and keep a history that's cheap to store and quick to query.

It's a portfolio piece, not a competitor to poe.ninja.

## Data source

`GET https://web.poecdn.com/api/currency-exchange/poe2/<unixHour>`: a public endpoint, no OAuth needed. Details in [docs/api-notes.md](docs/api-notes.md).

## Status

The first version runs locally: collection, pricing, a catalog of 40 currencies and the web page. AWS is deferred. See [progress](docs/progress.md) and the [specs](docs/specs/README.md).

## Run

Requires Node.js 22.18+ (runs TypeScript directly).

```bash
npm run setup     # install, once
npm run sync      # download the last 14 days into ./data (over 10 minutes the first time)
npm run price     # build the prices into ./data/public
npm run dev       # open http://localhost:5173
```

To update, run `npm run refresh` (`sync` then `price`) and reload the page. After pulling a change to the price rules, run `price` again: it rebuilds `./data/public` from the stored hours.

```bash
npm test
npm run typecheck
npm run build                        # static site in web/dist, with the current prices
node src/cli.ts --help               # every command
node src/cli.ts sync --days 2        # a smaller window
node src/cli.ts refresh --days 2     # sync, then price
node src/cli.ts catalog missing      # traded currencies the catalog lacks
node src/cli.ts names todo --min 20  # unreviewed drops worth naming in src/catalog/names.json
node src/cli.ts inspect              # one hour, without storing it
```

How work is done here (goals, red, green, refactor): [CLAUDE.md](CLAUDE.md).

## Layout

```
src/cli.ts     arguments in, one module called
src/collect/   API client, sync, storage
src/pricing/   price rules, league order, published JSON (prices, pairs)
src/refresh.ts sync, then price
src/catalog/   names and categories of published currencies, derived names, bases.json
src/shared/    market types, hour arithmetic
web/           React page: data, domain (pure) and components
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
