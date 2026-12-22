# 13 · Easier on a phone

**Goal:** a player with the page on a phone beside the game reaches a chart, a spread or a drop without a long scroll, and a reload brings back the same screen.

Asked by the author on 2026-12-22, after measuring the page at 375 px: the chart sat 2,862 px down, the Plays tab was 7,005 px tall with the drops starting at 4,566 px, and the favourite star was 22 × 19 px.

## Solution

- **Three tabs:** Prices, Plays and Drops. Drops worth picking up and the hand-written bases move from Plays to Drops. The tab is in the URL.
- **Chart in the list.** Up to 640 px, tapping a currency opens its chart under its row, and tapping it again closes it. The list starts closed, unless the link names a currency other than Divine. Wider screens keep the layout of [spec 10](10-side-by-side.md).
- **Compact spreads.** Up to 640 px each spread is one closed card with its name, quote currency, spread and, with balances, gain. Opening it shows the two orders and the rest.
- **Star.** At least 44 × 44 px up to 640 px, and 32 × 32 px above.

Prices, spreads, drops and their thresholds do not change.

Cases: [use cases](../use-cases/13-phone.md).
