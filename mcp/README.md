# Buy vs Rent Bangalore: MCP server

Lets Claude, ChatGPT and other AI assistants answer buy-vs-rent questions from the same data and arithmetic as [the site](https://buyvsrent.coderkuttappan.com). Read-only: nothing is stored, no login, no visitor data.

## Tools

| Tool | What it does |
|---|---|
| `list_areas` | Every area with its typical price, rent, EMI and break-even years in all three cases |
| `get_area` | One area in detail, with its three nearest areas |
| `calculate` | Break-even and 10-year net worth for your own price, rent, down payment, loan rate or growth view |
| `methodology` | Assumptions, sources and caveats |

## Connect

Address: **`https://buyvsrent-mcp.green-shape-a4ed.workers.dev/mcp`** (no sign-in).

- **Claude:** Customize → Connectors → Add custom connector, and paste the address above.
- **ChatGPT:** add it as a custom app (MCP server) from the apps settings; read-only connectors work on Plus and Pro.
- **Claude Code:** `claude mcp add --transport http buy-vs-rent https://buyvsrent-mcp.green-shape-a4ed.workers.dev/mcp`

## Run and deploy

```bash
npm install
npm test                               # calls every tool in-process, no network
npm run dev                            # http://localhost:8787/mcp
npx @modelcontextprotocol/inspector    # connect to the URL above, then list tools
npx wrangler deploy
```

Every push to `main` publishes the server through Cloudflare Workers Builds, so it carries the same area figures as the site. `npx wrangler deploy` is only needed if that build fails.

Built on the official MCP TypeScript SDK (`@modelcontextprotocol/server`), served statelessly over streamable HTTP from a Cloudflare Worker with no data bindings or secrets. Requests are capped at about 300 a minute per Cloudflare location.

## Directory listings

[`server.json`](../server.json) (for the official MCP Registry) and [`glama.json`](../glama.json) (for Glama) at the repo root describe this server for MCP directories. When the server changes, bump `version` in `server.json` together with the version in `src/index.js` (a test checks they match), then publish again with `mcp-publisher publish` from the repo root.
