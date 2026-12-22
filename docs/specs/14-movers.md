# 14 · What moved in 24h

**Goal:** on opening the page, the player sees at once which currencies rose and fell most since yesterday, without sorting the table or doubting the numbers.

Asked by the author on 2026-12-22.

## Solution

A "What moved in 24h" panel at the top of the Prices tab, with up to 3 risers and up to 3 fallers, the largest move first. Each shows its name and the same 24h change as the table, in the display currency. Choosing one opens its chart, as choosing its row does.

A currency is listed only when:

- its price carries no low-confidence reason ([spec 06](06-launch-readiness.md));
- it traded at least **100 Divine** in 24 hours, the minimum of "What to farm now", judged in Divine whatever the display currency;
- it moved **5 %** or more.

Measured on 2026-12-22: without the volume rule, a currency with 30 Divine traded led the falls in Conquerors of Wraeclast, and one with 13 Divine (−65 %) led them in the hardcore league.

The panel is hidden in an inactive league and when nothing qualifies. It uses `prices.json`; nothing new is published.

Cases: [use cases](../use-cases/14-movers.md).

## Out of scope

Alerts, other periods, items outside the catalog, reasons for a move.
