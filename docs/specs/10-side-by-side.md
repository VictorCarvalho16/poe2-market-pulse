# 10 · Side by side

**Goal:** a player picks one currency after another without losing sight of the list or the chart.

Chosen by the author on 2026-12-21 from three previews: list and chart side by side, with the "What to farm now" panel of [spec 09](09-what-to-farm.md) on top.

## Layout

| Width | Order |
|-------|-------|
| 900 px and up | farming panel across the page; below it the list on the left, the chart and the converter on the right, which stay in view while the list scrolls |
| 641 to 899 px | farming panel, chart, converter, list |
| up to 640 px | farming panel as one strip that scrolls sideways on its own, converter, list, chart |

- The page grows from 60 to 80 rem, so both columns fit.
- Side by side, the list drops the 24h low–high column, which the chart panel already shows. From 900 to 1099 px it also drops the 7-day trend, which is the chart's default range.
- URL, sorting, search, favourites and price rules do not change.

## Testing

Display only, so there is no new pure logic to unit test. The [use cases](../use-cases/10-side-by-side.md) are checked in a browser.

## Out of scope

Quick filters and rows that expand in place (the compact table preview), icons, a light theme.
