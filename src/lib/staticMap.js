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

// rows: every area's 2 BHK compareAreas() row
export function renderCityMap(mapData, rows) {
  const { xy, width, height } = projection(mapData)
  const byName = Object.fromEntries(rows.map((r) => [r.name, r]))
  const empty = mapData.wards
    .filter(([area]) => !area)
    .map(([, rings]) => `<path d="${rings.map((r) => ringPath(r, xy)).join('')}"/>`)
    .join('')
  const shaded = Object.entries(areaRings(mapData))
    .filter(([area]) => byName[area])
    .map(([area, rings]) => `<path fill="${colourFor(byName[area].fd.breakEven)}" d="${rings.map((r) => ringPath(r, xy)).join('')}"><title>${area}</title></path>`)
    .join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">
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
