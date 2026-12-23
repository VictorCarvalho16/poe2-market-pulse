# 15 · Item icons and motion

**Goal:** the player recognises an item by its in-game icon before reading its name, and movement on the page appears only where it shows what changed.

Asked by the author on 2026-12-23. Decisions taken the same day, below.

## Problem

Every list is text. In game, players know these items by their picture, so finding one among 40 rows, or among 30 drops, is slower than it needs to be. The page also changes abruptly: when the display currency changes, or a chart opens under a row on a phone, nothing links the old state to the new one.

## Part 1: icons

### Source

`base_items.min.json` at repoe-fork.github.io/poe2, already the source of the names ([spec 04](04-catalog.md#name-accuracy), [spec 12](12-drops.md)), gives the art path of each item (`visual_identity.dds_file`). The same site serves that path as a `.webp`.

Measured on 2026-12-23, for the 688 different items in `currencies.json`, `farming.json` and `names.json`:

- all 688 have an art path, 630 of them distinct. 579 of the files are in the source's repository and the other 51, mostly from the current league, answered on its site;
- the Divine Orb icon is 108 × 108 px and 4.5 KB; the 579 files add up to 3.2 MB, the largest 32 KB, so expect about 3.5 MB on the first run and only new items after that;
- **the icon does not identify the item on its own.** Exalted, Greater Exalted and Perfect Exalted Orb share one picture, and so do the three tiers of Chaos, Regal, Transmutation and Augmentation: 40 catalog items, 30 pictures.

### Solution

- **`npm run icons`** downloads the icons that are missing for the items in the three lists into `data/public/icons/`, and writes `data/public/icons.json`, which maps each item id to its file. `refresh` runs it after `price`, so `npm start` does too. With nothing missing it makes no request.
- **A failed icon never fails a refresh.** It is reported, and the exit code still tells only about prices.
- **`price` keeps the icons.** It rebuilds `data/public` from scratch today, which would throw them away every time; it now carries `icons/` and `icons.json` over.
- **Icons are served from the player's own machine.** The page never loads one from another site, and `data/` is ignored by git, so no GGG art enters the repository.
- **An `ItemIcon` component** draws the icon beside the name, never in its place. It is decorative (`alt=""`), since the name is right there.
- **Icons are optional.** With no `icons.json`, an unknown item or a file that fails to load, the page shows the name alone and everything works as today.

| Where | Size |
|-------|------|
| Price table, "What moved in 24h", Drops | 24 px |
| "What to farm now" items | 20 px |
| Chart header, spread titles in Plays | 32 px |

Not in the selects (display currency, converter): a native `<option>` holds only text. Not for the hand-written bases, which have no item id.

The space is reserved whenever `icons.json` is loaded, so names do not move as pictures arrive. Icons outside the screen load lazily.

### Implementation notes

- `src/catalog/icons.ts` holds the pure parts: which items need an icon, and an art path to its URL and file name. `src/icons.ts` downloads, with `fetch` as a parameter, as `collect` does, so tests use a fake one.
- The item export (3.3 MB) is only requested when an item has no icon yet.
- The art path comes from a third party, so it is checked before it is used: it must match `Art/2DItems/….dds`, with no `..`. Anything else is reported and skipped, and nothing is written outside `data/public/icons/`.
- An answer that is not `image/webp` is not saved.
- Downloads run one at a time. A failed icon is named, the rest go on, and the next run tries again. After 5 requests in a row without an answer it stops asking.
- The page reads `icons.json` through `web/src/data/load.ts`. Published price files do not change.

## Part 2: motion

The rule: **an animation must answer "what just changed?" or "where did it go?"**. Prices here are hourly, so nothing moves by itself to suggest live data.

### Chosen

Numbers 1, 2 and 3. Numbers 4 and 5 were left for later.

| # | Where | Motion | Why |
|---|-------|--------|-----|
| 1 | Phone: chart opening under a row | fades in over 150 ms | links the chart to the tapped row |
| 2 | Pinning a favourite | the row slides to its new place, 200 ms | today it vanishes from under the finger; the slide shows where it went |
| 3 | Changing the display currency | the prices fade in, 150 ms | every number changes at once and the layout does not, so it is easy to miss |
| 4 | "What to farm now" bars | the bar grows from zero once, 300 ms | draws the eye to the comparison between mechanics |
| 5 | Copying the filter block, hover, selected row | colour eases over 120 ms | confirms the action |

### Rejected

| Idea | Why not |
|------|---------|
| Numbers counting up to the price | shows false prices on the way, and delays the answer the page exists to give |
| Prices that pulse or flash green and red | suggests live data; ours is up to an hour old or more |
| Scrolling ticker of prices | hard to read, and moves without being asked |
| Icons that spin, shine or bounce | 40 rows of it compete with the numbers |
| Chart line drawing itself | delays reading, and runs again on every currency |
| Slides between tabs | slows down the most repeated action |

### Rules

- CSS and what the browser offers, no animation library. Number 3 uses the Web Animations API, so that filtering or sorting does not replay it. Number 2 uses View Transitions; without support the row jumps, as today, and clicks pass through while it runs.
- Nothing over 300 ms, nothing that loops, and no input waits for an animation.
- Only `opacity`, `transform` and colours are animated, so the layout never shifts. The scroll to the chart (specs 10 and 13) stays immediate.
- With `prefers-reduced-motion: reduce` there is no motion at all.

## Decisions (2026-12-23)

| Topic | Decision |
|-------|----------|
| GGG's item art | Used, for local use only, under the conditions above. Reverses "No icons or other GGG art" in [spec 04](04-catalog.md). |
| Motion | 1, 2 and 3. |

On the art: GGG's [developer docs](https://www.pathofexile.com/developer/docs) forbid commercial use of their intellectual property and use of their logos to look official. The [Terms of Use](https://www.pathofexile.com/legal/terms-of-use-and-privacy-policy) reserve all rights in images and license them for personal, non-commercial use (both read on 2026-12-23). Neither names item icons in fan tools, so this is a reading, not a permission. Publishing the page, or committing a screenshot that shows the icons, would need the question asked again. The repository is part of an application to GGG, which is one more reason to keep the art out of it.

## Testing

Cases and their tests: [use cases](../use-cases/15-icons-and-motion.md). Seams: art path to URL and file name, the download with a fake `fetch` and a temporary folder, `buildPrices` keeping the icons, `refresh`, `loadIcons`, and `slide`, which runs a page change with or without a transition.

Display and motion are checked in a browser at 375 and 1280 px: no sideways scroll, no layout shift, the page with `icons.json` deleted, and with reduced motion on.

## Done when

- [x] Every item in the three lists shows its icon in the places above
- [x] The page works the same with no icons at all
- [x] A second `npm run icons` makes no request
- [x] `git status` shows no image after a run
- [x] No motion with `prefers-reduced-motion: reduce`

## Out of scope

Motions 4 and 5. Icons for leagues, mechanics or bases; tier marks drawn over the icons; hosting the art; a light theme.
