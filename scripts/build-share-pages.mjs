// Runs after the site is built. Writes one page per area at
// dist/a/<area>/index.html, and dist/sitemap.xml listing them.
//
// Each area page is a real, indexable page about that area (the typical 2 BHK
// answer, the estimates behind it, how sure we are). A shared link to it
// carries the sharer's scenario after "#", and then the page sends the visitor
// straight to the calculator with that scenario intact. See src/lib/areaPage.js.

import { mkdirSync, writeFileSync } from 'node:fs'
import { simulate, findBreakEven, BREAK_EVEN_LIMIT_YEARS as LIMIT } from '../src/lib/calc.js'
import { compareAreas, defaultsFor } from '../src/lib/scenario.js'
import { AREAS, DATA_ASOF, CITY_APPRECIATION } from '../src/data/areas.js'
import { renderAreaPage, renderSitemap, areaSlug } from '../src/lib/areaPage.js'

const rows = compareAreas(defaultsFor(), simulate, findBreakEven)
const names = AREAS.map((a) => a.name)
for (const row of rows) {
  const area = AREAS.find((a) => a.name === row.name)
  const html = renderAreaPage({ area, row, others: names, limit: LIMIT, asOf: DATA_ASOF, city: CITY_APPRECIATION })
  const slug = areaSlug(row.name)
  mkdirSync(new URL(`../dist/a/${slug}/`, import.meta.url), { recursive: true })
  writeFileSync(new URL(`../dist/a/${slug}/index.html`, import.meta.url), html)
}
writeFileSync(new URL('../dist/sitemap.xml', import.meta.url), renderSitemap(names.map(areaSlug)))
console.log(`Wrote ${rows.length} area pages to dist/a/ and dist/sitemap.xml`)
