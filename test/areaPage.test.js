// Tests for the per-area pages and the sitemap.

import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { simulate, findBreakEven, BREAK_EVEN_LIMIT_YEARS as LIMIT } from '../src/lib/calc.js'
import { halfYears } from '../src/lib/format.js'
import { compareAreas, defaultsFor, decodeScenario } from '../src/lib/scenario.js'
import { AREAS, DATA_ASOF, CITY_APPRECIATION } from '../src/data/areas.js'
import { renderCityMap } from '../src/lib/staticMap.js'
import { AREA_ABOUT } from '../src/data/areaAbout.js'
import { renderAreaPage, renderSitemap, areaSlug, pageTitle, pageDescription, SITE, SIZES } from '../src/lib/areaPage.js'

const bySize = Object.fromEntries(SIZES.map((size) => [size, compareAreas(defaultsFor(undefined, size), simulate, findBreakEven)]))
const rows = bySize['2 BHK']
const names = AREAS.map((a) => a.name)
const mapData = JSON.parse(readFileSync(new URL('../public/map.json', import.meta.url)))
const page = (name) => {
  const area = AREAS.find((a) => a.name === name)
  const sizeRows = Object.fromEntries(SIZES.map((size) => [size, bySize[size].find((r) => r.name === name)]))
  return renderAreaPage({ area, rows: sizeRows, cityRows: rows, mapData, others: names, limit: LIMIT, asOf: DATA_ASOF, city: CITY_APPRECIATION })
}

test('an area page can be indexed and points at itself', () => {
  const html = page('HSR Layout')
  assert.doesNotMatch(html, /noindex/)
  assert.match(html, new RegExp(`<link rel="canonical" href="${SITE}/a/hsr-layout/" />`))
  assert.match(html, /<h1>Buy vs rent in HSR Layout, Bangalore<\/h1>/)
})

test('an area page sends a shared link on with its scenario, and stays put without one', () => {
  const html = page('Whitefield')
  assert.match(html, /if \(location\.hash\.length > 1\) location\.replace\('\/' \+ location\.hash\)/)
  assert.match(html, /href="\/\?ref=area-page#a=Whitefield"/)
})

test('every area page gives all three answers and its confidence', () => {
  for (const name of names) {
    const html = page(name)
    assert.match(html, /if you put it in an FD/)
    assert.match(html, /if you spend it/)
    assert.match(html, /if you invest it in mutual funds/)
    assert.doesNotMatch(html, /pull(s)? ahead/)
    assert.match(html, /Confidence in the price and rent/)
  }
})

test('the sitemap lists the home page and every area page', () => {
  const xml = renderSitemap(names.map(areaSlug))
  assert.match(xml, new RegExp(`<loc>${SITE}/</loc>`))
  for (const name of names) assert.match(xml, new RegExp(`<loc>${SITE}/a/${areaSlug(name)}/</loc>`))
})

// the answer card for one size, as plain text between its tags
const panelFor = (html, size) => html.split(`data-size="${size}">`)[1]?.split('</div>')[0]
const figure = (be) => (be === null ? `${LIMIT}+` : halfYears(be))

test('each flat size matches the calculator and links to the right scenario', () => {
  for (const size of SIZES) {
    for (const row of bySize[size]) {
      const html = page(row.name)
      const panel = panelFor(html, size)
      assert.ok(panel, `${row.name}: missing ${size}`)
      for (const kind of ['fd', 'spend', 'equity']) {
        assert.ok(panel.includes(`<span class="fig">${figure(row[kind].breakEven)}<span`), `${row.name} ${size} ${kind}`)
      }
      assert.equal(panel.includes('class="note"'), row.equityThreshold !== null)
      if (row.equityThreshold !== null) assert.ok(panel.includes(`less than ${row.equityThreshold}% a year`))
      const [, fragment] = panel.match(/href="\/\?ref=area-page#([^"]+)"/)
      const scenario = decodeScenario(fragment.replaceAll('&amp;', '&'))
      assert.equal(scenario.area, row.name)
      assert.equal(scenario.bhk, size)
    }
  }
})

test('the size switch works without a script and opens on 2 BHK', () => {
  const html = page('Whitefield')
  assert.match(html, /<input type="radio" name="size" id="s2" class="vh" checked \/>/)
  for (const id of ['s1', 's2', 's3']) assert.match(html, new RegExp(`<label for="${id}">`))
  // a link to "#..." would trip the shared-link redirect in <head>
  assert.doesNotMatch(html, /href="#/)
})

test('titles and descriptions fit in search results', () => {
  for (const row of rows) {
    assert.ok(pageTitle(row.name).length <= 60, `${row.name} title`)
    const d = pageDescription(row.name, row, LIMIT)
    assert.ok(d.length <= 155, `${row.name} description is ${d.length}`)
  }
})

test('large flats write the size Indian style', () => {
  assert.match(page('Sarjapur Road'), /1,650 sq ft/)
})

test('every area page explains the answer in rupees for each size, compares nearby areas and answers common questions', () => {
  for (const name of names) {
    const html = page(name)
    for (const id of ['s1', 's2', 's3']) assert.match(html, new RegExp(`<div class="explain ${id}">`))
    assert.match(html, /What would change the answer/)
    assert.match(html, new RegExp(`How ${name} compares`))
    assert.equal((html.match(/<ul class="near">(.*?)<\/ul>/)[1].match(/<li>/g) || []).length, 5)
    assert.match(html, /Common questions/)
    assert.doesNotMatch(html, /undefined|NaN/)
  }
})

test('every area page shows the city map with that area outlined, and the map covers every area', () => {
  for (const name of names) assert.match(page(name), new RegExp(`aria-label="Map of Bangalore with ${name} outlined"`))
  const svg = renderCityMap(mapData, rows, (n) => `/a/${areaSlug(n)}/`)
  for (const name of names) assert.ok(svg.includes(`<a href="/a/${areaSlug(name)}/" target="_top" tabindex="-1">`), `${name} link`)
  for (const name of names) assert.ok(svg.includes(`<title>${name}</title>`), name)
})

// The plain-language notes repeat some figures; if an area's data changes,
// its note must be rewritten too.
test('every area has a plain-language note, and its rupee figures match that area', () => {
  const n = (t) => Number(t.replace(/,/g, ''))
  for (const area of AREAS) {
    const text = AREA_ABOUT[area.name]
    assert.ok(text, `${area.name}: no note`)
    const allowed = new Set([
      ...Object.values(area.pricePerSqft), ...Object.values(area.rentNew),
      ...Object.values(area.rent2bhk), ...Object.values(area.rent3bhk),
    ])
    for (const [, a, b] of area.notes.matchAll(/(\d+(?:\.\d+)?)(?:–(\d+(?:\.\d+)?))?k/g)) {
      allowed.add(Number(a) * 1000)
      if (b) allowed.add(Number(b) * 1000)
    }
    for (const [, a, b] of text.matchAll(/₹([\d,]+)(?:–([\d,]+))?/g)) {
      assert.ok(allowed.has(n(a)), `${area.name}: ₹${a} is not in its data`)
      if (b) assert.ok(allowed.has(n(b)), `${area.name}: ${b} is not in its data`)
    }
  }
  assert.equal(Object.keys(AREA_ABOUT).length, AREAS.length)
})
