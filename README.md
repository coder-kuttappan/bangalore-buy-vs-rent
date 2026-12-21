# Buy vs Rent Bangalore

**How many years until buying a flat beats renting it, area by area across Bangalore.** No broker, no agenda.

**→ [buyvsrent.coderkuttappan.com](https://buyvsrent.coderkuttappan.com)**

![The home page: the city answer, a deck of area cards and the map](docs/screenshots/home.png)

Most buy-vs-rent calculators assume one growth rate and ignore tax, transaction costs and what you do with the money you save by renting. This one models them, shows how sure it is about each area, and says plainly what it leaves out.

**Ask Claude or ChatGPT instead:** add the connector `https://buyvsrent-mcp.green-shape-a4ed.workers.dev/mcp` and **[download the skill](https://github.com/coder-kuttappan/bangalore-buy-vs-rent/releases/latest/download/buy-vs-rent-bangalore.skill)** ([.zip for ChatGPT](https://github.com/coder-kuttappan/bangalore-buy-vs-rent/releases/latest/download/buy-vs-rent-bangalore-skill.zip)), then ask "should I buy or rent in Whitefield?" in plain words. [How it works ↓](#use-it-from-claude-or-chatgpt)

> **Estimates, not quotes.** Every price, rent and growth figure is researched, not quoted. It shows the shape of the trade-off, not a verdict. Get real numbers for your own flat before deciding.

## How to use it

**1. Read the city answer.** The page opens with how long buying takes to break even in most of Bangalore, in three cases. Renting usually costs less each month than owning, and what you do with that difference decides the answer:

| If the difference… | Buying breaks even… |
|---|---|
| goes into an FD | after several years (the fair default) |
| gets spent | quickly, because an EMI forces you to save and rent doesn't |
| goes into mutual funds | usually not within 25 years: renting wins |

**2. Find your area.** Pick 1, 2 or 3 BHK, then swipe through the area cards (fastest break-even first), search for an area by name, or tap it on the map. Teal areas are where buying wins sooner; indigo, where renting wins for longer.

**3. Open it and make it yours.** An area's page shows its answer, its price, EMI and cash needed upfront, and how the answer moves over time.

<img src="docs/screenshots/area.png" alt="An area's page: the answer, the three cases, net worth over time and the settings" width="100%">

- **Edit numbers:** put in a real quote's price and rent, change the down payment or flat size.
- **What would change this?** Switch between FD, spending and mutual funds, and test faster or slower price growth. The page tells you the growth rate at which the answer flips.
- **Decided to buy?** Compare the area with its three nearest neighbours.
- **Share this answer** sends a link to exactly what's on screen.

**4. Got a real quote? Add it.** Quotes are shared anonymously into an open dataset that helps the next person see what flats really cost.

<img src="docs/screenshots/phone.png" alt="The page on a phone" width="300">

## What it counts

- Down payment, stamp duty, registration, GST on under-construction flats, interiors
- EMI, maintenance and property tax, rising every year; rent rising every year
- The security deposit's lost returns
- Tax on both sides: home-loan interest deduction and HRA under the old regime, FD interest at your slab, capital-gains tax when either side cashes out
- 63 areas covering every ward of the city map, each with a confidence label

**Not counted:** schools, commute, the flat itself, renting the flat out, floating interest rates, price swings, and how long a flat takes to sell. Full detail in **[docs/methodology.md](docs/methodology.md)**.

## Where the numbers come from

- **City price growth:** the RBI House Price Index, built from registered sale values. Only the city average is official; differences between areas come from listing trends.
- **Area prices and rents:** research from public listings and market reports (which run above registered values), cross-checked against registry data where it's published.
- **Shared quotes:** real quotes from visitors. An area's median appears once it has five.
- **Map:** ward boundaries from DataMeet, street map from OpenStreetMap.

## Use it from Claude or ChatGPT

- **[MCP server](mcp/)**: four read-only tools (`list_areas`, `get_area`, `calculate`, `methodology`) that run the same data and arithmetic as the site. Add `https://buyvsrent-mcp.green-shape-a4ed.workers.dev/mcp` as a custom connector in Claude (Customize → Connectors → Add custom connector) or ChatGPT.
- **[Skill](skill/buy-vs-rent-bangalore/)**: instructions, in the Agent Skills format both assistants read, for explaining the answers honestly. **[Download the skill](https://github.com/coder-kuttappan/bangalore-buy-vs-rent/releases/latest/download/buy-vs-rent-bangalore.skill)** and upload the file as it is (in Claude: Plugins → Skills). It's a zip under another name, so Safari leaves it alone. For ChatGPT, use the **[.zip](https://github.com/coder-kuttappan/bangalore-buy-vs-rent/releases/latest/download/buy-vs-rent-bangalore-skill.zip)**; Safari unzips that one automatically, so if you get a folder, right-click it, choose Compress, and upload the .zip it makes. The skill gets its numbers from the connector above, so add both.

## Privacy

The calculator runs in your browser and sets no cookies. Two counters see your visit, and neither loads if your browser sends Do Not Track or Global Privacy Control:

- **GoatCounter**, the same privacy-friendly counter the other Coder Kuttappan tools use, records each page view: the page, the referring site, browser and system, language, screen width and approximate country. It doesn't store your IP address and keeps no identifier in your browser.
- **The site's own tally** keeps a daily count of shares and quotes sent, and of where visits came from (a link's `?ref=` tag, or just the referring site's name, such as linkedin.com). That's a number per day, nothing per visitor.

A shared quote sends only area, flat size, price and/or rent, price tier, an optional project name and the month; never salary, tax or loan details, and IP addresses aren't stored. The street map loads from OpenStreetMap's servers, which see your IP address as any site does.

## Contributing

The most useful help is a real rent or price from your area: add it on the site, or comment on the [pinned issue](https://github.com/coder-kuttappan/bangalore-buy-vs-rent/issues) listing the areas we're least sure of. Small code tasks are labelled [`good first issue`](https://github.com/coder-kuttappan/bangalore-buy-vs-rent/labels/good%20first%20issue).

Running it locally, the project layout, data refreshes and the ground rules are in **[CONTRIBUTING.md](CONTRIBUTING.md)**. AI coding agents: see [AGENTS.md](AGENTS.md).

## Licence

- **Code:** [MIT](LICENSE). Use it, fork it, adapt it for your own city.
- **Shared quotes** (`/quotes.csv` on the quotes service): [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Reuse them freely, crediting "Buy vs Rent Bangalore by Coder Kuttappan".
- **Project and building names** (`public/projects.json`): from [OpenStreetMap](https://www.openstreetmap.org/copyright), under the [ODbL](https://opendatacommons.org/licenses/odbl/). Credit OpenStreetMap contributors and share anything built from the list under the same licence.
- **Ward boundaries:** [DataMeet](https://github.com/datameet/Municipal_Spatial_Data), CC BY 4.0.
- **Area estimates** (prices, rents and growth in `src/data/areas.js`): research estimates. The MIT licence covers the code around them, not these figures, which aren't offered for reuse as a dataset.

## Disclaimer

Arithmetic, not financial advice. Don't make a purchase decision on this tool alone.

Built by [Coder Kuttappan](https://coderkuttappan.com).
