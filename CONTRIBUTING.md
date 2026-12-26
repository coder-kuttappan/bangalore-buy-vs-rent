# Contributing

Thanks for looking. This file covers helping with the data, running the project, how it's laid out, and keeping the data fresh. For how the numbers work, see [docs/methodology.md](./docs/methodology.md).

## Help with the data (no code needed)

Every price and rent is a researched estimate, so real numbers from people who live here help most.

- **On the site:** open your area, enter your real rent or price, and add your quote. It's anonymous and goes into the open dataset; an area shows its median once it has five.
- **On GitHub:** the pinned issue lists the areas we're least sure of. Comment there, or open a "Rent or price report" from **New issue**. Describe where a number came from in words; please don't link or copy listing sites.

Want to write code? Issues labelled [`good first issue`](https://github.com/coder-kuttappan/bangalore-buy-vs-rent/labels/good%20first%20issue) are small and self-contained. Porting to another city? Fork it, follow [docs/new-city.md](docs/new-city.md), and comment on the "Start a fork for another city" issue so we can link it.

## Run it locally

You need Node 22 or later.

```bash
npm install
npm run dev       # http://localhost:5173
npm test          # engine, link and quote tests (Node's built-in runner)
npm run lint
npm run build     # production build to dist/, plus one share page per area
npm run preview   # serve the build at http://localhost:4173
```

Every push to `main` deploys to GitHub Pages ([`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml)). The deploy runs `npm test` first, and a failing test stops the site from updating.

## Layout

| Path | What's there |
|---|---|
| `src/lib/calc.js` | The engine: `simulate()` (month-by-month net worth), `findBreakEven()`, the growth tipping point |
| `src/lib/scenario.js` | Defaults, the shareable link format, the three money cases, `compareAreas()` |
| `src/data/areas.js` | Every area's prices, rents, growth and confidence, and the RBI anchoring |
| `src/data/hpi.js` | RBI House Price Index series |
| `src/markets/india.js` | India-specific costs, tax and norms |
| `src/App.jsx`, `src/Deck.jsx`, `src/MapPanel.jsx`, … | The page |
| `scripts/` | Map build, share pages, OpenStreetMap project list, RBI update, reminders |
| `worker/` | Shared-quotes API (Cloudflare Worker + D1) |
| `mcp/` | MCP server for AI assistants (Cloudflare Worker, read-only) |
| `skill/` | Agent skill for Claude and ChatGPT |
| `test/` | Tests |

## Keeping the data fresh

- **RBI index:** download the House Price Index spreadsheet from RBI's data portal, run `python3 scripts/update_hpi.py <file>`, then `npm test`.
- **Map:** `node scripts/build-map.mjs` downloads the ward boundaries and rebuilds `public/map.json`. Run it after adding or renaming an area.
- **Project names:** `node scripts/fetch-projects.mjs` refreshes the OpenStreetMap list behind the project picker.
- **Reminders:** a scheduled job ([`.github/workflows/reminders.yml`](./.github/workflows/reminders.yml)) opens an issue when a new RBI quarter should be out, or when shared quotes are waiting for review.

## Shared quotes (`worker/`)

```bash
cd worker
npm run dev               # local API
npm run review            # list held quotes; approve, approve-unnamed or reject them
npm run stats             # daily tally
npx wrangler deploy       # deploy
```

The worker imports the area list from `src/data/areas.js`, so redeploy it after adding areas.

## MCP server (`mcp/`)

```bash
cd mcp
npm install
npm run dev               # http://localhost:8787/mcp
npx @modelcontextprotocol/inspector   # connect to the URL above, then list tools
npx wrangler deploy
```

It imports the same engine and data as the site, so its answers always match the page.

## Ground rules

- **Never name, link or quote property listing websites** in code, comments, commits or docs. Describe sources generically ("listings run ~15% above registry").
- Every number shown to a visitor comes from the engine; don't hard-code results in copy.
- Plain language: "breaks even", not "pulls ahead"; years rounded to the half year; rupees in Indian style (₹1.2 Cr, ₹45 L).
- Add or update a test for any change to the engine or the data.
