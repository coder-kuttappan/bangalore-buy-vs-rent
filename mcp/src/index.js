// Buy vs Rent Bangalore as an MCP server: lets Claude, ChatGPT and other AI
// assistants answer questions from the same data and the same arithmetic as
// the site. Read-only: nothing is stored, no login, no visitor data.
//
//   POST /mcp   the MCP endpoint (streamable HTTP, stateless)
//   GET  /      a short plain-text note for humans
//
// Deploy with: npx wrangler deploy   (from this folder)

import { McpServer, createMcpHandler } from '@modelcontextprotocol/server'
import { z } from 'zod'
import { AREAS, BHK_PRESETS, CITY_APPRECIATION, DATA_ASOF } from '../../src/data/areas.js'
import { simulate, findBreakEven, BREAK_EVEN_LIMIT_YEARS as LIMIT, appreciationTippingPoint } from '../../src/lib/calc.js'
import { compareAreas, defaultsFor, toSimInputs, investOption, areaScenario, FD_RETURN, EQUITY_RETURN } from '../../src/lib/scenario.js'

const SITE = 'https://buyvsrent.coderkuttappan.com'
const KINDS = {
  fd: `the monthly difference goes into a fixed deposit (${FD_RETURN}% a year, taxed yearly at the slab)`,
  spend: 'the monthly difference is spent, not saved (the down payment still sits in an FD)',
  equity: `the monthly difference goes into equity mutual funds (${EQUITY_RETURN}% a year, taxed on exit)`,
}
const BHKS = BHK_PRESETS.map((b) => b.label)
const round = (n, d = 1) => (n === null || n === undefined ? null : Math.round(n * 10 ** d) / 10 ** d)
const years = (be) => (be === null ? `not within ${LIMIT} years` : round(be))

// "hsr", "HSR Layout", "btm" -> the area; null if nothing matches or blank
function findArea(q) {
  const t = q.trim().toLowerCase()
  if (!t) return null // a blank name would otherwise match the first area
  return AREAS.find((a) => a.name.toLowerCase() === t)
    ?? AREAS.find((a) => a.name.toLowerCase().startsWith(t))
    ?? AREAS.find((a) => a.name.toLowerCase().includes(t))
    ?? null
}
const unknownArea = (q) => ({
  isError: true,
  content: [{ type: 'text', text: `No area called "${q}". Areas: ${AREAS.map((a) => a.name).join(', ')}. (Chamarajpet and the old market wards have too few gated flats to estimate.)` }],
})
const json = (data) => ({ content: [{ type: 'text', text: JSON.stringify(data, null, 1) }] })

function km([a, b], [c, d]) {
  const r = Math.PI / 180
  return 6371 * Math.hypot((d - b) * r * Math.cos(((a + c) / 2) * r), (c - a) * r)
}

const CAVEATS = [
  'Arithmetic, not advice. Estimates, not quotes.',
  `Area prices and rents are research estimates as of ${DATA_ASOF}, taken from public listings and registry data. Listing prices run 10–40% above registered values.`,
  `City price growth is anchored on the RBI House Price Index (${CITY_APPRECIATION.officialPct}% a year over ${CITY_APPRECIATION.years} years, to ${CITY_APPRECIATION.asOf}). Area growth figures are the least certain numbers; for many areas they are set by market type, not measured.`,
  'Break-even = the year buying leaves you richer than renting, comparing net worth as if both sides cashed out (home sold, selling costs and capital-gains tax paid). Capped at 25 years.',
  'Not counted: schools, commute, the flat itself, renting the flat out, rate changes, and the security of owning.',
]

