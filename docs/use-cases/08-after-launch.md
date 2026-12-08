# Use cases · 08 After launch

## Goals

| Goal | Met when | Cases |
|------|----------|-------|
| G1 Convert in one step | an amount of any priced currency reads in any other without arithmetic | 1, 2, 3 |
| G2 Spot movers without clicking | each row shows its last 7 days at a glance on wide screens | 4, 5 |
| G3 Keep my currencies at hand | pinned currencies stay on top across leagues and visits | 6, 7 |

## Cases

Actor: a player with the page open beside the game.

| Case | Given | Then |
|------|-------|------|
| UC-08.1 Convert | an amount, a "from" and a "to" currency with current prices | the result is amount × price(from) / price(to), from the headline prices in Exalted |
| UC-08.2 Doubtful conversion | either price has low-confidence reasons | the result carries the reasons of both, each once |
| UC-08.3 No conversion | an empty, zero-or-negative or unreadable amount, or a currency without a current price | no result |
| UC-08.4 Row trend | a row | the last 7 days (168 hours) of its hourly prices in the display currency, empty where nothing traded |
| UC-08.5 Trend line | hourly values | a line scaled to its own lowest and highest value, broken at gaps; an hour traded on its own is a dot; a flat series is drawn mid-height; no values draw nothing |
| UC-08.6 Pinned first | favourites and a list of rows | the favourites come first, every group keeps the order it was given |
| UC-08.7 Favourites kept | pinning or unpinning | the set is saved in the browser and read back on the next visit; unreadable or unavailable storage gives no favourites and no error |

Display only, checked in a browser at 375 px and by keyboard: the converter panel and its swap button, the trend column hidden on phones, the star button on each row.
