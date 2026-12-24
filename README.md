# Encore

Free European tour and reunion radar for nine classic-rock legends. Dark-vinyl status board, cited dossiers, calendar files, and a daily scan.

## What v1 does

- Tracks Oasis, Mark Knopfler, Robert Plant, David Gilmour, Roger Waters, Metallica, Dire Straits, Pink Floyd, and Led Zeppelin.
- Watches 30 European countries: EU27 plus the UK, Switzerland, and Norway.
- Seeds `data/bands.json` from Google News RSS, official date pages, and Ticketmaster when `TICKETMASTER_API_KEY` is set.
- Scores press signals from 0–100. Tribute and cover-band noise is filtered out.
- Has no accounts, ads, paywall, tip jar, or tracking.

## Registry vs scan

- `config/artists.json` is the stable artist registry (`id`, `slug`, `name`, `aliases`, `watchType`, `relatedIds`).
- `data/bands.json` is the scanned board. v2 watchlists can layer on the registry without rewriting the scan.

## Scripts

```bash
npm install
npm run refresh
npm test
npm run dev
npm run build
```

`npm run refresh` writes `data/bands.json`. If Ticketmaster is unset, the scan still runs Google News RSS and official date pages.

## Honesty rule

Every date and headline on the board must come from a cited public source. If nothing verified is on the books, the dossier says so.
