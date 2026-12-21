// Tests for the per-area pages and the sitemap.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { simulate, findBreakEven, BREAK_EVEN_LIMIT_YEARS as LIMIT } from '../src/lib/calc.js'
import { compareAreas, defaultsFor, decodeScenario } from '../src/lib/scenario.js'
import { AREAS, DATA_ASOF, CITY_APPRECIATION } from '../src/data/areas.js'
import { areaAnswers, renderAreaPage, renderSitemap, areaSlug, SITE } from '../src/lib/areaPage.js'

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

test('each extra flat size matches the calculator and links to the right scenario', () => {
  for (const size of ['1 BHK', '3 BHK']) {
    const expected = compareAreas(defaultsFor(undefined, size), simulate, findBreakEven)
    for (const row of expected) {
      const html = page(row.name)
      const section = html.split(`<h2>Typical ${size}</h2>`)[1]?.split('</section>')[0]
      assert.ok(section, `${row.name}: missing ${size}`)
      const answers = areaAnswers(row, LIMIT)
      for (const kind of ['fd', 'spend', 'equity']) assert.ok(section.includes(answers[kind]))
      const [, fragment] = section.match(/href="\/\?ref=area-page#([^"]+)"/)
      assert.deepEqual(decodeScenario(fragment.replaceAll('&amp;', '&')), defaultsFor(row.name, size))
    }
  }
})