function createServer() {
  const server = new McpServer({ name: 'buy-vs-rent-bangalore', version: '1.0.0' })

  server.registerTool('list_areas', {
    title: 'List Bangalore areas',
    description: 'Every Bangalore area the calculator covers, with a typical flat\'s price, rent, the monthly difference between owning and renting, and the years until buying breaks even with renting in each of three cases (difference in an FD, spent, or in equity mutual funds). Use it to compare areas or find where buying makes sense soonest.',
    inputSchema: z.object({ bhk: z.enum(BHKS).optional().describe('Flat size; default 2 BHK') }),
    annotations: { readOnlyHint: true, openWorldHint: false },
  }, async ({ bhk = '2 BHK' }) => {
    const rows = compareAreas(defaultsFor(undefined, bhk), simulate, findBreakEven)
    return json({
      bhk,
      asOf: DATA_ASOF,
      cases: KINDS,
      areas: rows.map((r) => ({
        area: r.name,
        price: Math.round(r.pricePerSqft * defaultsFor(r.name, bhk).sqft),
        pricePerSqft: r.pricePerSqft,
        rentMonthly: r.rentMonthly,
        emiMonthly: Math.round(r.emi),
        rentingSavesMonthly: Math.round(r.gapMonthly),
        breakEvenYears: { fd: years(r.fd.breakEven), spend: years(r.spend.breakEven), equity: years(r.equity.breakEven) },
        priceGrowthPctPerYear: [r.appreciationPct, r.appreciationListingPct],
        confidence: r.confidence,
      })),
      caveats: CAVEATS,
      site: SITE,
    })
  })

  server.registerTool('get_area', {
    title: 'One area in detail',
    description: 'A Bangalore area in detail: price range, rent, growth range and how sure the estimate is, break-even years in all three cases, the price growth at which the 10-year answer flips, and the three nearest areas for comparison. Accepts partial names ("hsr", "btm").',
    inputSchema: z.object({
      area: z.string().describe('Area name, e.g. "HSR Layout" or "whitefield"'),
      bhk: z.enum(BHKS).optional().describe('Flat size; default 2 BHK'),
    }),
    annotations: { readOnlyHint: true, openWorldHint: false },
  }, async ({ area: q, bhk = '2 BHK' }) => {
    const area = findArea(q)
    if (!area) return unknownArea(q)
    const rows = compareAreas(defaultsFor(undefined, bhk), simulate, findBreakEven)
    const row = rows.find((r) => r.name === area.name)
    const base = defaultsFor(area.name, bhk)
    const flip = appreciationTippingPoint(toSimInputs({ ...base, ...investOption('fd', base) }), 0, 30, 14)
    const nearest = rows
      .filter((r) => r.name !== area.name)
      .sort((a, b) => km(area.at, AREAS.find((x) => x.name === a.name).at) - km(area.at, AREAS.find((x) => x.name === b.name).at))
      .slice(0, 3)
      .map((r) => ({ area: r.name, price: Math.round(r.pricePerSqft * base.sqft), breakEvenYearsFd: years(r.fd.breakEven), priceGrowthPctPerYear: [r.appreciationPct, r.appreciationListingPct] }))
    return json({
      area: area.name,
      bhk,
      sqft: base.sqft,
      pricePerSqft: area.pricePerSqft,
      typicalPrice: Math.round(area.pricePerSqft.mid * base.sqft),
      rentMonthly: base.rentMonthly,
      emiMonthly: Math.round(row.emi),
      rentingSavesMonthly: Math.round(row.gapMonthly),
      breakEvenYears: { fd: years(row.fd.breakEven), spend: years(row.spend.breakEven), equity: years(row.equity.breakEven) },
      cases: KINDS,
      equityThresholdPct: row.equityThreshold,
      tenYearFlipGrowthPct: round(flip),
      priceGrowthPctPerYear: { official: area.appreciationPct, askingPriceTrend: area.appreciationListingPct },
      confidence: { pricesAndRents: area.confidence, growth: area.appConfidence, growthSetByMarketType: Boolean(area.growthByType) },
      note: area.notes,
      nearest,
      link: `${SITE}/#a=${encodeURIComponent(area.name).replace(/%20/g, '+')}`,
      caveats: CAVEATS,
    })
  })

  server.registerTool('calculate', {
    title: 'Buy vs rent for your own numbers',
    description: 'Run the calculator on your own flat: give an area plus any of price, rent, down payment and loan rate (anything left out uses the area\'s typical figure). Returns break-even years in all three cases and net worth after 10 years for buying and renting.',
    inputSchema: z.object({
      area: z.string().describe('Area name'),
      bhk: z.enum(BHKS).optional().describe('Flat size; default 2 BHK'),
      sqft: z.number().min(200).max(10000).optional(),
      totalPrice: z.number().min(500000).max(500000000).optional().describe('Flat price in rupees (overrides price per sqft)'),
      pricePerSqft: z.number().min(1000).max(100000).optional(),
      rentMonthly: z.number().min(1000).max(1000000).optional().describe('Monthly rent for the same flat, in rupees'),
      downPaymentPct: z.number().min(10).max(100).optional(),
      loanRatePct: z.number().min(4).max(20).optional(),
      growthPct: z.number().min(0).max(20).optional().describe('Your own house-price growth assumption, % a year'),
    }),
    annotations: { readOnlyHint: true, openWorldHint: false },
  }, async ({ area: q, bhk = '2 BHK', sqft, totalPrice, pricePerSqft, rentMonthly, downPaymentPct, loanRatePct, growthPct }) => {
    const area = findArea(q)
    if (!area) return unknownArea(q)
    const base = areaScenario(defaultsFor(area.name, bhk, sqft), area.name)
    const size = sqft ?? base.sqft
    const s = {
      ...base,
      sqft: size,
      ...(totalPrice ? { pricePerSqft: totalPrice / size } : pricePerSqft ? { pricePerSqft } : {}),
      ...(rentMonthly ? { rentMonthly } : {}),
      ...(downPaymentPct ? { downPaymentPct } : {}),
      ...(loanRatePct ? { loanRatePct } : {}),
      ...(growthPct !== undefined ? { appreciationPct: growthPct } : {}),
    }
    const out = {}
    for (const k of Object.keys(KINDS)) {
      const inputs = toSimInputs({ ...s, ...investOption(k, s) })
      const ten = simulate({ ...inputs, horizonYears: 10 })
      out[k] = { breakEvenYears: years(findBreakEven(inputs)), netWorthAfter10Years: { buy: Math.round(ten.buyNetWorthAtHorizon), rent: Math.round(ten.rentNetWorthAtHorizon) } }
    }
    const fdInputs = toSimInputs({ ...s, ...investOption('fd', s) })
    const fd = simulate(fdInputs)
    return json({
      area: area.name,
      used: { bhk, sqft: size, price: Math.round(s.pricePerSqft * size), rentMonthly: s.rentMonthly, downPaymentPct: s.downPaymentPct, loanRatePct: s.loanRatePct, growthPctPerYear: s.appreciationPct },
      emiMonthly: Math.round(fd.emi),
      cashUpfront: Math.round(fdInputs.downPayment + fd.upfrontCosts),
      results: out,
      cases: KINDS,
      caveats: CAVEATS,
    })
  })

  server.registerTool('methodology', {
    title: 'How the numbers are made',
    description: 'What the calculator assumes, where its data comes from, how sure it is, and what it leaves out. Read this before giving anyone a firm answer.',
    inputSchema: z.object({}),
    annotations: { readOnlyHint: true, openWorldHint: false },
  }, async () => json({
    caveats: CAVEATS,
    cases: KINDS,
    defaults: defaultsFor(),
    cityGrowth: CITY_APPRECIATION,
    areasCovered: AREAS.length,
    code: 'https://github.com/coder-kuttappan/bangalore-buy-vs-rent',
    site: SITE,
  }))

  return server
}

const mcp = createMcpHandler(createServer)

// One overall cap rather than per visitor: Claude, ChatGPT and other assistants
// call from their own servers, so many people share a few IP addresses. The
// limit is approximate and per Cloudflare location; it's there to stop
// someone hammering the server, not to meter normal use.
const LIMIT_KEY = 'mcp'

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url)
    if (pathname === '/mcp') {
      if (env.LIMITER) {
        const { success } = await env.LIMITER.limit({ key: LIMIT_KEY })
        if (!success) {
          return new Response(JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32000, message: 'Too many requests right now. Try again in a minute.' } }), {
            status: 429, headers: { 'Content-Type': 'application/json', 'Retry-After': '60' },
          })
        }
      }
      return mcp.fetch(request)
    }
    if (pathname === '/') {
      return new Response(
        `Buy vs Rent Bangalore: MCP server\n\nAdd ${new URL('/mcp', request.url)} as a custom connector in Claude or ChatGPT.\nTools: list_areas, get_area, calculate, methodology. Read-only; nothing is stored.\n\n${SITE}\n`,
        { headers: { 'Content-Type': 'text/plain; charset=utf-8' } },
      )
    }
    return new Response('Not found', { status: 404 })
  },
}
