// The per-area pages at /a/<area>/. Each one does two jobs:
// - A shared link (/a/<area>/#a=...) carries the sharer's scenario after "#".
//   That page sends the visitor straight on to the calculator, scenario intact,
//   exactly as before.
// - Opened without a "#" (from a search engine, or typed), it is a real page
//   about that area: the answer card from the calculator, with a 1/2/3 BHK
//   switch that needs no script (radio inputs and CSS), the estimates behind it,
//   how sure we are, and a link into the calculator. Search engines index it,
//   all three sizes included. Nothing on the page may link to "#...": the
//   script in <head> would treat it as a shared link and leave the page.
//
// Link previews are fetched by servers that never see the part of a link after
// "#", so a preview can only describe the area's typical estimate, not the
// sharer's own numbers.

import { simulate, findBreakEven } from './calc.js'
import { defaultsFor, encodeScenario, investOption, toSimInputs } from './scenario.js'
import { AREAS } from '../data/areas.js'
import { AREA_ABOUT } from '../data/areaAbout.js'
import { renderHighlight, renderLabels } from './staticMap.js'
import { at, GRADIENT, TICKS } from './mapScale.js'
import { aboutYears, halfYears, inrFull } from './format.js'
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

export const SIZES = ['1 BHK', '2 BHK', '3 BHK']
const MAIN_SIZE = '2 BHK'
const sizeId = (size) => `s${size[0]}`
const num = (n) => Math.round(n).toLocaleString('en-IN')

// Search results show about 60 characters of a title and 155 of a description.
export function pageTitle(name) {
  return `Buy vs rent in ${name}, Bangalore`
}
export function pageDescription(name, row, limit) {
  const be = row.fd.breakEven
  const answer = be === null
    ? `doesn't break even within ${limit} years, even if you put what renting saves you in an FD`
    : `breaks even in ${aboutYears(be)} if you put what renting saves you in an FD`
  return `Deciding whether to buy in ${name}? A typical 2 BHK ${answer}. 1, 2 and 3 BHK inside.`
}

// the three cases as the calculator shows them: big years, then the words
function caseRows(row, limit) {
  return `<ul class="cases">${KINDS.map((k) => {
    const be = row[k].breakEven
    const figure = be === null ? `${limit}+` : halfYears(be)
    const unit = be !== null && figure === '1' ? 'year' : 'years'
    const on = k === 'fd' ? ' class="on"' : ''
    return `<li${on}><span class="fig">${esc(figure)}<span class="unit">${unit}</span></span><span class="words">${esc(rowWords(k, be === null))}</span></li>`
  }).join('')}</ul>`
}

const sameAnswers = (a, b) => KINDS.every((k) => a[k].breakEven === b[k].breakEven ||
  (a[k].breakEven !== null && b[k].breakEven !== null && halfYears(a[k].breakEven) === halfYears(b[k].breakEven)))

// One size's answer card. The CTA for the main size keeps the short link
// (the calculator opens on 2 BHK anyway); the others carry the size.
function panel({ name, size, row, main, limit }) {
  const scenario = defaultsFor(name, size)
  const never = row.fd.breakEven === null
  const headline = never
    ? `Buying doesn't break even within ${limit} years`
    : `Buying breaks even in ${aboutYears(row.fd.breakEven)}`
  const gap = Math.round(row.gapMonthly / 1000) * 1000
  const saves = gap > 0 ? ` Renting saves you ${inrFull(gap)} a month at first.` : ' Owning costs no more than renting from the start.'
  const same = size !== MAIN_SIZE && sameAnswers(row, main) ? ` <strong>Same answer as a ${MAIN_SIZE}.</strong>` : ''
  const threshold = row.equityThreshold === null
    ? ''
    : `<p class="note">With mutual funds, buying breaks even within ${limit} years only if they return less than ${row.equityThreshold}% a year.</p>`
  const href = size === MAIN_SIZE ? `/?ref=area-page${fragmentFor(name)}` : `/?ref=area-page#${encodeScenario(scenario)}`
  return `<div class="panel ${sizeId(size)}${never ? ' never' : ''}" data-size="${size}">
          <p class="headline">${esc(headline)}</p>
          <p class="sub">A typical ${size} here is ${num(scenario.sqft)} sq ft and rents for ${inrFull(scenario.rentMonthly)} a month.${saves}${same}</p>
          ${caseRows(row, limit)}
          ${threshold}
          <a class="cta" href="${esc(href)}">Open ${size} in the calculator</a>
        </div>`
}

