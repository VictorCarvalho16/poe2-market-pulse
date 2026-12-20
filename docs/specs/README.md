# Specs

## Product goal

A player opens one page and, within a few seconds, knows what the main currencies are worth, how they moved in the last 24 hours, and whether that price can be trusted.

## Deliveries

Done in order. Each one leaves the project working and is reviewed before the next starts.

| # | Spec | Responsibility | You can then |
|---|------|----------------|--------------|
| 01 | [Foundation](01-foundation.md) | Code layout and tooling | find each concern in one folder |
| 02 | [Collection](02-collection.md) | Get raw hours | have 14 days of data with one command |
| 03 | [Pricing](03-pricing.md) | Turn markets into prices | read prices as JSON |
| 04 | [Catalog](04-catalog.md) | Names and categories | see "Divine Orb", not a metadata path |
| 05 | [Web](05-web.md) | Show it | use the page locally |
| 06 | [Launch readiness](06-launch-readiness.md) | Trustworthy numbers, visitor messages | show the page to strangers |
| 07 | [AWS](07-aws.md) | Run it unattended | share a public link |
| 08 | [After launch](08-after-launch.md) | Converter, row trends, favourites | use it while playing |
| 09 | [Plays](09-plays.md) | Spreads, balances, bases | know where to place orders and which bases to keep |
| 10 | [Drops](10-drops.md) | Drops worth picking up, filter block | pick up what sells today |

Housekeeping, outside the numbered deliveries:

- [CI](ci.md): tests, typecheck and build on GitHub Actions, with a README badge.

Status is tracked in [progress.md](../progress.md).

## Decisions (2026-12-08)

| Topic | Decision |
|-------|----------|
| First version answers | Current prices and trend |
| Display currency | A select of every currency the league traded, Exalted by default (Chaos and Mirror were added after the first page, the rest after spec 06) |
| Items shown | About 40 main currencies, names reviewed by hand |
| History | Last 14 days |
| Hosting | Local first, AWS afterwards |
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

Stash value tracking, price alerts, trading advice, items outside the catalog, accounts.

Trading advice and items outside the catalog were brought in by [spec 09](09-plays.md) at the author's request (2026-12-19).
