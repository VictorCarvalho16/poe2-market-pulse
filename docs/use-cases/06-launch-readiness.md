# Use cases · 06 Launch readiness

## Goals

| Goal | Met when | Cases |
|------|----------|-------|
| G1 One odd hour can't move a headline number | a spike in one of the 3 hours behind a price or its 24h baseline leaves both unchanged | 1, 2, 3 |
| G2 Every warning says why, in words | a flagged price lists each reason; old rows, inactive leagues and a delayed site each say so | 4, 5, 6, 7, 8 |
| G3 A stranger lands on live prices | the page opens on the busiest active league; ended leagues are set apart | 7, 9 |
| G4 The page says how to update it | the published files carry what the page needs, and old or missing data names the command to run (the project is local only since 2026-12-22) | 8, 10 |

## Cases

Actor: a player looking at the page. "The league's newest hour" is the last hour in which the league had any market. "Traded hours" are hours with a value in the displayed currency.

| Case | Given | Then |
|------|-------|------|
| UC-06.1 Price | traded hours within the 6 hours ending at the league's newest hour | the price is the median of the latest 3 (the mean of 2); none gives no price |
| UC-06.2 24h change | the newest hour behind the price, minus 24 hours | up to 3 traded hours nearest to that point, within ±3 hours, give a median; the change is the percentage from it to the price, otherwise empty |
| UC-06.3 24h low–high and volume | the 24 hours up to the league's newest hour | the lowest and highest hourly price, and the total value traded against Exalted and Divine together, in the displayed currency |
| UC-06.4 Low confidence | the hours behind a price | reasons, in this order: `thin` (under 1 Divine's worth traded across them), `few-hours` (fewer than 3), `disagree` (highest over lowest above 2); Exalted has none |
| UC-06.5 Divine rate for volume | the Divine price over the whole series | the median of its last 3 traded hours judges `thin`; without any, every price says `no-divine` instead |
| UC-06.6 Age | the newest hour behind the price | its distance in hours from the league's newest hour |
| UC-06.7 Inactive league | the newest hour across all leagues | a league with no market in the 24 hours up to it is inactive |
| UC-06.8 Site delayed | the newest hour across all leagues | delayed once that hour ended more than 3 hours ago, with the number of hours |
| UC-06.9 Default league | the league index, busiest first | the first active league; when none is active, the first one |
| UC-06.10 Published files | raw markets | league files have no `lowEx`/`highEx` and carry `lowConfidenceBelowDiv` (1); the league index gives each league's newest traded hour; a file without `tradedEx` counts as missing, so the page asks for a rebuild |

Display only, checked in a browser at 375 px and by keyboard: the reason badge and its link to the panel, the low–high header explanation, the three banners, the grouped league selector, the "How prices are calculated" panel (closed, opened by `#how-prices`), and the command that updates the data.

Limits (6 hours, 3 hours, 1 Divine, 2×, 24 hours, 3 hours late) live in one place, read by both the code and the panel.
