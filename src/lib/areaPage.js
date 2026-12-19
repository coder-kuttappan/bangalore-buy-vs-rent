// The per-area pages at /a/<area>/. Each one does two jobs:
// - A shared link (/a/<area>/#a=...) carries the sharer's scenario after "#".
//   That page sends the visitor straight on to the calculator, scenario intact,
//   exactly as before.
// - Opened without a "#" (from a search engine, or typed), it is a real page
//   about that area: the answer for a typical 2 BHK, the estimates behind it,
//   how sure we are, and a link into the calculator. Search engines index it.
//
// Link previews are fetched by servers that never see the part of a link after
// "#", so a preview can only describe the area's typical estimate, not the
// sharer's own numbers.

import { aboutYears, inrFull } from './format.js'

export const SITE = 'https://buyvsrent.coderkuttappan.com'

export const areaSlug = (name) => name.toLowerCase().replace(/ /g, '-')

const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const fragmentFor = (name) => `#a=${encodeURIComponent(name).replace(/%20/g, '+')}`
const CONFIDENCE_WORDS = { high: 'high', 'med-high': 'fairly high', med: 'medium', low: 'low' }
const confidence = (level) => CONFIDENCE_WORDS[level] || level

// the three cases, as sentences, from a compareAreas() row
export function areaAnswers(row, limit) {
  const about = (be) => `about ${aboutYears(be)}`
  return {
    fd: row.fd.breakEven === null ? `buying does not pull ahead of renting within ${limit} years` : `buying pulls ahead of renting after ${about(row.fd.breakEven)}`,
    spend: row.spend.breakEven === null ? `not within ${limit} years` : about(row.spend.breakEven),
    equity: row.equity.breakEven === null ? `renting stays ahead for at least ${limit} years` : `buying pulls ahead after ${about(row.equity.breakEven)}`,
  }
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
  const title = `Buy vs rent in ${name}, Bangalore: ${a.fd} (${asOf})`
  const description = `Typical 2 BHK in ${name}, with the rent you save in a fixed deposit: ${a.fd}. If the saving gets spent: ${a.spend}. In equity funds: ${a.equity}. Put in your own price and rent to see your answer.`
  const threshold = row.equityThreshold === null ? '' : ` With equity funds, buying still pulls ahead within ${limit} years only if they return less than ${row.equityThreshold}% a year.`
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
    <meta property="og:title" content="${esc(`${name}: ${a.fd}`)}" />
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
      <p class="lead">For a typical 2 BHK in ${esc(name)}, with the rent you save kept in a fixed deposit, ${esc(a.fd)}.</p>
      <ul>
        <li>If the money you save by renting gets spent instead: ${esc(a.spend)}.</li>
        <li>If it goes into equity funds every month: ${esc(a.equity)}.${esc(threshold)}</li>
      </ul>
      <p>What you do with the saving often decides it more than the area does. An EMI forces you to save; rent doesn't.</p>
      <a class="cta" href="${calc}">Open ${esc(name)} in the calculator</a>
      <p class="small">Put in your own price, rent, down payment and tax regime; the answer changes with them.</p>

      <h2>The estimates behind it</h2>
      <table>
        <tr><th>Price per sq ft, typical</th><td>${inrFull(area.pricePerSqft.mid)} (usual range ${inrFull(area.pricePerSqft.low)} to ${inrFull(area.pricePerSqft.high)})</td></tr>
        <tr><th>Rent, new 2 BHK</th><td>${inrFull(row.rentMonthly)} a month</td></tr>
        <tr><th>Price growth assumed</th><td>${row.appreciationPct}% a year (listing trends suggest up to ${row.appreciationListingPct}%)</td></tr>
        <tr><th>Confidence in the price and rent</th><td>${esc(confidence(area.confidence))}</td></tr>
        <tr><th>Confidence in the growth rate</th><td>${esc(confidence(area.appConfidence))}</td></tr>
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
