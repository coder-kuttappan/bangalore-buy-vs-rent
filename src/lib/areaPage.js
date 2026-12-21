// The per-area pages at /a/<area>/. Each one does two jobs:
// - A shared link (/a/<area>/#a=...) carries the sharer's scenario after "#".
//   That page sends the visitor straight on to the calculator, scenario intact,
//   exactly as before.
// - Opened without a "#" (from a search engine, or typed), it is a real page
//   about that area: answers for all three flat sizes, the estimates behind it,
//   how sure we are, and a link into the calculator. Search engines index it.
//
// Link previews are fetched by servers that never see the part of a link after
// "#", so a preview can only describe the area's typical estimate, not the
// sharer's own numbers.

import { findBreakEven } from './calc.js'
import { defaultsFor, encodeScenario, investOption, toSimInputs } from './scenario.js'
import { aboutYears, inrFull } from './format.js'
import { KINDS, rowWords } from './kinds.js'

export const SITE = 'https://buyvsrent.coderkuttappan.com'

export const areaSlug = (name) => name.toLowerCase().replace(/ /g, '-')

const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const fragmentFor = (name) => `#a=${encodeURIComponent(name).replace(/%20/g, '+')}`
const CONFIDENCE_WORDS = { high: 'high', 'med-high': 'fairly high', med: 'medium', low: 'low' }
const confidence = (level) => CONFIDENCE_WORDS[level] || level

// the three cases from a compareAreas() row, worded as the site words them:
// years, then the case ("7 years if you put it in an FD")
export function areaAnswers(row, limit) {
  const years = (be) => (be === null ? `${limit}+ years` : aboutYears(be))
  const out = {}
  for (const k of KINDS) out[k] = `${years(row[k].breakEven)} ${rowWords(k, row[k].breakEven === null)}`
  out.headline = row.fd.breakEven === null
    ? `buying doesn't break even within ${limit} years`
    : `buying breaks even in ${years(row.fd.breakEven)}`
  return out
}

const answerList = (a) => `<ul>
        <li><strong>${esc(a.fd)}</strong></li>
        <li>${esc(a.spend)}</li>
        <li>${esc(a.equity)}</li>
      </ul>`

function sizeSection(name, size, limit) {
  const scenario = defaultsFor(name, size)
  const row = {}
  for (const kind of KINDS) {
    const inputs = toSimInputs({ ...scenario, ...investOption(kind, scenario) })
    row[kind] = { breakEven: findBreakEven(inputs) }
  }
  return `<section>
        <h2>Typical ${size}</h2>
        <p>For ${scenario.sqft} sq ft at ${inrFull(scenario.rentMonthly)} a month in rent, buying breaks even in:</p>
        ${answerList(areaAnswers(row, limit))}
        <a class="cta" href="/?ref=area-page#${esc(encodeScenario(scenario))}">Open ${size} in the calculator</a>
      </section>`
}

