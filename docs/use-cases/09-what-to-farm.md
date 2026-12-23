# Use cases · 09 What to farm

## Goals

| Goal | Met when | Cases |
|------|----------|-------|
| G1 Choose a mechanic in seconds | the 6 mechanics are ranked by the Divine their loot traded in 24 hours, visible without a click | 1, 2, 3, 4, 11 |
| G2 Know what to sell | each ranked mechanic names its top 3 items, with price and 7-day change | 5, 6 |
| G3 Don't be misled | luck-dependent income, doubtful prices and thin markets are visible, never hidden inside a number | 3, 6, 7, 8 |
| G4 Nothing else breaks | the price table, chart and converter work with or without the farming file | 2, 9 |
| G5 Fresh data without effort | one command updates everything | 10, 12 |

## Cases

Actor: a player with 30 to 60 minutes to play.

| Case | Given | Then |
|------|-------|------|
| UC-09.1 Valid list | the farming list | no duplicate id or name, no empty field, only the six mechanics, each with at least 3 items, at most 75 items in all, none of them in the currency catalog |
| UC-09.2 Publishing | `price` | `<league>/farming.json` holds the farming items that traded, with name and mechanic; `prices.json` is unchanged |
| UC-09.3 Ranking | items of several mechanics | mechanics ordered by Divine traded in the last 24 hours, highest first; one under 100 Divine is left out |
| UC-09.4 Old trades | trades older than 24 hours | they do not count towards the ranking |
| UC-09.5 Top items | a mechanic with more than 3 traded items | the 3 with the most traded value, highest first, each with its price in Divine and its low-confidence reasons |
| UC-09.6 7-day change | prices now and 7 days ago | an item's change compares the two medians, and is empty when it did not trade around 7 days ago; a mechanic's change is the median of its items' changes weighted by traded value, without items that have no change or a low-confidence price |
| UC-09.7 Depends on one item | a mechanic | the share of its traded value that comes from its top item |
| UC-09.11 Distance | ranked mechanics | each has its traded value as a percent of the first one's, drawn as a bar |
| UC-09.8 No Divine | a league where Divine did not trade | no ranking |
| UC-09.9 Missing file | `farming.json` absent, unreadable or in another shape | reported as missing data, apart from a failed request |
| UC-09.10 One command | `npm run refresh` | runs `sync`, then `price`. When some hours failed, `price` still runs with the stored ones, then the missing hours are named and the exit code is 1. When `sync` stops with an error (UC-02.7, UC-02.12), `price` does not run |
| UC-09.12 Start | `npm start` | updates the code (fast-forward from main), the packages and the data, then opens the page. A step that fails is named and the rest goes on. When the page is already running from this copy, it only asks for a reload; when it runs from another copy of the project, it names that folder and says that its code and prices were not updated |

Display only, checked in a browser at 375 px and by keyboard: the panel and its ⚠ badges, that it is hidden for ended leagues, and that the rest of the page works without the file.
