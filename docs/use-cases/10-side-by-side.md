# Use cases · 10 Side by side

## Goals

| Goal | Met when | Cases |
|------|----------|-------|
| G1 Compare currencies without scrolling back | at 1280 × 800 the chart is fully visible whichever row is chosen | 1, 2 |
| G2 Nothing lost on small screens | no sideways page scroll at 375 px, and prices still come before the chart | 3, 4 |

## Cases

Actor: a player looking at the page. All are display only, checked in a browser.

| Case | Given | Then |
|------|-------|------|
| UC-10.1 Side by side | 900 px or wider | the list is on the left, the chart and converter on the right |
| UC-10.2 Chart stays | the list scrolled to its last row, and that row chosen | the chart shows that currency and is still in view |
| UC-10.3 Narrower screens | 641 to 899 px, or 375 px | one column, in the order given in the spec; the page does not scroll sideways |
| UC-10.4 Keyboard | no mouse | focus follows the order on screen, and the farming strip can be scrolled |
