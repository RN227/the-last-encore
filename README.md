# The Last Encore

Free classic-rock gig board for legends across the EU, UK, and US. Editorial status board, cited band pages, and a board checked regularly. Live at [thelastencore.com](https://thelastencore.com).

## What Stage 1 does

- Tracks Oasis, Robert Plant, Eric Clapton, Mark Knopfler, David Gilmour, Roger Waters, Metallica, Guns N' Roses, Dire Straits, Pink Floyd, and Led Zeppelin.
- Watches the EU, UK, and US: 30 European countries (EU27 plus the UK, Switzerland, and Norway) plus a live US region tab for verified 2027 dates.
- Seeds `data/bands.json` from Ticketmaster for acts with a Ticketmaster listing (when keyed), official artist pages for select acts, Google News for reunion and tour signals, and Setlist.fm for last-played history (when keyed).
- Publishes dates only when a cited Ticketmaster listing or official page backs them.
- Shows Rumour Heating Up only when corroborated major press reaches 70/100.
- Has no accounts, ads, paywall, or tip jar.

## Registry vs scan

- `config/artists.json` is the stable artist registry, including onboarding status, official URLs, artwork, and tribute rules.
- `data/bands.json` is the scanned board. Later watchlists can layer on the registry without rewriting the scan.
- Every listed act is `live` after owner sign-off. Public production lists an act only when `onboardingStatus` is `live` and `ownerSignOff.verifiedOfficialPage` is true. Preview builds can still set `NEXT_PUBLIC_SHOW_PENDING_PREVIEW=true` so any future `pending_signoff` act remains inspectable.

## Scripts

```bash
npm install
npm run refresh
npm test
npm run dev
npm run build
```

`npm run refresh` writes `data/bands.json`. If Ticketmaster or Setlist.fm keys are unset, the scan still runs official pages for select acts and Google News signals.

## Honesty rule

Every date and headline on the board must come from a cited public source. If nothing verified is on the books, the band page says so.
