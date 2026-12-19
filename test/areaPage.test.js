// Tests for the per-area pages and the sitemap.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { simulate, findBreakEven, BREAK_EVEN_LIMIT_YEARS as LIMIT } from '../src/lib/calc.js'
import { compareAreas, defaultsFor } from '../src/lib/scenario.js'
import { AREAS, DATA_ASOF, CITY_APPRECIATION } from '../src/data/areas.js'
import { renderAreaPage, renderSitemap, areaSlug, SITE } from '../src/lib/areaPage.js'

const rows = compareAreas(defaultsFor(), simulate, findBreakEven)
const names = AREAS.map((a) => a.name)
const page = (name) => {
  const row = rows.find((r) => r.name === name)
  const area = AREAS.find((a) => a.name === name)
  return renderAreaPage({ area, row, others: names, limit: LIMIT, asOf: DATA_ASOF, city: CITY_APPRECIATION })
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
    assert.match(html, /fixed deposit/)
    assert.match(html, /gets spent instead/)
    assert.match(html, /equity funds every month/)
    assert.match(html, /Confidence in the price and rent/)
  }
})

test('the sitemap lists the home page and every area page', () => {
  const xml = renderSitemap(names.map(areaSlug))
  assert.match(xml, new RegExp(`<loc>${SITE}/</loc>`))
  for (const name of names) assert.match(xml, new RegExp(`<loc>${SITE}/a/${areaSlug(name)}/</loc>`))
})
