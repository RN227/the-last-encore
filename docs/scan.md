# Board scan

The board scan refreshes `data/bands.json` from public sources and opens a preview pull request instead of pushing straight to `main`.

## Schedule

- Workflow: `.github/workflows/daily-scan.yml` (`Board scan`)
- Cron: `0 6 */2 * *` (06:00 UTC every other day)
- Manual: Actions → **Board scan** → **Run workflow** (`workflow_dispatch`)

## Secrets

| Secret | Required | Used for |
| --- | --- | --- |
| `TICKETMASTER_API_KEY` | Yes for live Ticketmaster dates | Discovery API attraction scans |
| `SETLISTFM_API_KEY` | Optional | Fill missing European last-played rows only |
| `GITHUB_TOKEN` | Provided by Actions | Commit + open/update the scan PR (`GH_TOKEN`) |

Without a Ticketmaster key the scan still runs Google News RSS and the few official date parsers; previous Ticketmaster dates are left unchanged.

## Sold-out flags

`soldOut` is inventory state, not Ticketmaster Discovery sale-window state.

- Official/partner pages (and previous board data) may set `soldOut: true`.
- `soldOut` is cleared only when an official/partner page explicitly shows tickets available for that night, or when the show is removed/cancelled and drops off the board.
- Ticketmaster Discovery `dates.status.code`:
  - `onsale` / `offsale` → leave `soldOut` unchanged (`onsale`/`offsale` describe the sale window, not remaining inventory).
  - `cancelled` → drop the date.
  - `rescheduled` / `postponed` → keep the date, no `soldOut` change.
- If `soldOut` is true, `onSale` is forced false.
- The scan summary still counts sold-out flips; with this rule those flips should only come from official/partner pages.

## Repo setting

Enable **Settings → Actions → General → Allow GitHub Actions to create and approve pull requests**. The scan workflow needs `pull-requests: write` so it can open or update the preview PR from `scan/board-refresh`.

## What a successful run does

1. `npm ci` on Node 22, then `npm run refresh`.
2. If `data/bands.json` is unchanged aside from `scannedAt`, the job exits.
3. Otherwise it force-updates branch `scan/board-refresh` from `main`, commits as `RN227 <10534388+RN227@users.noreply.github.com>` with message `chore: refresh tour board (YYYY-MM-DD)`, and creates or edits a PR titled `Board scan YYYY-MM-DD` whose body is `scan-summary.md`.

IndexNow is **not** part of this workflow. `.github/workflows/indexnow.yml` pings IndexNow when `data/bands.json` lands on `main`.

## Local refresh

```bash
npm run refresh
```

Writes `data/bands.json` and `scan-summary.md` (gitignored). Do not commit live API keys.