// Money in words, as people say it: "₹1.41 crore", "₹55.1 lakh", "₹47,000".
function money(v) {
  if (v >= 1e7) return `₹${(v / 1e7).toFixed(2)} crore`
  if (v >= 99500) return `₹${(v / 1e5).toFixed(1).replace(/\.0$/, '')} lakh`
  return inrFull(Math.round(v / 1000) * 1000)
}

// straight-line distance in km between two [lat, lon] points (as in Nearby.jsx)
function km([a, b], [c, d]) {
  const r = Math.PI / 180
  return 6371 * Math.hypot((d - b) * r * Math.cos(((a + c) / 2) * r), (c - a) * r)
}

const AT = Object.fromEntries(AREAS.map((a) => [a.name, a.at]))
const FD_YEARS = (be, limit) => (be === null ? `more than ${limit} years` : aboutYears(be))

// The plain-language reading of one size's answer, in rupees, and what would
// change it. Shown under the card, and switched with it.
function explainer({ name, size, row, limit, city }) {
  const s = defaultsFor(name, size)
  const fdInputs = toSimInputs({ ...s, ...investOption('fd', s) })
  const sim = simulate(fdInputs)
  const price = fdInputs.price
  const down = fdInputs.downPayment
  const be = row.fd.breakEven
  const atCity = findBreakEven({ ...fdInputs, appreciationPct: city.officialPct })
  const growthLine = row.appreciationPct === city.officialPct ? '' : row.appreciationPct > city.officialPct
    ? `<li><strong>Slower price growth.</strong> We assume prices here rise ${row.appreciationPct}% a year. At the city-wide rate from RBI's House Price Index (${city.officialPct}%), buying would break even in ${FD_YEARS(atCity, limit)}.</li>`
    : `<li><strong>Faster price growth.</strong> We assume prices here rise ${row.appreciationPct}% a year, below the city-wide rate from RBI's House Price Index (${city.officialPct}%). At that rate, buying would break even in ${FD_YEARS(atCity, limit)}.</li>`
  const equity = row.equity.breakEven === null
    ? (row.equityThreshold === null
      ? `renting stays ahead for ${limit} years whatever they return.`
      : `renting stays ahead unless they return less than ${row.equityThreshold}% a year.`)
    : `buying takes ${aboutYears(row.equity.breakEven)} to break even instead.`
  const spend = row.spend.breakEven === null
    ? `buying still doesn't break even within ${limit} years.`
    : `buying breaks even in ${aboutYears(row.spend.breakEven)}. An EMI forces you to save; rent doesn't.`
  const story = be === null
    ? `<li><strong>For ${limit} years:</strong> renting and putting the difference in an FD leaves you richer than buying.</li>`
    : `<li><strong>First ${aboutYears(be)}:</strong> renting and putting the difference in an FD leaves you richer.</li><li><strong>After that:</strong> buying comes out ahead, because the flat keeps gaining value while the loan shrinks.</li>`
  return `<div class="explain ${sizeId(size)}">
          <h2>What this means in rupees</h2>
          <dl class="facts">
            <div><dt>Price</dt><dd>about ${money(price)} for ${num(s.sqft)}&nbsp;sq&nbsp;ft</dd></div>
            <div><dt>Upfront</dt><dd>about ${money(down + sim.upfrontCosts)}: the ${money(down)} down payment (${s.downPaymentPct}%), plus stamp duty, registration and interiors</dd></div>
            <div><dt>EMI</dt><dd>about ${money(sim.emi)} a month for ${s.tenureYears} years, at ${s.loanRatePct}% interest</dd></div>
            <div><dt>Rent instead</dt><dd>${inrFull(s.rentMonthly)} a month for the same flat</dd></div>
          </dl>
          <ul class="story">${story}</ul>
          <h2>What would change the answer</h2>
          <ul class="changes">
            ${be === null ? '' : `<li><strong>Selling sooner.</strong> If you might sell within ${aboutYears(be)}, renting leaves you richer.</li>`}
            <li><strong>Investing instead.</strong> If you'd put the difference in mutual funds and leave it there, ${equity}</li>
            ${growthLine}
            <li><strong>Spending the difference.</strong> If you'd just spend what renting saves, ${spend}</li>
          </ul>
        </div>`
}

