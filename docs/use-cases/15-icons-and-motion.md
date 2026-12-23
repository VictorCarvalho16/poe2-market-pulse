# Use cases · 15 Item icons and motion

| Goal | Met when | Cases |
|------|----------|-------|
| G1 Recognise an item by its picture | every item in the three lists shows its icon beside its name | 1, 2, 9 |
| G2 No extra work for the player | one command brings the icons, and only the missing ones | 3, 5, 6, 11 |
| G3 Nothing depends on the icons | prices and page work the same without them | 4, 5, 7, 9 |
| G4 Only safe files | nothing but images, nothing outside the icons folder | 2, 4 |
| G5 Motion that explains | each motion shows what changed or where it went, and none runs for a player who asked for less motion | 8, 10 |

| Case | Given | Then |
|------|-------|------|
| UC-15.1 Which items | the currency, farming and names lists | every id once |
| UC-15.2 Art path | the path of an item's art | its address and a flat file name, different for different paths; a path outside `Art/2DItems/`, with `..` or of another type is refused |
| UC-15.3 Download | items without an icon | each picture is downloaded once, even when items share it; `icons.json` maps every item to its file; a second run makes no request; a new item brings only its own picture |
| UC-15.4 Trouble | a picture that fails, is not an image, has a refused path, or an item the source does not know | it is counted, named and not saved; the rest goes on; the next run tries again. After 5 requests in a row without an answer it stops asking, so `npm start` is not held up. When the source itself fails, the icons already there stay |
| UC-15.5 Refresh | `refresh` | icons come after `price`, also when some hours failed; trouble with them is reported and does not change the exit code; `sync` stopping with an error stops them too |
| UC-15.6 Price keeps them | `price` with icons already there | `icons/` and `icons.json` are still there |
| UC-15.7 Page without icons | `icons.json` missing, unreadable, in another shape, or no answer | no icons and no error; an entry that is not a plain `.webp` file name is ignored |
| UC-15.8 Pinning | a star pressed | the row slides to its place where the browser can; with less motion asked for, or no support, it changes at once. The change happens exactly once either way |
| UC-15.9 Display | the price table, movers, farming, drops, chart header and spreads | the icon is beside the name at the size of the spec; names do not move as pictures arrive; a picture that fails to load leaves no broken image |
| UC-15.10 Fades | a chart opened on a phone, or another display currency | a 150 ms fade; none with less motion asked for |
| UC-15.11 Long download | the first run, which takes minutes | it says how many pictures are done, every 50 and at the end. Stopped half way, the icons it brought already show on the page, and the next run goes on from there |

UC-15.9 and UC-15.10 are display only, checked in a browser at 375 and 1280 px.
