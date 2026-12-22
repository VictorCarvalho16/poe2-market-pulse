#!/bin/sh
# `npm start`: updates everything, then opens the page.
# A step that fails (offline, for instance) is reported and the rest goes on, so the page
# always opens with the newest data there is. Behaviour: UC-09.12.

cd "$(dirname "$0")/.." || exit 1
url=http://localhost:5173

echo "== Code"
git pull --ff-only origin main || echo "! The code was not updated. Going on with the current version."

echo "== Packages"
npm run setup || echo "! The packages were not updated. Going on with the installed ones."

echo "== Prices"
npm run refresh || echo "! The prices may be old or incomplete: the reason is above. Run npm start again later."

echo "== Page"
# A second copy would take another port, where the browser keeps no favourites or settings.
if curl -s -m 5 "$url" | grep -q "PoE2 Market Pulse"; then
  echo "The page is already running: reload $url"
else
  echo "Press Ctrl+C to stop."
  npm run dev -- -- --open --strictPort
fi