// area: the entry from data/areas.js; row: its compareAreas() row;
// others: every area's name, for the links at the foot of the page
export function renderAreaPage({ area, row, others, limit, asOf, city }) {
  const name = area.name
  const slug = areaSlug(name)
  const url = `${SITE}/a/${slug}/`
  // ?ref=area-page tells the visit tally this came from an area page, not a shared link
  const calc = `/?ref=area-page${fragmentFor(name)}`
  const a = areaAnswers(row, limit)
  const gap = Math.round(row.gapMonthly / 1000) * 1000
  const saves = gap > 0 ? `renting saves you ${inrFull(gap)} a month at first` : null
  const title = `Buy vs rent in ${name}, Bangalore: ${a.headline} (${asOf})`
  const description = `For a typical 2 BHK in ${name}, ${saves ? `${saves}. Buying` : 'buying'} breaks even in ${a.fd}, ${a.spend}, and ${a.equity}. Compare 1 BHK and 3 BHK too.`
  const threshold = row.equityThreshold === null ? '' : ` With mutual funds, buying breaks even within ${limit} years only if they return less than ${row.equityThreshold}% a year.`
  const links = others
    .filter((n) => n !== name)
    .map((n) => `<a href="/a/${areaSlug(n)}/">${esc(n)}</a>`)
    .join(' · ')

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${esc(title)}</title>
    <meta name="description" content="${esc(description)}" />
    <link rel="canonical" href="${url}" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <meta property="og:type" content="website" />
    <meta property="og:url" content="${url}" />
    <meta property="og:title" content="${esc(`${name}: ${a.headline}`)}" />
    <meta property="og:description" content="${esc(description)}" />
    <meta property="og:image" content="${SITE}/og.png" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta name="twitter:card" content="summary_large_image" />
    <script>if (location.hash.length > 1) location.replace('/' + location.hash)</script>
    <style>
      body { margin: 0; font-family: Inter, system-ui, -apple-system, sans-serif; color: #292524; background: #fafaf9; line-height: 1.55; }
      main { max-width: 40rem; margin: 0 auto; padding: 2rem 1.25rem 3rem; }
      h1 { font-size: 1.6rem; line-height: 1.25; margin: 0 0 1rem; color: #1c1917; }
      h2 { font-size: 1.1rem; margin: 2rem 0 0.5rem; color: #1c1917; }
      .lead { font-size: 1.15rem; }
      .cta { display: inline-block; margin: 1.25rem 0; padding: 0.8rem 1.2rem; min-height: 44px; box-sizing: border-box; border-radius: 0.5rem; background: #1c1917; color: #fff; text-decoration: none; font-weight: 600; }
      table { border-collapse: collapse; width: 100%; }
      th, td { text-align: left; padding: 0.45rem 0.5rem 0.45rem 0; border-bottom: 1px solid #e7e5e4; vertical-align: top; }
      th { font-weight: 500; color: #57534e; width: 45%; }
      .small { font-size: 0.9rem; color: #57534e; }
      a { color: #1c1917; }
      .areas a { white-space: nowrap; }
    </style>
  </head>
  <body>
    <main>
      <p class="small"><a href="/">Buy vs Rent Bangalore</a> · area estimates as of ${esc(asOf)}</p>
      <h1>Buy vs rent in ${esc(name)}, Bangalore</h1>
      <p class="lead">For a typical 2 BHK in ${esc(name)}${saves ? `, ${esc(saves)}` : ''}. Buying breaks even in:</p>
      ${answerList(a)}
      <p class="small">${esc(threshold.trim())}</p>
      <p>What you do with the difference often decides it more than the area does. An EMI forces you to save; rent doesn't. Sell before buying breaks even and renting would have left you richer.</p>
      <a class="cta" href="${calc}">Open ${esc(name)} in the calculator</a>
      <p class="small">Put in your own price, rent, down payment and tax regime; the answer changes with them.</p>

      ${sizeSection(name, '1 BHK', limit)}
      ${sizeSection(name, '3 BHK', limit)}

      <h2>The estimates behind it</h2>
      <table>
        <tr><th>Price per sq ft, typical</th><td>${inrFull(area.pricePerSqft.mid)} (usual range ${inrFull(area.pricePerSqft.low)} to ${inrFull(area.pricePerSqft.high)})</td></tr>
        <tr><th>Rent, new 2 BHK</th><td>${inrFull(row.rentMonthly)} a month</td></tr>
        <tr><th>Price growth assumed</th><td>${row.appreciationPct}% a year (listing trends suggest up to ${row.appreciationListingPct}%)</td></tr>
        <tr><th>Confidence in the price and rent</th><td>${esc(confidence(area.confidence))}</td></tr>
        <tr><th>Confidence in the growth rate</th><td>${esc(confidence(area.appConfidence))}${area.growthByType ? ' (set by market type, not measured)' : ''}</td></tr>
      </table>
      <p class="small">${esc(name)}: ${esc(area.notes)}</p>

      <h2>How sure is this?</h2>
      <p class="small">These are researched estimates, not quotes. Prices come from listings, which run above registered sale values. City price growth starts from the official end: the RBI House Price Index puts Bangalore at ${city.officialPct}% a year over the ${city.years} years to ${esc(city.asOf)}. RBI publishes nothing below city level, so the differences between areas rest on listing trends. Stamp duty, registration, interiors, maintenance, tax on both sides and the tax on selling are all included; the calculator lists what it still leaves out. This is arithmetic, not financial advice.</p>

      <h2>Other areas</h2>
      <p class="areas small">${links}</p>
    </main>
  </body>
</html>
`
}

export function renderSitemap(slugs) {
  const urls = ['/', ...slugs.map((s) => `/a/${s}/`)]
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${SITE}${u}</loc></url>`).join('\n')}
</urlset>
`
}