// the four areas nearest this one, nearest first
function nearestNames(name, cityRows) {
  const here = AT[name]
  return cityRows
    .filter((r) => r.name !== name && AT[r.name])
    .sort((a, b) => km(here, AT[a.name]) - km(here, AT[b.name]))
    .slice(0, 4)
    .map((r) => r.name)
}

// this area beside its four nearest, fastest first, and where it sits in the city
function compare({ name, cityRows, limit }) {
  const mine = cityRows.find((r) => r.name === name)
  const nearest = nearestNames(name, cityRows).map((n) => cityRows.find((r) => r.name === n))
  const list = [mine, ...nearest].sort((a, b) => (a.fd.breakEven ?? Infinity) - (b.fd.breakEven ?? Infinity))
  const key = (r) => r.fd.breakEven ?? Infinity
  const slower = cityRows.filter((r) => key(r) > key(mine)).length
  const rank = mine.fd.breakEven === null
    ? `For a typical 2 BHK, buying doesn't break even within ${limit} years here.`
    : `For a typical 2 BHK, buying breaks even sooner here than in ${slower} of the other ${cityRows.length - 1} Bangalore areas we cover.`
  const item = (r) => {
    const label = r.name === name ? `<strong>${esc(r.name)}</strong>` : `<a href="/a/${areaSlug(r.name)}/">${esc(r.name)}</a>`
    const yrs = r.fd.breakEven === null ? `${limit}+ years` : aboutYears(r.fd.breakEven)
    return `<li>${label}<span>${yrs}</span></li>`
  }
  return `<section class="card">
            <h2>How ${esc(name)} compares</h2>
            <p class="fine top0">${rank} Nearby, with what renting saves put in an FD:</p>
            <ul class="near">${list.map(item).join('')}</ul>
          </section>`
}

const CONFIDENCE_MEANS = {
  high: 'we found plenty of listings and rents here, so the price and rent are fairly solid',
  'med-high': 'we found a good number of listings here, so the price and rent are a reasonable guide',
  med: 'listings here vary quite a bit, so treat the price and rent as a guide rather than exact',
  low: 'data here is thin, so treat the price and rent as a rough guide and check real quotes',
}

function about({ area, rows, limit }) {
  const r2 = rows['2 BHK']
  const s = defaultsFor(area.name, '2 BHK')
  const price = s.pricePerSqft * s.sqft
  const emi = simulate(toSimInputs({ ...s, ...investOption('fd', s) })).emi
  const growth = area.growthByType
    ? `There isn't enough price history to measure growth here, so we use the rate for this kind of market: ${area.appreciationPct}% a year.`
    : `We assume prices rise ${area.appreciationPct}% a year, from how listings here have moved over the years.`
  const be = r2.fd.breakEven
  const verdict = be === null
    ? `For a typical 2 BHK, renting comes out ahead for at least ${limit} years if you put what renting saves in an FD.`
    : `For a typical 2 BHK, buying breaks even in ${aboutYears(be)} if you put what renting saves in an FD. Stay longer than that and buying likely leaves you richer; move sooner and renting does.`
  const qa = [
    [`Is it better to buy or rent a flat in ${area.name}?`, `It depends mostly on how long you'll stay and what you'd do with the money renting saves. ${verdict} If you'd invest the difference in mutual funds instead, ${r2.equity.breakEven === null ? 'renting stays ahead' : `buying takes ${aboutYears(r2.equity.breakEven)}`}.`],
    [`How much does a 2 BHK cost in ${area.name}?`, `About ${money(price)} for a typical ${num(s.sqft)} sq ft flat at ${inrFull(s.pricePerSqft)} per sq ft. Older or resale flats start near ${inrFull(area.pricePerSqft.low)} per sq ft; new launches from top builders go up to about ${inrFull(area.pricePerSqft.high)}.`],
    [`What is the rent for a 2 BHK in ${area.name}?`, `About ${inrFull(rows['2 BHK'].rentMonthly)} a month for a newer flat. A 1 BHK is about ${inrFull(rows['1 BHK'].rentMonthly)} and a 3 BHK about ${inrFull(rows['3 BHK'].rentMonthly)}.`],
    [`What EMI would I pay on a 2 BHK in ${area.name}?`, `About ${money(emi)} a month, borrowing ${100 - s.downPaymentPct}% of the price at ${s.loanRatePct}% for ${s.tenureYears} years. The calculator lets you change the down payment, rate and term.`],
  ]
  return `<section class="about">
        <h2>About ${esc(area.name)}</h2>
        <p>${esc(AREA_ABOUT[area.name] || `${area.notes}.`)}</p>
        <p>How solid the numbers are: ${CONFIDENCE_MEANS[area.confidence] || 'treat the price and rent as a guide'}. ${growth}</p>
        <h2>Common questions</h2>
        ${qa.map(([q, a]) => `<h3>${esc(q)}</h3>\n        <p>${esc(a)}</p>`).join('\n        ')}
      </section>`
}

