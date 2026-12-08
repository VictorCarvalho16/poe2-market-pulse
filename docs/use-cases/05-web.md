# Use cases · 05 Web

## Goals

| Goal | Met when | Cases |
|------|----------|-------|
| G1 "What is it worth?" in seconds | the first screen shows price and 24h change of the main currencies, without a click | 1, 2, 3, 9, 11 |
| G2 Never mislead | doubtful, old or stale numbers say so in words, not colour alone | 4, 8 |
| G3 Find and follow one currency | search, filter, sort and chart; the view can be shared as a link | 5, 6, 7 |
| G4 Usable beside the game | works on a 375 px phone and with the keyboard | 10 |

## Cases

Actor: a player looking at the page. "Newest hour" is the last hour of the league's series.

| Case | Given | Then |
|------|-------|------|
| UC-05.1 Display currency | Exalted, Divine, Chaos or Mirror selected | every value is in it, using that currency's price of the same hour; an hour where it did not trade has no value |
| UC-05.2 24h change | a latest price and one 24 h before it (up to 3 h off) | the change is a percentage in the displayed currency, otherwise empty |
| UC-05.3 24h range and volume | the 24 hours up to the newest hour | lowest, highest and total traded value |
| UC-05.4 Trust | the latest price traded under the threshold, or is more than 3 hours old | the row says so |
| UC-05.5 Find | search text, category or a column header | rows are filtered or sorted, empty values always last |
| UC-05.6 Chart | 24h, 7d or 14d | that many hours, with gaps where nothing traded |
| UC-05.7 Links | league, currency, item and range | kept in the URL; unknown values fall back to the defaults |
| UC-05.8 States | loading, no data, a failed request, or data older than 3 hours | each says what happened and what to do |
| UC-05.9 Numbers | values from millions to fractions | readable at a glance; below 0.0001 they read as a fraction, such as 1/72K |
| UC-05.10 Phone and keyboard | 375 px wide, or no mouse | no sideways scrolling; everything reachable (checked in a browser) |

| UC-05.11 Unavailable currency | the league never traded the chosen currency | its button is disabled and the page shows Exalted |

Defaults: Exalted, the first league, Divine Orb, 7 days.
