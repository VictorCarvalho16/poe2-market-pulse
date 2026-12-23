# Specs

## Product goal

A player opens one page and, within a few seconds, knows what the main currencies are worth, how they moved in the last 24 hours, and whether that price can be trusted.

## Deliveries

Done in order. Each one leaves the project working and is reviewed before the next starts.

| # | Spec | Responsibility | You can then |
|---|------|----------------|--------------|
| 01 | [Foundation](01-foundation.md) | Code layout and tooling | find each concern in one folder |
| 02 | [Collection](02-collection.md) | Get raw hours | have the last 8 days of data with one command |
| 03 | [Pricing](03-pricing.md) | Turn markets into prices | read prices as JSON |
| 04 | [Catalog](04-catalog.md) | Names and categories | see "Divine Orb", not a metadata path |
| 05 | [Web](05-web.md) | Show it | use the page locally |
| 06 | [Launch readiness](06-launch-readiness.md) | Trustworthy numbers, visitor messages | show the page to strangers |
| 08 | [After launch](08-after-launch.md) | Converter, row trends, favourites | use it while playing |
| 09 | [What to farm](09-what-to-farm.md) | Rank map mechanics by what their loot trades for | choose what to farm and sell in a short session |
| 10 | [Side by side](10-side-by-side.md) | List and chart in view together | move between currencies without scrolling |
| 11 | [Plays](11-plays.md) | Spreads, balances, bases | know where to place orders and which bases to keep |
| 12 | [Drops](12-drops.md) | Drops worth picking up, filter block | pick up what sells today |
| 13 | [Easier on a phone](13-phone.md) | Chart in the list, compact spreads, a Drops tab, the tab in the link | use the page beside the game |
| 14 | [What moved in 24h](14-movers.md) | Largest trusted rises and falls | see at once what changed since yesterday |
| 15 | [Item icons and motion](15-icons-and-motion.md) | In-game icons beside names, a few short animations | recognise items at a glance |

Status is tracked in [progress.md](../progress.md).

## Decisions (2026-12-08)

| Topic | Decision |
|-------|----------|
| First version answers | Current prices and trend |
| Display currency | A select of every currency the league traded, Exalted by default (Chaos and Mirror were added after the first page, the rest after spec 06) |
| Items shown | About 40 main currencies, names reviewed by hand |
| History | Last 8 days, the least the 7-day numbers need (14 until 2026-12-22) |
| Hosting | Local only. AWS (spec 07) and CI were dropped on 2026-12-22 to keep the project simple |
| Dependencies | React, Vite, a small chart library, TypeScript |
| Language | English for specs, code and UI |

## Rules for every delivery

- Data flows one way: `collect -> pricing -> web`. A module never imports from a later one.
- Modules talk through files with a documented shape, so each can be run and tested alone.
- Use cases and their tests are written and reviewed before the implementation.
- `npm test` and `npm run typecheck` pass, and tests never call the real API.
- The README says how to run what was delivered.
- The ground rules in the [main README](../../README.md#ground-rules) still apply.

## Out of scope for the first version

Stash value tracking, price alerts, trading advice, items outside the catalog, accounts. Specs [09](09-what-to-farm.md), [11](11-plays.md) and [12](12-drops.md) later brought in trading advice and items outside the catalog, at the author's request.
