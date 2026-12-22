# Use cases · 13 Easier on a phone

| Goal | Met when | Cases |
|------|----------|-------|
| G1 Same screen after a reload | the tab survives a reload and can be shared | 1 |
| G2 No long scroll | a chart, a spread or a drop is on the screen after one tap | 2, 3, 4 |
| G3 Easy to tap | the star is at least 44 × 44 px on a phone | 5 |

| Case | Given | Then |
|------|-------|------|
| UC-13.1 Tab in the link | Prices, Plays or Drops chosen | the URL keeps it; a missing or unknown tab opens Prices |
| UC-13.2 Chart in the list | up to 640 px, a currency tapped | its chart opens under its row, both in view; tapping it again closes it; tapping another moves it there |
| UC-13.3 Compact spreads | up to 640 px, the Plays tab | each spread is one closed card that opens to show its orders |
| UC-13.4 Drops tab | the Drops tab | the drops and the bases, without the spreads |
| UC-13.5 Star | any width | at least 44 × 44 px up to 640 px, 32 × 32 px above; pinning still does not select the row |

UC-13.1 has tests. The others are display only, checked in a browser at 375 and 1280 px.
