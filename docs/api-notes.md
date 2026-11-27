# API notes (read 2026-11-27)

Source: https://www.pathofexile.com/developer/docs (overview, /authorization, /reference).

## Currency exchange (what this project uses)

- `GET https://web.poecdn.com/api/currency-exchange[/<realm>][/<id>]`
- Realm: `poe2`, `xbox`, `sony`; PC PoE1 when omitted.
- `id`: unix timestamp truncated to the hour. Omitted = first hour of history (PoE2: 1733515200, 2024-12-06).
- History only: the current hour is never available. If `next_change_id` equals the id you sent, wait for the next hour.
- Listed under scope `service:cxapi`, but the docs say it "can also be accessed publicly". Confirmed with a request on 2026-11-27: HTTP 200, ~1,650 markets per hour across leagues.
- Each market: `league`, `market_id` (`A|B`), `market_pair`, and per-side `volume_traded`, `lowest_stock`, `highest_stock`, `lowest_ratio`, `highest_ratio`.
- **Unpublished hour = HTTP 404** with body `{"next_change_id": <same id>, "markets": []}` (the docs only mention the same-id case, not the 404). Seen 2026-11-27 12:48 UTC: the 11:00 hour was there, 12:00 was not.
- That 404 carries `cache-control: max-age=31535995` (one year) and comes through Akamai. So don't ask for an hour before it ends; the ingester checks the clock first.
- The public endpoint returned **no `X-Rate-Limit-*` headers** in these tests. The client still reads them if they appear, and keeps a 1 s minimum gap between requests.
- Size: ~1,700 markets and ~80 KB gzipped per hour (30 hours = 2.4 MB).
- Item ids are metadata paths (`Metadata/Items/Currency/...`). A readable name map is still TODO.

## Not available for this project

- **OAuth registration is closed**: "We are currently unable to process new applications."
- Public Stash Tab API (`service:psapi`) is **PoE1 only** and needs a confidential OAuth client.
- League ladders (`service:leagues:ladder`) support `poe2` but also need an OAuth client.

## Rules

- User-Agent: `OAuth {$clientId}/{$version} (contact: {$contact}) ...`
- Dynamic limits via `X-Rate-Limit-Policy`, `X-Rate-Limit-Rules`, `X-Rate-Limit-{rule}`, `X-Rate-Limit-{rule}-State`. A 429 carries `Retry-After`.
- Public apps must show: "This product isn't affiliated with or endorsed by Grinding Gear Games in any way."
- No commercial revenue from GGG IP. Only documented endpoints (Terms of Use 7i).
- Not checked yet: whether "PoE"/"Path of Exile" may appear in the project name; the Terms of Use page itself.
