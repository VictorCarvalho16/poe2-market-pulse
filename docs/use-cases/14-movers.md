# Use cases · 14 What moved in 24h

| Goal | Met when | Cases |
|------|----------|-------|
| G1 The biggest moves at a glance | up to 3 rises and 3 falls, largest first, on top of the Prices tab | 1, 5 |
| G2 Only moves worth trusting | thin markets, doubtful prices and small moves are left out | 2, 3, 4 |

| Case | Given | Then |
|------|-------|------|
| UC-14.1 Order | currencies that rose and fell | the 3 largest rises and the 3 largest falls, largest move first, with the change of the table |
| UC-14.2 Volume | a currency that traded under 100 Divine in 24 hours | left out, whatever the display currency; so is every currency when Divine never traded |
| UC-14.3 Confidence | a price with any low-confidence reason | left out |
| UC-14.4 Small moves | a move under 5 %, or no change to show | left out |
| UC-14.5 Panel | the Prices tab of an active league | the panel is above the rest; choosing a currency opens its chart even when a search or category hid its row; with nothing to list, there is no panel |

UC-14.5 is display only, checked in a browser at 375 and 1280 px.
