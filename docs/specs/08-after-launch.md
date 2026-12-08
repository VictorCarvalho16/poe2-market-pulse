# 08 · After launch

**Goal:** make the page more useful while playing: convert an amount in one step, spot movers without clicking, and keep the currencies you care about at the top.

Decided with the author on 2026-12-08. Scheduled before spec 07 by the author: it only touches the page, so it does not depend on hosting.

## Converter

- A panel above the price table: an amount, a "from" currency, a "to" currency and a swap button (⇄).
- It uses the current headline prices of the selected league (the median of spec 06), in Exalted: `amount × price(from) / price(to)`.
- Every currency with a current price is offered. Defaults: 1 Chaos Orb to Divine Orb, or the first offered currencies when those have no price.
- If either price carries a low-confidence reason, the result shows the same "⚠ Low confidence" wording and links to the explanation.
- An empty, negative or unreadable amount, or a currency without a price, gives no result instead of a number.
- The converter state is not kept in the URL.

## Trend in each row

- A small line of the last 7 days of hourly prices, in the display currency, with gaps where nothing traded.
- A table column on wide screens, hidden on phones like low–high and volume, so the table still fits at 375 px.
- Not sortable. It is a picture of the chart in the detail panel, not a new number.

## Favourites

- A ☆/★ button on each row pins the currency to the top of the table.
- The same favourites in every league, kept in the browser (`localStorage`). When storage is unavailable, pinning still works until the page is reloaded.
- Sorting, search and category filtering still apply: pinned rows come first, each group in the chosen order.

## Testing

Seams: `convert` (amount, two currencies, a league's prices), `toRows` (the trend of a row), `trendPath` (the line drawn from the values), `pinFirst` and the favourites store with a fake storage. Display is checked in a browser at 375 px and by keyboard, as in spec 05.

Cases and their tests: [use cases](../use-cases/08-after-launch.md).

## Out of scope

Saving converter amounts, favourites across devices, alerts on movers.
