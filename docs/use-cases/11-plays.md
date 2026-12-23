# Use cases · 11 Plays

## Goals

| Goal | Met when | Cases |
|------|----------|-------|
| G1 Up to date on request | one command brings data and prices up to date | 1 |
| G2 Know where to place orders | every listed spread is a liquid market with a buy and a sell order written out, and the spread between them, before and after the gold fee | 2, 3, 5 |
| G3 Only real spreads | no spread rests on a thin, one-sided or fast-moving market, or on a range set by a stray trade | 4 |
| G4 Fits my wallet | spreads need a held quote currency, are sized to balance and market, and are ordered by gain | 6, 7, 8 |
| G5 Readable names | every traded item has a name; derived ones are marked | 9 |
| G7 Checked before buying | typing the two live prices says whether the spread is still there | 12 |
| G6 Bases to keep | the reviewed bases list is shown and exports as a valid filter block | 10, 11 |

## Cases

Actor: a player with the Plays tab open beside the game.

| Case | Given | Then |
|------|-------|------|
| UC-11.1 Refresh | `refresh` | it rebuilds prices and pairs after a sync; what happens when hours fail is UC-09.10 |
| UC-11.2 Pairs | raw hours of a league | `pairs.json` holds the last 6 stored hours; per pair and hour: rate `volume[b] / volume[a]`, lowest and highest price traded, lowest stock of each side and value in Exalted, null where it didn't trade; a name for every id; pairs that cannot be valued in Exalted are left out |
| UC-11.3 Spread | an omen traded against Chaos in 3 hours, typical low 15, average 16.2 and high 17 Chaos, with volume and stock | a spread on the omen in Chaos: buy at 15, sell at the average 16.2, spread 8 %; the high is not the sell price, since few trades reach it; core pairs are quoted in the currency worth more |
| UC-11.4 Not a spread | a market that is thin (under 5 Divine an hour), missed one of the 3 hours, had no stock of one side in the newest hour, drifted more than 10 %, or whose low is under its average / 1.15 (or high over its average × 1.15), which also catches whole-number steps; or whose average is under 5 % above its low | it is not listed |
| UC-11.5 Orders | a spread | "Buy order: pay at most N Q for 1 X" at the low and "Sell order: ask at least N Q for 1 X" at the average; when a price is under 1, the order is turned around ("get at least N X for 1 Q", "give at most N X for 1 Q"); N rounded as on the price table |
| UC-11.6 Needs the quote | balances with 0 Divine | no spread quoted in Divine; with all balances empty, spreads are listed without size or gain |
| UC-11.7 Size and gain | a balance and a spread | size = whole items at the low price that fit in min(balance, 10 % of the median hourly volume in the quote); a spread whose item the player cannot afford once is hidden; gain = size × (spread − 2 × fee), also in Exalted; a spread under 5 % after the fee is hidden |
| UC-11.8 Order and balances kept | several spreads; balances entered | ordered by gain in Exalted, highest first (by spread when there are no balances); balances and fee read back on the next visit; unreadable storage gives empty balances and no error |
| UC-11.9 Derived name | an id outside the catalog | a name split on case and digits ("RuneSpecial12" → "Rune Special 12") marked not reviewed; catalog ids keep their catalog name |
| UC-11.10 Bases valid | `bases.json` | an empty base, an unknown slot or tier, a non-positive item level, a duplicate base or a missing source is reported in words and stops `price` |
| UC-11.12 Live prices | a spread, and the buy and sell prices the player reads in game, typed the way each order is written | the spread, after the fee, and the gain at those prices, sized to the same budget in whole items; "loss" at zero or less, "thin" under 5 %, "good" otherwise; Runic Alloy bought at 13 and sold at 14 per Divine is a loss of 7 %; nothing until both prices are above 0 |
| UC-11.11 Filter block | the bases list | one `Show` block per tier and item level, top tier first and higher item level first, listing each base once in quotes |

Display only, checked in a browser at 375 px and by keyboard: the Plays tab, the balance and fee fields, the data-age and "both orders must fill" banner, volume and drift per spread, "name not reviewed", the bases list and its copy button.
