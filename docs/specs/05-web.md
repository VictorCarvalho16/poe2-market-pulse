# 05 · Web

**Goal:** answer "what is it worth and where is it going?" without instructions.

## One page

- **Header:** league selector, Exalted/Divine toggle, "data up to <time>" in the viewer's time zone.
- **Table:** name, price, 24h change, 24h range, 24h volume. Search by name, filter by category, sort by any column.
- **Chart:** selecting a row shows its price over 14 days (24h / 7d / 14d), with gaps where nothing traded.
- **Footer:** the GGG non-affiliation notice.

## Usability

- League, currency toggle and selected item live in the URL, so a view can be shared and survives reload.
- Low-confidence prices are marked with an icon and a short explanation, not colour alone. The same applies to up and down.
- Loading, empty, error and stale (newest hour older than 3 hours) states each say what happened.
- Works on a phone beside the game, and with the keyboard.

## Structure

React and Vite in `web/`, with uPlot for the chart. The page reads only the JSON from spec 03.

```
web/src/
  data/        fetch and parse the JSON
  domain/      conversion, 24h change, sorting (pure functions, tested)
  components/  display only
```

`npm run dev` serves the page with the local `data/public`.

## Done when

- [ ] From a fresh clone, the documented commands show real prices
- [ ] Usable at 375 px wide and by keyboard
- [ ] Each state above can be reproduced
- [ ] `domain/` is covered by tests
- [ ] Screenshot added to the README
