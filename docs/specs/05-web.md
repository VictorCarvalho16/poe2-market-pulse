# 05 · Web

**Goal:** answer "what is it worth and where is it going?" without instructions.

## One page

- **Header:** league selector, display currency selector (any currency the league traded, Exalted by default), "data up to <time>" in the viewer's time zone.
- **Table:** name, price, 24h change, 24h low–high, 24h volume (how each is computed: [spec 06](06-launch-readiness.md)). Search by name, filter by category, sort by any column.
- **Chart:** selecting a row shows its price over 14 days (24h / 7d / 14d), with gaps where nothing traded.
- **Footer:** the GGG non-affiliation notice.

## Usability

- League, currency toggle and selected item live in the URL, so a view can be shared and survives reload.
- Low-confidence prices are marked with an icon and a short explanation, not colour alone. The same applies to up and down.
- Loading, empty, error and stale states each say what happened. Spec 06 rewrote them for visitors and added the inactive-league banner.
- Works on a phone beside the game, and with the keyboard.

On a phone the table comes before the chart, so prices are on the first screen.

## Structure

React and Vite in `web/`, with uPlot for the chart. The page reads only the JSON from spec 03.

```
web/src/
  data/        fetch and parse the JSON
  domain/      conversion, 24h change, sorting (pure functions, tested)
  components/  display only
```

`npm run dev` serves the page with the local `data/public`.

Cases and their tests: [use cases](../use-cases/05-web.md).

## Done when

- [x] From a fresh clone, the documented commands show real prices
- [x] Usable at 375 px wide and by keyboard
- [x] Each state above can be reproduced
- [x] `domain/` is covered by tests
- [x] Screenshot added to the README
