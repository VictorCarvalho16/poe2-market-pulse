# Development guide

## How a delivery is built

Work follows one spec at a time, from [docs/specs](docs/specs/README.md), in order.

1. **Goals.** Write measurable goals and use cases in `docs/use-cases/<nn>-<name>.md`. Ask the author about anything that is a product decision.
2. **Red.** Write the tests, named after their use case (`UC-<nn>.<n>`), plus interface stubs so that `npm run typecheck` passes. Run `npm test` and check that the new tests fail because the behaviour is missing.
3. **Green.** Only then implement, until every test passes. Do not weaken or delete a test to get there; if a test is wrong, say why before changing it.
4. **Refactor.** Tidy up with the tests still green, then update the README and `docs/progress.md`.

A bug fix starts the same way: a failing test that reproduces it.

## Rules

- `npm test` and `npm run typecheck` must pass before a delivery is done.
- Tests never call the real API; use a fake `fetch`.
- Data flows `collect -> pricing -> web`. A module never imports from a later one. `catalog` is a lookup used by `pricing`.
- Respect the [ground rules](README.md#ground-rules) for GGG's API.
- Specs, code and UI are in English.
- Status is tracked only in `docs/progress.md`.

## Agent skills

### Issue tracker

Issues live in GitHub Issues on VictorCarvalho16/poe2-market-pulse (via `gh`); specs stay in `docs/specs` and status in `docs/progress.md`. See `docs/agents/issue-tracker.md`.

### Triage labels

Default vocabulary: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` and `docs/adr/` at the repo root, created when needed. See `docs/agents/domain.md`.