// where the area sits: the shared city map with this area outlined on top
function cityMap({ name, mapData, nearby, limit }) {
  const h = mapData && renderHighlight(mapData, name)
  if (!h) return ''
  const names = renderLabels(mapData, [name, ...nearby], name)
  const ticks = TICKS.map(([y, t]) => `<span style="left:${at(y)}">${t}</span>`).join('')
  return `<figure class="card mapcard">
            <h2>Where ${esc(name)} sits</h2>
            <div class="map">
              <object data="/a/map.svg" type="image/svg+xml" width="${h.width}" height="${h.height}" tabindex="-1" aria-hidden="true"></object>
              <svg viewBox="0 0 ${h.width} ${h.height}" role="img" aria-label="Map of Bangalore with ${esc(name)} outlined">
            ${h.svg}
            <g class="names">${names}</g>
              </svg>
            </div>
            <div class="key" aria-hidden="true"><div class="bar" style="background:${GRADIENT}"></div><div class="ticks">${ticks}</div></div>
            <figcaption>Years until buying breaks even for a typical 2 BHK in each area, with what renting saves put in an FD. Teal breaks even sooner; indigo takes longer; ${limit}+ means not within ${limit} years.<span class="wide"> Click an area to open its page.</span> <a href="/?ref=area-page">Open the full map</a>. Ward boundaries: DataMeet, CC BY 4.0.</figcaption>
          </figure>`
}

