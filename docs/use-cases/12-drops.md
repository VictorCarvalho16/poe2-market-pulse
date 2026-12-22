# Use cases · 12 Drops worth picking up

## Goals

| Goal | Met when | Cases |
|------|----------|-------|
| G1 Follows the market | `refresh` publishes every priced item for the last 6 hours | 1 |
| G2 Worth stopping for | every listed drop is worth the chosen value, trades steadily and sells in numbers | 2, 3 |
| G3 A filter for today | the block lists reviewed names only, valuable ones louder, and says how many wait for a name | 4, 5 |
| G4 Names under the author's control | an id gets its in-game name from one validated file, and a command lists the ones worth naming first | 6, 7 |

## Cases

Actor: a player with the Plays tab open beside the game.

| Case | Given | Then |
|------|-------|------|
| UC-12.1 Items file | raw hours with catalog, named and unnamed items | `items.json` covers the last 6 stored hours and every priced item: catalog ones with their name and category, `names.json` ones with that name and `Other`, the rest with a derived name and `Unreviewed`; `reviewed` says which |
| UC-12.2 Worth it | items around the minimum value | items worth at least the minimum are listed, the rest are not; the minimum is 1 Exalted unless the player changes it |
| UC-12.3 Sells | an item that is `thin`, `disagree`, priced on 1 hour, or under 10 units an hour | it is not listed; the others come most valuable first, with their units per hour |
| UC-12.4 Filter block | listed drops, some worth 1 Divine or more, some unreviewed | a Divine block then an Exalted block, reviewed names only, each once; an empty group gives no block; nothing reviewed gives an empty text |
| UC-12.5 Minimum kept | a minimum entered | it is read back on the next visit; unreadable storage gives 1 Exalted and no error |
| UC-12.6 Names file | `names.json` | an empty name, an id outside `Metadata/`, a name used twice or a name already in the catalog is reported in words and stops `price`; a valid entry makes the item reviewed with that name; the repository file agrees with `farming.json` on every item in both |
| UC-12.7 Names to write | `names todo` on a league's `items.json` | the unreviewed items worth at least the minimum (1 Exalted) over at least 2 traded hours, most valuable first, up to the limit (30), each with its derived name, price and a `"<id>": "",` line to paste into `names.json` |

Display only, checked in a browser at 375 px: the minimum field, the drops table, "name not reviewed", the copy button and the count of items waiting for a name.
