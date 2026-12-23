# poe2-market-pulse

Hourly price history for the Path of Exile 2 currency exchange, run on your own machine.

> This product isn't affiliated with or endorsed by Grinding Gear Games in any way.

![Price table and Divine Orb chart](docs/screenshot.png)

Values can be shown in any traded currency: Exalted by default, or Divine, Chaos, Mirror, Regal and the rest. Each price is the median of its last 3 traded hours, so one odd hour can't move it, and a doubtful price says why in words. The page explains the rules under "How prices are calculated". A converter turns any amount into another currency, each row shows its last 7 days, and ☆ pins a currency to the top in every league. On a wide screen the list and the chart sit side by side, and the chart stays in view while the list scrolls. At the top, "What to farm now" ranks six map mechanics by the Divine their loot traded in 24 hours, with their top 3 items, always in Divine. It ranks traded value, not profit per hour, because the API has no drop rates; it is hidden for ended leagues and when Divine did not trade, and the page works without its file.

The page opens with **what moved in 24h**: the largest rises and falls among currencies with enough trade to trust.

A **Plays** tab lists liquid markets with a spread worth working with buy and sell orders, sized to the Chaos, Exalted and Divine you hold. A **Drops** tab lists **drops worth picking up**: every stackable item on the exchange worth at least a chosen value (1 Exalted by default) that sells 10+ an hour, with a loot filter block by in-game name (`src/catalog/names.json`), and a hand-written list of item bases (`src/catalog/bases.json`). The hourly data shows past trades, not open orders, so a spread pays only when both orders fill: type the two prices you see in game into a spread to check that it is still there before buying.

## Why

I've played PoE2 since 0.1. At work I built a pricing pipeline that publishes price data for every SKU to a Kafka topic consumed company-wide. This is the same problem with game currency: pull an hourly market snapshot, turn ratios into prices, and keep a history that's cheap to store and quick to query.

It's a portfolio piece, not a competitor to poe.ninja.

## Data source

`GET https://web.poecdn.com/api/currency-exchange/poe2/<unixHour>`: a public endpoint, no OAuth needed. Details in [docs/api-notes.md](docs/api-notes.md).

## Status

The first version runs locally: collection, pricing, a catalog of 40 currencies and the web page. It is local only: no hosting and no CI, to keep it simple. See [progress](docs/progress.md) and the [specs](docs/specs/README.md).

## Run

Requires Node.js 22.18+ (runs TypeScript directly).

```bash
npm start         # update the code, packages and prices, then open the page
```

That is all a normal day needs. The first time takes several minutes, to download 8 days. Each step also has its own command:

```bash
npm run setup     # install, once
npm run refresh   # download the last 8 days into ./data and build the prices (several minutes the first time)
npm run sync      # only download (into ./data)
npm run price     # only build prices and farming items into ./data/public
npm run icons     # only download the item icons that are missing (about 2 minutes the first time)
npm run dev       # open http://localhost:5173
```

To update while the page is open, run `npm run refresh` in another terminal and reload. It runs `sync`, `price`, then `icons`. When some hours fail to download, the prices are still built from the rest, and it names the missing hours and exits 1: run it again to retry them. The steps also work on their own: `npm run sync` downloads, `npm run price` rebuilds `./data/public`. After pulling a change to the price rules, run `price` again: it rebuilds `./data/public` from the stored hours.

```bash
npm test
npm run typecheck
npm run build                        # static site in web/dist, with the current prices
node src/cli.ts --help               # every command
node src/cli.ts sync --days 2        # a smaller window
node src/cli.ts refresh --days 2     # sync, price, then icons
node src/cli.ts catalog missing      # traded currencies the catalog lacks
node src/cli.ts names todo --min 20  # unreviewed drops worth naming in src/catalog/names.json
node src/cli.ts inspect              # one hour, without storing it
```

How work is done here (goals, red, green, refactor): [CLAUDE.md](CLAUDE.md).

## Layout

```
src/cli.ts     arguments in, one module called
src/collect/   API client, sync, storage
src/pricing/   price rules, league order, published JSON (prices, farming, pairs, items)
src/catalog/   names and categories of published currencies, and the farming list by mechanic, derived names, bases.json
src/icons.ts   item icons, downloaded into ./data/public/icons
src/shared/    market types, hour arithmetic
web/           React page: data, domain (pure) and components
test/          mirrors src/
```

## Ground rules

- Only documented endpoints. No scraping, no reverse-engineered endpoints.
- User-Agent follows GGG's format: `OAuth {clientId}/{version} (contact: {contact})`.
- Read `X-Rate-Limit-*` headers and stay under them. Repeated 4xx can get you restricted.
- No commercial use, no GGG logos.
- Item icons are GGG's art. They come from repoe-fork.github.io/poe2 into `./data`, for local use only: never commit them or a screenshot that shows them. See [spec 15](docs/specs/15-icons-and-motion.md).
