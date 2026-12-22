# Use cases · 03 Pricing

## Goals

| Goal | Met when | Cases |
|------|----------|-------|
| G1 Every price is explainable | it can be recomputed by hand from one raw market and the Divine rate of that hour | 1 to 5 |
| G5 A move is a move in the market | consecutive prices of a currency never come from different markets | 13 |
| G2 Never invent a number | hours without trade stay empty, and thin trade can be told apart | 6, 7, 8 |
| G3 Works as leagues come and go | no league name in code, the busiest current league comes first | 9 |
| G4 Ready for the page | one command turns raw hours into aligned series, repeatably | 10, 11, 12 |

## Cases

Actor: a player who has run `sync`.

| Case | Given | Then |
|------|-------|------|
| UC-03.1 Average price | a currency traded against Exalted | price is Exalted volume divided by currency volume |
| UC-03.2 Through Divine | it traded only against Divine | that price is converted with the Divine rate of the same hour |
| UC-03.3 Two markets in one hour | it traded against both, and only that hour is looked at | the market that traded more units wins |
| UC-03.4 Base currencies | any hour | Exalted is 1; Divine comes from the Divine/Exalted market |
| UC-03.5 Range | — | removed by spec 06 (UC-06.10) |
| UC-03.6 No trade | zero volume, or no Divine rate for a conversion | no price |
| UC-03.7 Confidence | any price | its traded value is published, with the threshold below which it is doubtful (1 Divine since spec 06, UC-06.10) |
| UC-03.8 Other pairs | a market without Exalted or Divine | it is not used |
| UC-03.9 Leagues | several leagues | private ones are ignored; most markets in the newest hour first; ended leagues last |
| UC-03.10 Series | hours missing or without trade | all series line up, one entry per hour of the last 8 days of stored data, empty where unknown |
| UC-03.11 Rebuild | `price` run again | same result apart from `updatedAt`; leftovers of old runs are removed |
| UC-03.12 Command line | no data, or a damaged file | the message says what to do, or which file is broken |
| UC-03.13 One market per currency | over the series, the larger market changes from hour to hour | every hour is priced in the same market: the one that traded more units over the 7 days up to the league's newest hour, or over the whole series if it traded in neither during those days. An hour without trade in that market is empty |
| UC-03.14 Traded value | a currency traded against both Exalted and Divine | each hour also publishes `tradedEx`, the value traded in both markets in Exalted, even when the hour has no price |

The Divine view and the 24h change are computed by the page, so their cases belong to spec 05.
