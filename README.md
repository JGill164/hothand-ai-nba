# HotHand Analytics · v3.1

Open the extracted **HotHand** folder in VS Code. The correct folder contains `package.json`, `api`, `server` and `src` side by side.

## Run locally

Use **Node.js 24.x** with npm. Run these commands from the VS Code terminal.

```bash
node --version
npm ci
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) or the address Vite prints. The same command starts React and the local API. No Python environment, provider key, separate database or Render service is required. VS Code tasks are also included under **Terminal → Run Task**.

The included snapshot lets you open the dashboard immediately. A connection to ESPN is needed for updates. Local startup and production builds never wait for a season download.

## Navigation and controls

The main links sit in the top bar on wider screens. Open the menu with the top-left button or press `[`. Select **Pin sidebar** on desktop to keep it visible. Either collapse button restores the full-width workspace. A desktop pin is remembered locally. Phones and tablets always start with the drawer closed.

Use **Esc** or click the backdrop to dismiss the menu, search or game details. Press `/`, **⌘ K** or **Ctrl K** to find players and teams. Use the arrow keys to select a result and Enter to open it.

Select a player or team column heading to sort the whole list. Select it again to reverse the order. Missing stats stay last. The directory headings stay visible as you scroll, and you can swipe sideways while keeping names on screen. In **Predictions**, an empty saved journal opens on **Season replay**, which shows reconstructed results. **Saved picks** remains separate.

## Explore the app

- **Overview** shows the scoreboard, player spotlight, HotHand Index, form changes and team power rankings. Switch Hot to Cold or choose a player in the ranking to update the spotlight. The small arrows open profiles.
- **Live Games** covers the full selected slate. Open a score for a game report. Where ESPN supplies a reconciled play history, the box score also shows scoring runs, the margin chart and the longest current streak of three or more made field goals.
- **Players** includes every current roster entry. Select Active rankings to match the eligibility rules on the overview. Press `/` from any page to find a player or team. A player profile includes recent production, opponent and teammate splits, next-appearance estimates, shooting and a game log.
- **Teams** ranks clubs by Elo. Select a team for the current roster. Historical appearances keep the team each athlete actually played for.
- **Predictions** contains previews, player projections, scored picks and the season replay. These are separate records. The date control changes the game slate. Rankings and player projections always use the latest available season.
- **Research Lab** has player comparison, team matchup, league trends, Player DNA, age analysis and a tool for comparing user-entered stat lines. The last tool reports actual historical counts. It has no sportsbook feed.
- **Model Performance** shows walk-forward results, baselines and the index definition. See [model notes](MODEL.md) for formulas, samples and limitations.
- **Watchlist** saves starred players. Adjust the slider to set an index alert. The bell and overview display qualifying active players as season stats update. There are no push notifications.

### What stays on this device

The sidebar preference, stars, alert preferences and pregame picks are stored by browser and site origin. They do not follow you from localhost to a deployment or across devices. Clearing site data removes them. Private browsing and storage limits can prevent persistence.

A verified same-day scoreboard and a loaded, reconciled season are needed to save picks. Leave the app open on today's slate before tip-off to capture games. A later visit cannot retroactively record them. During a game, scores and boxes update first. The index, projections and picks update after confirmed finals.

### Logo files

[The HH mark](public/hh.svg) is the vector used by the site and favicon. The `brand` folder contains a transparent orange PNG and complete outlined wordmarks for dark and light backgrounds. The mark uses burnt orange `#FF5C22`, a shared curved seam and the diagonal cut between the two Hs. The interface uses Inter and Barlow Condensed, served locally through the npm packages.

## Deploy to the existing Vercel project

This is a replacement project based on GitHub commit `95299c06a7804da0cdf1e12fc807fc0041c82d4c`. The ZIP contains no Git history or credentials.

1. Start from a clean checkout of the existing repository and create a branch, for example `git switch -c live-nba`. Keep any uncommitted work separate.
2. Replace the old application files with the **contents** of this folder at the repository root. Keep the repository's `.git` directory. Include hidden files and remove the retired `backend/`, `src/main.jsx`, `src/style.css` and `src/utils/archetypes.js` from that branch. Do not add a second folder level.
3. Run `npm ci`, `npm test` and `npm run build`. Refresh the bundled data with `npm run sync` before building if it has been sitting for a while. Commit both `data/history.json.gz` and `public/data/` together. Exclude `node_modules` and `dist`.
4. Push the branch to GitHub and check its Vercel preview. Use the project root, the Vite preset, Node 24.x, `npm run build` and output directory `dist`. The API runs from `api/[feed].ts`. This version ignores the old `VITE_API_BASE_URL`. Remove the obsolete setting when switching over.
5. Check `/api/health`, `/api/scores`, `/api/rosters` and `/api/season` on the preview. Expect JSON. Confirm the game date, roster count, last final and a working box score. Merge once those checks pass. Keep the old Render service available until you have verified production and no other client needs it.

Deploy the repository with its API files. Uploading only `dist` to a static host will leave the app on saved data. Existing clients of the former Python routes need to switch to the new endpoints.

The included `vercel.json` requests one daily season refresh at 10:20 UTC on production. Normal page requests also refresh data. Review the schedule if your project already uses cron jobs. See the [Vercel Node documentation](https://vercel.com/docs/functions/runtimes/node-js) and [runtime cache](https://vercel.com/docs/runtime-cache).

## Commands

| Command | What it checks or changes |
| --- | --- |
| `npm test` | Offline tests for parsing, team changes, form, scoring runs, projections, saved picks, clusters, rankings and snapshot consistency |
| `npm run typecheck` | Strict TypeScript checks |
| `npm run build` | Type check, then create the production bundle |
| `npm run preview` | Serve the production bundle and local API together after a build |
| `npm run smoke` | Call ESPN for the current slate, started games and all rosters |
| `npm run smoke -- 2026-12-17` | Repeat a known date with three games |
| `npm run backtest` | Recompute the model results from the bundled box scores |
| `npm run sync` | Update the roster, catch up missing dates and rebuild the saved files |
| `npm run sync -- --full` | Re-fetch the season, including older corrections. This can require hundreds of HTTP requests. |
| `npm run format` | Format project source and tests |

## What refreshes

| Endpoint | Behaviour |
| --- | --- |
| `/api/scores?date=YYYY-MM-DD` | One league date. The browser checks again 15 seconds after a successful response while a game is live, otherwise after 60 seconds. |
| `/api/game?id=401910132` | Team and player box score. Started games refresh on a 15-second delay while open. Live Games requests each started game. |
| `/api/rosters` | Current membership from the ESPN team directory and all 30 roster feeds. The browser checks every 30 minutes. Cached responses and provider delays can extend this. |
| `/api/season` | Replays confirmed regular-season results. The browser rechecks every three minutes, or about once a minute during backfill. |
| `/api/health` | Fast process check, independent of ESPN. It makes no claim about data freshness. |

Times displayed on the site use the device timezone. The default game date changes at 4 a.m. Eastern so late games stay visible after midnight. The season is identified by ESPN's ending year. For example, 2027 represents 2026–27.

### Storage and recovery

The original backend created its data in memory from a fixed player list. This version uses ESPN's public [NBA scoreboard](https://site.api.espn.com/apis/site/v2/sports/basketball/nba/scoreboard), [event summary](https://site.api.espn.com/apis/site/v2/sports/basketball/nba/summary?event=401910132), [team directory](https://site.api.espn.com/apis/site/v2/sports/basketball/nba/teams) and [roster](https://site.api.espn.com/apis/site/v2/sports/basketball/nba/teams/13/roster) endpoints. ESPN hosts the images. The feeds are unofficial integrations. Availability, payloads and timing can change. Check your data and image permissions before broader distribution.

- The browser starts from the latest valid saved response or `public/data` while it requests updates. Separate requests allow scores to load without waiting for rosters. Hidden tabs pause polling. A failure keeps usable data on screen with its timestamp and retries.
- `data/history.json.gz` stores the normalized game ledger. The API keeps changes in memory and also uses Vercel Runtime Cache when deployed. The cache can be evicted. The ZIP and Git checkout only change when you run the sync command.
- Each season update checks today's finals and up to three missed dates. The server retries a timed-out calendar request once if time allows. It checks incomplete boxes again on later updates. If the cache is empty after a long gap, use `npm run sync` and redeploy to shorten catch-up. Restart a running local server after replacing the seed.
- Scores and boxes cover ESPN's NBA slate. Statistical rankings use regular-season finals only. Preseason, postseason, exhibitions and the Cup championship have separate treatment. The workflow skips duplicate IDs, withholds inconsistent rosters, and checks that each side's player points sum to its score.
- If team membership remains old, check `/api/rosters` and the footer timestamp. A missing roster or the same player on two feeds causes that refresh to fail safely. For older provider stat corrections use the full sync.

## Code map

| Location | Responsibility |
| --- | --- |
| `api/[feed].ts` | Same-origin HTTP routes, validation and cache headers |
| `server/espn.ts`, `espn-schema.ts`, `normalize.ts` | Provider requests, source shapes and conversion |
| `server/history.ts`, `storage.ts`, `cache.ts`, `feeds.ts` | Reconciliation, incremental updates, persistence and caching |
| `shared/` | Domain types, date rules and model formulas |
| `server/season.ts`, `players.ts`, `evaluate.ts` | Chronological replay, player summaries and measured errors |
| `shared/form.ts`, `clusters.ts`, `rotation.ts`, `picks.ts` | Relative form, peer groups, teammate splits and pregame records |
| `server/runs.ts`, `server/challenger.ts` | Credited scoring runs and the regression benchmark |
| `src/hooks/` | Request state, polling, retries and joins by stable ESPN ID |
| `src/pages/`, `src/components/`, `src/styles/` | Page views, shared UI and responsive styles |
| `scripts/`, `tests/` | Manual updates, reproducible evaluation and tests |
