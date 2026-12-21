// The map's colour scale and shapes, shared by the calculator's live map
// (MapPanel, AreaMap) and the static map on the area pages.
import { BREAK_EVEN_LIMIT_YEARS as LIMIT } from './calc.js'

// Two hues that already mean something on this site: teal is buying, indigo is
// renting. Soon break-even is deep teal; around 10 years (the page's default
// horizon) it fades to a neutral stone; long break-even deepens into indigo,
// and 25+ ("renting wins") is the deepest indigo. Lightness runs light at the
// middle and dark at both ends, so it still reads without colour. Every area
// also has its number in a hover label and in the table.
export const STOPS = [
  [2, [19, 78, 74]],     // teal-900
  [5, [13, 148, 136]],   // teal-600
  [10, [231, 229, 228]], // stone-200, the neutral middle
  [15, [129, 140, 248]], // indigo-400
  [25, [49, 46, 129]],   // indigo-900
]
const hex = (rgb) => '#' + rgb.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')
export function colourFor(be) {
  const y = be === null ? 25 : Math.min(Math.max(be, 2), 25)
  const i = STOPS.findIndex(([at]) => y <= at)
  if (i <= 0) return hex(STOPS[0][1])
  const [a0, c0] = STOPS[i - 1]
  const [a1, c1] = STOPS[i]
  const t = (y - a0) / (a1 - a0)
  return hex(c0.map((v, k) => v + (c1[k] - v) * t))
}
export const at = (y) => `${((y - 2) / 23) * 100}%`
export const GRADIENT = `linear-gradient(to right, ${STOPS.map(([y, c]) => `${hex(c)} ${at(y)}`).join(', ')})`
export const TICKS = [[3, '3'], [7, '7'], [10, '10'], [15, '15'], [25, `${LIMIT}+`]]

// a round stand-in for an area with no ward of its own
export function circle(centre, km = 1.4, steps = 28) {
  const [lat, lon] = centre
  return Array.from({ length: steps }, (_, i) => {
    const t = (i / steps) * 2 * Math.PI
    return [lat + (km / 111.2) * Math.sin(t), lon + (km / (111.2 * Math.cos(lat * Math.PI / 180))) * Math.cos(t)]
  })
}
