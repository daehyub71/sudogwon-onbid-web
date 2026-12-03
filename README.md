[English](README.md) | [한국어](README_KO.md)

# sudogwon-onbid-web

Live: https://sudogwon-onbid-web.50vibelog.workers.dev

A static map site that shows public real-estate auction items (온비드, KAMCO) in the Seoul metropolitan area (Seoul · Gyeonggi · Incheon) on top of new rail lines — under construction, planned, and proposed.

- Data: the daily feed of the sister repository [`daehyub71/sudogwon-onbid`](https://github.com/daehyub71/sudogwon-onbid) (`data` branch, updated every weekday at 08:30), and the public data of [`seoul-rail-progress`](https://seoul-rail-progress.vercel.app).
- **No recommendations, no rankings, no ratings.** The site only shows facts from the feed. The one derived value is the minimum bid rate: `minimum bid price ÷ appraised value`.
- This is not an official source. Check the original listing on Onbid before bidding.

## Features

- **Filters**: province/city, district, use, minimum bid price, number of failed auctions, bid closing date, negotiated (private) sale possible, and distance from new rail stations (0.5 / 1 / 2 km).
- **Item view**: one card per property. The feed has one line per bidding round, so rows with the same property management number are grouped, and the bidding rounds are shown in a table.
- **Minimum bid rate**: `minimum bid price ÷ appraised value`, shown with the formula next to it. Blank when either value is missing.
- **Map and list**: on phones, switch between the map and the list with tabs.

## Stack

- Next.js 16 (static export) · React 19 · TypeScript (strict) · Tailwind CSS 4
- react-leaflet · supercluster
- Vitest (tests)
- Hosting: Cloudflare Workers (static assets)

## Run it yourself

```bash
npm install
npm run prepare-data   # fetch the feed and rail data into public/data/site.json
npm run dev            # local development server
```

The production build is `npm run build` (runs `prepare-data`, then `next build`).

Checks: `scripts/verify.sh` runs lint, typecheck, test and build in order, prints one line per step, and writes full logs to `.verify/`.

## Base map

- If the environment variable `NEXT_PUBLIC_CARTO_KEY` is set (a CARTO basemaps key), the map uses CARTO Positron.
- Without it, the map uses the OpenStreetMap standard tiles, shown in greyscale.
- The CARTO key is a public key, so restrict it to the site domain in the CARTO dashboard. Never commit the key value to the repository.

## Updates

Cloudflare Workers (static assets) is connected to this repository. When the daily collection in the sister repository finishes, it sends a deploy hook and the site is rebuilt.

## Data sources and attribution

- Auction data: Onbid (한국자산관리공사, Korea Asset Management Corporation), via the Public Data Portal (공공데이터포털).
- Road address data (coordinates): Ministry of the Interior and Safety, 주소정보 내비게이션용DB.
- Base map: © OpenStreetMap contributors · © CARTO.
- Rail construction status: 수도권 철도 공사 현황 (`seoul-rail-progress`).

## Limits

- Coordinates are approximate. Items placed at the centre of a legal-dong or district are not at the building's location.
- Some matches can be off, because Onbid may still show pre-reorganisation district names.
- The site reflects the feed as of its last daily update. If the feed is not updated on a given weekday, the previous data stays.
- The site is not authoritative. Check the original listing on Onbid before acting on anything.

## License

[MIT](LICENSE)