// area: the entry from data/areas.js; rows: its compareAreas() row for each
// size in SIZES; mapData: public/map.json; cityRows: every area's 2 BHK row; others: every area's name
export function renderAreaPage({ area, rows, cityRows, mapData, others, limit, asOf, city }) {
  const name = area.name
  const slug = areaSlug(name)
  const url = `${SITE}/a/${slug}/`
  const row = rows[MAIN_SIZE]
  const a = areaAnswers(row, limit)
  const title = pageTitle(name)
  const description = pageDescription(name, row, limit)
  const links = others
    .filter((n) => n !== name)
    .map((n) => `<li><a href="/a/${areaSlug(n)}/">${esc(n)}</a></li>`)
    .join('')
  const radios = SIZES.map((size) => `<input type="radio" name="size" id="${sizeId(size)}" class="vh"${size === MAIN_SIZE ? ' checked' : ''} />`).join('\n        ')
  const labels = SIZES.map((size) => `<label for="${sizeId(size)}">${size}</label>`).join('')
  const panels = SIZES.map((size) => panel({ name, size, row: rows[size], main: row, limit })).join('\n        ')
  const explainers = SIZES.map((size) => explainer({ name, size, row: rows[size], limit, city })).join('\n        ')
  const pick = SIZES.map((size) => {
    const id = sizeId(size)
    return `#${id}:checked ~ .${id} { display: block; }
      #${id}:checked ~ .sizes label[for="${id}"] { background: #fff; color: var(--stone-900); font-weight: 600; box-shadow: 0 1px 3px rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1); }
      #${id}:focus-visible ~ .sizes label[for="${id}"] { outline: 2px solid var(--teal-700); outline-offset: 2px; }`
  }).join('\n      ')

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
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet" />
    <style>
      :root {
        --stone-100: oklch(97% .001 106.424); --stone-200: oklch(92.3% .003 48.717); --stone-300: oklch(86.9% .005 56.366);
        --stone-600: oklch(44.4% .011 73.639); --stone-700: oklch(37.4% .01 67.558); --stone-900: oklch(21.6% .006 56.043);
        --teal-50: oklch(98.4% .014 180.72); --teal-700: oklch(51.1% .096 186.391); --teal-800: oklch(43.7% .078 188.216); --teal-900: oklch(38.6% .063 188.416);
        --indigo-50: oklch(96.2% .018 272.314); --indigo-800: oklch(39.8% .195 277.366); --indigo-900: oklch(35.9% .144 278.697);
        --shadow: 0 1px 3px rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1);
      }
      * { box-sizing: border-box; }
      body { margin: 0; font-family: Inter, system-ui, -apple-system, sans-serif; color: var(--stone-900); background: var(--stone-100); line-height: 1.55; -webkit-font-smoothing: antialiased; }
      ::selection { background: var(--teal-50); color: var(--teal-900); }
      a { color: inherit; text-underline-offset: 3px; }
      main { max-width: 68rem; margin: 0 auto; padding: 1.5rem 1rem 3rem; }
      .top { margin: 0 0 1rem; font-size: 0.875rem; color: var(--stone-600); }
      .top a { color: var(--teal-800); font-weight: 600; text-decoration: none; }
      h1 { font-size: 1.75rem; line-height: 1.2; letter-spacing: -0.02em; margin: 0 0 1.25rem; text-wrap: balance; }
      h2 { font-size: 1.125rem; line-height: 1.3; margin: 0 0 0.75rem; }
      .vh { position: absolute; width: 1px; height: 1px; margin: -1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
      .sizes { display: flex; gap: 0.25rem; padding: 0.25rem; margin-bottom: 0.75rem; border-radius: 0.75rem; background: oklch(92.3% .003 48.717 / 0.7); }
      .sizes label { flex: 1; display: flex; align-items: center; justify-content: center; min-height: 44px; border-radius: 0.5rem; font-size: 0.875rem; color: var(--stone-700); cursor: pointer; }
      .sizes label:hover { background: rgb(255 255 255 / 0.6); }
      .panel { display: none; border-radius: 1rem; padding: 1.5rem; color: #fff; background: var(--teal-800); box-shadow: var(--shadow); }
      .panel.never { background: var(--indigo-800); }
      ${pick}
      .headline { margin: 0; font-size: 1.75rem; font-weight: 700; line-height: 1.2; letter-spacing: -0.02em; text-wrap: balance; }
      .sub { margin: 0.5rem 0 0; color: var(--teal-50); }
      .never .sub { color: var(--indigo-50); }
      .sub strong { color: #fff; font-weight: 600; }
      .cases { list-style: none; margin: 1.25rem 0 0; padding: 0; display: grid; grid-template-columns: 6.25rem 1fr; align-items: baseline; gap: 0.5rem 0.75rem; }
      .cases li { display: contents; }
      .fig { font-size: 1.25rem; font-weight: 600; line-height: 1; letter-spacing: -0.02em; font-variant-numeric: tabular-nums; white-space: nowrap; color: rgb(255 255 255 / 0.8); }
      .on .fig { font-size: 1.5rem; font-weight: 700; color: #fff; }
      .unit { margin-left: 0.25rem; font-size: 0.875rem; font-weight: 600; letter-spacing: 0; }
      .words { font-size: 0.875rem; line-height: 1.4; color: rgb(255 255 255 / 0.85); }
      .on .words { font-weight: 600; color: #fff; }
      .note { margin: 1rem 0 0; font-size: 0.875rem; color: rgb(255 255 255 / 0.85); }
      .cta { display: inline-flex; align-items: center; min-height: 44px; margin-top: 1.25rem; padding: 0 1.25rem; border-radius: 999px; background: #fff; color: var(--teal-900); font-size: 0.875rem; font-weight: 600; text-decoration: none; }
      .never .cta { color: var(--indigo-900); }
      .cta:hover { background: var(--stone-100); }
      .cta:focus-visible { outline: 2px solid #fff; outline-offset: 3px; }
      .explain { display: none; margin-top: 2rem; max-width: 65ch; }
      .explain h2 + p { margin-top: 0; }
      .explain p { margin: 0.75rem 0 0; color: var(--stone-700); }
      .explain h2:not(:first-child) { margin-top: 1.75rem; }
      .facts { margin: 0; display: grid; gap: 0; }
      .facts div { display: grid; grid-template-columns: 6rem 1fr; gap: 0.75rem; padding: 0.55rem 0; border-top: 1px solid var(--stone-200); }
      .facts div:first-child { border-top: 0; padding-top: 0; }
      .facts dt { font-weight: 600; color: var(--stone-900); }
      .facts dd { margin: 0; color: var(--stone-700); font-variant-numeric: tabular-nums; }
      .story { margin: 1rem 0 0; padding-left: 1.1rem; color: var(--stone-700); }
      .story li + li { margin-top: 0.4rem; }
      .story strong { color: var(--stone-900); font-weight: 600; }
      .changes { margin: 0; padding-left: 1.1rem; color: var(--stone-700); }
      .changes li + li { margin-top: 0.6rem; }
      .changes strong, .about strong { color: var(--stone-900); font-weight: 600; }
      .mapcard { margin: 0; }
      .map { position: relative; margin-top: 0.75rem; }
      .map object, .map svg { display: block; width: 100%; height: auto; }
      .map svg { position: absolute; inset: 0; pointer-events: none; }
      .names text { font: 600 21px Inter, system-ui, sans-serif; fill: var(--stone-900); text-anchor: middle; paint-order: stroke; stroke: #fff; stroke-width: 5px; stroke-linejoin: round; }
      .names .own { font-weight: 700; }
      .wide { display: none; }
      /* phones: no tapping other areas (too small to hit), names printed instead */
      @media (max-width: 639px) { .map object { pointer-events: none; } }
      @media (min-width: 640px) { .names { display: none; } .wide { display: inline; } }
      .key { margin-top: 0.75rem; }
      .bar { height: 0.625rem; border-radius: 999px; box-shadow: inset 0 0 0 1px rgb(28 25 23 / 0.1); }
      .ticks { position: relative; height: 1rem; margin-top: 0.25rem; font-size: 0.6875rem; color: var(--stone-600); font-variant-numeric: tabular-nums; }
      .ticks span { position: absolute; transform: translateX(-50%); }
      .ticks span:last-child { transform: translateX(-100%); }
      figcaption { margin-top: 0.5rem; font-size: 0.8125rem; line-height: 1.45; color: var(--stone-600); }
      .top0 { margin-top: 0; }
      .near { list-style: none; margin: 0.75rem 0 0; padding: 0; }
      .near li { display: flex; justify-content: space-between; gap: 1rem; align-items: center; min-height: 2.75rem; border-top: 1px solid var(--stone-200); font-variant-numeric: tabular-nums; }
      .near li:first-child { border-top: 0; }
      .near span { color: var(--stone-600); white-space: nowrap; }
      .about { margin-top: 3rem; max-width: 65ch; }
      .about p { margin: 0.5rem 0 0; color: var(--stone-700); }
      .about h2:not(:first-child) { margin-top: 2rem; }
      .about h3 { font-size: 1rem; margin: 1.25rem 0 0; }
      .after { margin: 1.25rem 0 0; color: var(--stone-700); max-width: 65ch; }
      .after.small { margin-top: 0.5rem; font-size: 0.875rem; color: var(--stone-600); }
      .card { background: #fff; border-radius: 1rem; padding: 1.25rem; box-shadow: var(--shadow); }
      .side { display: grid; gap: 1rem; margin-top: 2rem; align-content: start; }
      table { border-collapse: collapse; width: 100%; font-size: 0.9375rem; }
      th, td { text-align: left; padding: 0.55rem 0.5rem 0.55rem 0; border-top: 1px solid var(--stone-200); vertical-align: top; }
      tr:first-child th, tr:first-child td { border-top: 0; }
      th { font-weight: 500; color: var(--stone-600); width: 48%; }
      td { font-variant-numeric: tabular-nums; }
      .fine { margin: 0.75rem 0 0; font-size: 0.875rem; color: var(--stone-600); }
      .sure { margin: 0; padding-left: 1.1rem; font-size: 0.9375rem; color: var(--stone-700); }
      .sure li + li { margin-top: 0.5rem; }
      details { margin-top: 2rem; }
      summary { padding: 0.65rem 0; font-weight: 600; cursor: pointer; }
      .areas { list-style: none; margin: 0.5rem 0 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(10rem, 1fr)); gap: 0 1rem; font-size: 0.9375rem; }
      .areas a { display: flex; align-items: center; min-height: 2.25rem; color: var(--stone-700); }
      footer { margin-top: 2.5rem; padding-top: 1rem; border-top: 1px solid var(--stone-200); font-size: 0.875rem; color: var(--stone-600); }
      @media (min-width: 640px) {
        main { padding: 2.5rem 1.5rem 4rem; }
        h1 { font-size: 2.25rem; }
        .headline { font-size: 1.875rem; }
        .card { padding: 1.5rem; }
      }
      @media (min-width: 900px) {
        .layout { display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); gap: 2rem; align-items: start; }
        .side { margin-top: 4rem; } /* level with the card, below the size switch */
      }
    </style>
  </head>
  <body>
    <main>
      <p class="top"><a href="/">Buy vs Rent Bangalore</a> · area estimates as of ${esc(asOf)}</p>
      <h1>Buy vs rent in ${esc(name)}, Bangalore</h1>
      <div class="layout">
        <section aria-label="The answer">
          ${radios}
          <div class="sizes" role="presentation">${labels}</div>
          ${panels}
          <p class="after small">Put in your own price, rent, down payment and tax regime in the calculator; the answer changes with them.</p>
          ${explainers}
        </section>
        <div class="side">
          ${cityMap({ name, mapData, nearby: nearestNames(name, cityRows), limit })}
          ${compare({ name, cityRows, limit })}
          <section class="card">
            <h2>The estimates behind it</h2>
            <table>
              <tr><th>Price per sq ft, typical</th><td>${inrFull(area.pricePerSqft.mid)} (usual range ${inrFull(area.pricePerSqft.low)} to ${inrFull(area.pricePerSqft.high)})</td></tr>
              ${SIZES.map((size) => `<tr><th>Rent, new ${size}</th><td>${inrFull(rows[size].rentMonthly)} a month</td></tr>`).join('\n              ')}
              <tr><th>Price growth assumed</th><td>${row.appreciationPct}% a year (listing trends suggest up to ${row.appreciationListingPct}%)</td></tr>
              <tr><th>Confidence in the price and rent</th><td>${esc(confidence(area.confidence))}</td></tr>
              <tr><th>Confidence in the growth rate</th><td>${esc(confidence(area.appConfidence))}${area.growthByType ? ' (set by market type, not measured)' : ''}</td></tr>
            </table>
          </section>
          <section class="card">
            <h2>How sure is this?</h2>
            <ul class="sure">
              <li>These are researched estimates, not quotes. Prices come from listings, which run above registered sale values.</li>
              <li>City price growth starts from the official end: the RBI House Price Index puts Bangalore at ${city.officialPct}% a year over the ${city.years} years to ${esc(city.asOf)}. RBI publishes nothing below city level, so the differences between areas rest on listing trends.</li>
              <li>Stamp duty, registration, interiors, maintenance, tax on both sides and the tax on selling are all included; the calculator lists what it still leaves out. This is arithmetic, not financial advice.</li>
            </ul>
          </section>
        </div>
      </div>
      ${about({ area, rows, limit })}
      <details>
        <summary>Other areas (${others.length - 1})</summary>
        <ul class="areas">${links}</ul>
      </details>
      <footer><a href="/">Buy vs Rent Bangalore</a> · open source on <a href="https://github.com/coder-kuttappan/bangalore-buy-vs-rent">GitHub</a></footer>
    </main>
    <!-- Page-view counter shared with the other Coder Kuttappan tools (GoatCounter): no cookies, no stored IP. Not loaded at all if the browser asks not to be tracked. -->
    <script>if (navigator.doNotTrack !== '1' && !navigator.globalPrivacyControl) { window.goatcounter = { path: function (p) { return location.host + p } }; var s = document.createElement('script'); s.async = true; s.src = 'https://gc.zgo.at/count.js'; s.dataset.goatcounter = 'https://coderkuttappan.goatcounter.com/count'; document.head.appendChild(s) }</script>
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
