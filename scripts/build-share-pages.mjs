// Runs after the site is built. Writes one page per area at
// dist/a/<area>/index.html, and dist/sitemap.xml listing them.
//
// Each area page is a real, indexable page about that area (the 1, 2 and 3 BHK
// answers, the estimates behind it, how sure we are). A shared link to it
// carries the sharer's scenario after "#", and then the page sends the visitor
// straight to the calculator with that scenario intact. See src/lib/areaPage.js.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { simulate, findBreakEven, BREAK_EVEN_LIMIT_YEARS as LIMIT } from '../src/lib/calc.js'
import { compareAreas, defaultsFor } from '../src/lib/scenario.js'
import { AREAS, DATA_ASOF, CITY_APPRECIATION } from '../src/data/areas.js'
import { renderAreaPage, renderSitemap, areaSlug, SIZES } from '../src/lib/areaPage.js'
import { renderCityMap } from '../src/lib/staticMap.js'

// every area's row for each flat size, worked out the way the calculator does
const bySize = Object.fromEntries(SIZES.map((size) => [size, compareAreas(defaultsFor(undefined, size), simulate, findBreakEven)]))
const rows = bySize['2 BHK']
const names = AREAS.map((a) => a.name)
const mapData = JSON.parse(readFileSync(new URL('../public/map.json', import.meta.url)))
mkdirSync(new URL('../dist/a/', import.meta.url), { recursive: true })
writeFileSync(new URL('../dist/a/map.svg', import.meta.url), renderCityMap(mapData, rows, (n) => `/a/${areaSlug(n)}/`))
for (const row of rows) {
  const area = AREAS.find((a) => a.name === row.name)
  const sizeRows = Object.fromEntries(SIZES.map((size) => [size, bySize[size].find((r) => r.name === row.name)]))
  const html = renderAreaPage({ area, rows: sizeRows, cityRows: rows, mapData, others: names, limit: LIMIT, asOf: DATA_ASOF, city: CITY_APPRECIATION })
  const slug = areaSlug(row.name)
  mkdirSync(new URL(`../dist/a/${slug}/`, import.meta.url), { recursive: true })
  writeFileSync(new URL(`../dist/a/${slug}/index.html`, import.meta.url), html)
}
writeFileSync(new URL('../dist/sitemap.xml', import.meta.url), renderSitemap(names.map(areaSlug)))
console.log(`Wrote ${rows.length} area pages to dist/a/ and dist/sitemap.xml`)
