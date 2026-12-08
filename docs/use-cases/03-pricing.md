# Use cases · 03 Pricing

## Goals

| Goal | Met when | Cases |
|------|----------|-------|
| G1 Every price is explainable | it can be recomputed by hand from one raw market and the Divine rate of that hour | 1 to 5 |
| G2 Never invent a number | hours without trade stay empty, and thin trade can be told apart | 6, 7, 8 |
| G3 Works as leagues come and go | no league name in code, the busiest current league comes first | 9 |
| G4 Ready for the page | one command turns raw hours into aligned series, repeatably | 10, 11, 12 |

## Cases

Actor: a player who has run `sync`.

| Case | Given | Then |
|------|-------|------|
| UC-03.1 Average price | a currency traded against Exalted | price is Exalted volume divided by currency volume |
| UC-03.2 Through Divine | it traded only against Divine | that price is converted with the Divine rate of the same hour |
| UC-03.3 Two markets | it traded against both | the market with the larger value in Exalted wins |
| UC-03.4 Base currencies | any hour | Exalted is 1; Divine comes from the Divine/Exalted market |
| UC-03.5 Range | ratios in either order | low is the smaller price and high the larger |
| UC-03.6 No trade | zero volume, or no Divine rate for a conversion | no price |
| UC-03.7 Confidence | any price | its traded value is published, with the threshold below which it is doubtful (100 Exalted) |
| UC-03.8 Other pairs | a market without Exalted or Divine | it is not used |
| UC-03.9 Leagues | several leagues | private ones are ignored; most markets in the newest hour first; ended leagues last |
| UC-03.10 Series | hours missing or without trade | all series line up, one entry per hour of the last 14 days of stored data, empty where unknown |
| UC-03.11 Rebuild | `price` run again | same result apart from `updatedAt`; leftovers of old runs are removed |
| UC-03.12 Command line | no data, or a damaged file | the message says what to do, or which file is broken |

The Divine view and the 24h change are computed by the page, so their cases belong to spec 05.
