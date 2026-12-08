# 01 · Foundation

**Goal:** anyone reading the repository knows where each responsibility lives. No change in behaviour.

## Layout

```
src/
  cli.ts            parses arguments and calls one module, no logic
  shared/           market types, hour arithmetic
  collect/          api.ts, ingest.ts, storage.ts
  pricing/          (spec 03)
  catalog/          (spec 04)
web/                (spec 05)
test/               mirrors src/
```

## Scope

- Move the existing files into this layout.
- `src/fetch-hour.ts` duplicates the client in `api.ts` with an older User-Agent. Turn it into `cli.ts inspect [hour]`, using the shared client.
- Add TypeScript as a dev dependency and `npm run typecheck` (`tsc --noEmit`).
- Correct the Node requirement: `package.json` says `>=22.6`, but running `.ts` files without a flag needs 22.18 or later.
- `cli.ts --help` lists every command with one example. Invalid arguments (for example `--max abc`) fail with a message naming the argument.

## Done when

- [ ] The existing 14 tests pass after the move
- [ ] `npm run typecheck` passes
- [ ] `ingest` resumes from an existing `data/` folder
- [ ] No second copy of the HTTP client or the market types
