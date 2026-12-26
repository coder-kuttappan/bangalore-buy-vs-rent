# Porting the calculator to another city

This repo stays Bangalore-only, so a new city lives in your own fork. This page lists every place the code assumes Bangalore, so you can port it in one pass. Comment on the "Start a fork for another city" issue when you start, so two people don't port the same city, and we'll link your fork from the README.

The engine (`src/lib/calc.js`, `src/lib/scenario.js`) has nothing city-specific in it. What changes is data, a few rules, and names.

## 1. Data you need to research

These are the slow part. Everything else is search-and-replace.

| What | Where | Notes |
|---|---|---|
| Areas: centre, price per sq ft (low, mid, high), rents, rent for a new gated flat, price growth, confidence | `src/data/areas.js` (`AREAS`) | Keep the same fields. `growthByType: true` marks growth set by market type rather than measured. Describe your sources in words in a research note like `data-research-2026-06.md`; never name or quote listing websites. |
| One plain-language paragraph per area | `src/data/areaAbout.js` | Shown on the area pages. Every area in `AREAS` needs one. |
| Official city house-price index | `src/data/hpi.js`, updated by `scripts/update_hpi.py` | RBI's House Price Index covers a handful of major cities. If yours has a column in RBI's spreadsheet, change the column match in `bangalore_series()` in `update_hpi.py`. If it doesn't, you need another official anchor for `CITY_APPRECIATION`. |
| Ward or neighbourhood boundaries for the map | `scripts/build-map.mjs` (`SOURCE`, `AREAS`, `WARD_GROUPS`, `NO_ESTIMATE`) | Writes `public/map.json`. DataMeet's Municipal_Spatial_Data has boundaries for several Indian cities. The script's own `AREAS` list repeats each area's centre and the ward-name fragments that mean "this is the area". |
| Named housing projects for the quote picker | `scripts/fetch-projects.mjs` (`BBOX`) | Writes `public/projects.json` from OpenStreetMap. Change the bounding box. |

## 2. Rules that depend on the state or city

All in `src/markets/india.js` (`MARKET`). The header comment there lists what isn't in it yet.

- `cost.stampDutyPct`, `cost.registrationPct`: Karnataka's rates today. Use your state's.
- `recurring.propertyTaxPerSqftAnnual`: a Bangalore (BBMP) ballpark.
- `recurring.maintenancePerSqftMonthly`: typical gated-society maintenance.
- `renting.securityDepositMonths`: Bangalore asks 6 to 10 months; most cities ask far less.
- `tax.hraCapPctOfBasic`: the HRA exemption cap, 50% of basic for cities on the metro list and 40% elsewhere. The comment in the file explains Bangalore's move to the 50% list; check which list your city is on.
- `id`, `city`: names.

Income-tax rules (section 24b, regimes, capital gains) are national; leave them unless you're porting to another country, in which case also see `src/lib/format.js` for lakh and crore formatting.

## 3. Copy that names Bangalore or Karnataka

Search for these and rewrite the sentences, not just the word:

```bash
grep -rn -i "bangalore\|bengaluru\|karnataka\|bbmp" src scripts worker/src mcp/src index.html skill .github README.md
```

The main spots: `index.html` (title, description, social card), `src/App.jsx` (header, city answer, share text), `src/Explore.jsx` and `src/Assumptions.jsx` (stamp duty and registry notes), `src/lib/areaPage.js` (area page titles and text), `src/AreaMap.jsx` (map label), the MCP tool descriptions in `mcp/src/index.js`, the skill in `skill/`, and the issue form in `.github/ISSUE_TEMPLATE/`.

`public/og.png` (the social preview image) and `docs/screenshots/` show Bangalore too.

## 4. Addresses and accounts

These point at this project's own site and services. Change them to yours, or remove what you don't run.

| What | Where |
|---|---|
| Site address | `public/CNAME`, `public/robots.txt`, `index.html` (canonical, og:url, og:image), `SITE` in `src/lib/areaPage.js` and `mcp/src/index.js` |
| Search Console verification tag | `index.html` (`google-site-verification`): delete it |
| Page-view counter | the GoatCounter snippet at the end of `index.html`: delete it or use your own |
| Shared-quotes API | `.env.production` (`VITE_QUOTES_API`), `worker/wrangler.jsonc` (`ALLOWED_ORIGINS`, D1 database id), `BOUNDS` in `worker/src/quotes.js` (rejects quotes outside the city), and `QUOTES_API` in `.github/workflows/reminders.yml` |
| MCP server | `mcp/wrangler.jsonc`, the address in `README.md`, `mcp/README.md` and the skill, and `server.json` / `glama.json` at the root if present |
| Repo links | `REPO_URL` in `src/App.jsx`, the footer in `src/lib/areaPage.js`, `mcp/src/index.js` |
| Author credit | the "Coder Kuttappan" link in `src/App.jsx`: credit yourself, and keep the MIT licence notice |

The quotes worker and MCP server are optional. Without `VITE_QUOTES_API` the site still works; the shared-quotes button just has nowhere to send to.

## 5. Check it

```bash
npm install
npm test          # the engine tests should pass unchanged
npm run lint
npm run build     # writes one page per area and the sitemap
npm run preview   # http://localhost:4173
```

Some tests in `test/` use Bangalore area names (Whitefield, HSR Layout). Point them at areas in your data.

GitHub Pages deploys on every push to `main` (`.github/workflows/deploy.yml`). Turn Pages on in your fork's settings, and turn off or edit `.github/workflows/reminders.yml`, which opens issues on a schedule.
