// The city map on the area pages, drawn at build time as plain SVG: no script,
// no map library, nothing to load but one image.
// - renderCityMap() is the whole city, each area shaded by years until buying
//   breaks even (typical 2 BHK, difference in an FD), written once to
//   /a/map.svg and shared by every area page.
// - renderHighlight() is the outline of one area, drawn over that image in an
//   SVG with the same viewBox.
// Ward boundaries come from public/map.json (DataMeet, CC BY 4.0), the same
// file the calculator's live map uses.

import { circle, colourFor } from './mapScale.js'

const WIDTH = 600

// fit a flat projection to every ward point; x grows east, y grows south
export function projection(mapData) {
  const pts = mapData.wards.flatMap(([, rings]) => rings.flat())
  const lats = pts.map((p) => p[0])
  const lons = pts.map((p) => p[1])
  const [minLat, maxLat, minLon, maxLon] = [Math.min(...lats), Math.max(...lats), Math.min(...lons), Math.max(...lons)]
  const k = Math.cos(((minLat + maxLat) / 2) * Math.PI / 180)
  const scale = WIDTH / ((maxLon - minLon) * k)
  const height = Math.round((maxLat - minLat) * scale)
  const xy = ([lat, lon]) => [((lon - minLon) * k * scale).toFixed(1), ((maxLat - lat) * scale).toFixed(1)]
  return { xy, width: WIDTH, height }
}

const ringPath = (ring, xy) => 'M' + ring.map((p) => xy(p).join(',')).join('L') + 'Z'

// each area's rings: its wards, or a round stand-in where it has none
function areaRings(mapData) {
  const byArea = {}
  for (const [area, rings] of mapData.wards) if (area) (byArea[area] ||= []).push(...rings)
  for (const [area, info] of Object.entries(mapData.areas)) byArea[area] ||= [circle(info.centre)]
  return byArea
}

// rows: every area's 2 BHK compareAreas() row; hrefFor(name): that area's page.
// Each area is a link (the page shows the map in an <object>, so links open in
// the whole tab); they stay out of the keyboard order, since the page already
// lists the nearby areas as ordinary links.
export function renderCityMap(mapData, rows, hrefFor) {
  const { xy, width, height } = projection(mapData)
  const byName = Object.fromEntries(rows.map((r) => [r.name, r]))
  const empty = mapData.wards
    .filter(([area]) => !area)
    .map(([, rings]) => `<path d="${rings.map((r) => ringPath(r, xy)).join('')}"/>`)
    .join('')
  const shaded = Object.entries(areaRings(mapData))
    .filter(([area]) => byName[area])
    .map(([area, rings]) => `<a href="${hrefFor(area)}" target="_top" tabindex="-1"><path fill="${colourFor(byName[area].fd.breakEven)}" d="${rings.map((r) => ringPath(r, xy)).join('')}"/><title>${area}</title></a>`)
    .join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">
<style>a { cursor: pointer; } a:hover path { fill-opacity: 1; stroke: #1c1917; stroke-width: 1.5; }</style>
<g fill="#f5f5f4" stroke="#a8a29e" stroke-width="0.6" stroke-dasharray="2 2">${empty}</g>
<g fill-opacity="0.85" stroke="#fff" stroke-width="0.6">${shaded}</g>
</svg>
`
}

// the outline of one area, for drawing over map.svg
export function renderHighlight(mapData, name) {
  const { xy, width, height } = projection(mapData)
  const rings = areaRings(mapData)[name]
  const info = mapData.areas[name]
  if (!rings || !info) return null
  return {
    width,
    height,
    svg: `<path d="${rings.map((r) => ringPath(r, xy)).join('')}" fill="none" stroke="#1c1917" stroke-width="5" stroke-linejoin="round" opacity="0.25"/>
            <path d="${rings.map((r) => ringPath(r, xy)).join('')}" fill="none" stroke="#1c1917" stroke-width="2.25" stroke-linejoin="round"/>`,
  }
}

// Names printed on the map for the area and its neighbours (shown on phones,
// where there is no hover). Each name sits at its area's centre, or nudged
// above, below or sideways to clear the names already placed; one that can't
// be placed is left off, since the list under the map names them all.
export function renderLabels(mapData, names, own) {
  const { xy, width, height } = projection(mapData)
  const size = 21
  const placed = []
  const out = []
  for (const name of names) {
    const info = mapData.areas[name]
    if (!info) continue
    const [x0, y0] = xy(info.centre).map(Number)
    const w = name.length * size * 0.56 + 8
    const h = size + 4
    const tries = [[0, 0], [0, -h], [0, h], [w / 2 + 6, 0], [-w / 2 - 6, 0], [0, -2 * h], [0, 2 * h]]
    for (const [dx, dy] of tries) {
      const x = Math.min(Math.max(x0 + dx, w / 2), width - w / 2)
      const y = Math.min(Math.max(y0 + dy, h), height - 4)
      const box = [x - w / 2, y - h + 4, x + w / 2, y + 4]
      if (placed.some((b) => box[0] < b[2] && box[2] > b[0] && box[1] < b[3] && box[3] > b[1])) continue
      placed.push(box)
      out.push(`<text x="${x.toFixed(1)}" y="${y.toFixed(1)}"${name === own ? ' class="own"' : ''}>${name}</text>`)
      break
    }
  }
  return out.join('')
}
