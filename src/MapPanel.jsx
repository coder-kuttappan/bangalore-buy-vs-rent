import { lazy, Suspense, useEffect, useState } from 'react'
import { halfYears } from './lib/format'
import { BREAK_EVEN_LIMIT_YEARS as LIMIT } from './lib/calc'
import { KIND_WORDS } from './lib/kinds'
import { at, colourFor, GRADIENT, TICKS } from './lib/mapScale'

const MapUnavailable = () => (
  <p className="rounded-xl bg-stone-100 p-4 pr-16 text-sm text-stone-700">
    The map couldn't load. The table of all areas, near the bottom of the page, has the same numbers.
  </p>
)
// the map and its library load only when the map is shown. If that download
// fails, the note takes the map's place instead of the page going blank
const AreaMap = lazy(() => import('./AreaMap').catch(() => ({ default: MapUnavailable })))

const label = (be) => (be === null ? `${LIMIT}+` : halfYears(be))

// The city map: each area shaded by years until buying breaks even, for the
// money choice the visitor has picked. Tapping an area opens it.
export default function MapPanel({ rows, kind, selected, onPick, fill = false }) {
  const [mapData, setMapData] = useState(null)
  const [big, setBig] = useState(false)
  // expanded: Esc closes it, and the page behind doesn't scroll
  useEffect(() => {
    if (!big) return
    const onKey = (e) => { if (e.key === 'Escape') setBig(false) }
    document.addEventListener('keydown', onKey)
    document.documentElement.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', onKey); document.documentElement.style.overflow = '' }
  }, [big])
  useEffect(() => {
    fetch(`${import.meta.env.BASE_URL}map.json`).then((r) => r.json()).then(setMapData).catch(() => setMapData(false))
  }, [])
  const byName = Object.fromEntries(rows.map((r) => [r.name, r]))
  const offView = mapData ? rows.filter((r) => mapData.areas[r.name]?.centre[0] > 13.16) : []

  return (
    <section
      aria-labelledby="map-title"
      className={big ? 'fixed inset-0 z-50 flex flex-col overflow-auto bg-white p-4 sm:p-6' : `rounded-2xl bg-white p-4 shadow-sm ${fill ? 'flex flex-1 flex-col' : ''}`}
      {...(big ? { role: 'dialog', 'aria-modal': 'true' } : {})}
    >
      <h2 id="map-title" className="text-base font-semibold text-stone-900">Years until buying breaks even, by area</h2>
      <p className="mt-1 text-sm text-stone-700">{KIND_WORDS[kind].if[0].toUpperCase() + KIND_WORDS[kind].if.slice(1)}. Tap an area to open it.</p>
      <figure className="mt-3 max-w-xl" aria-label="Key: teal means buying breaks even soon, indigo means renting wins for longer">
        <div className="flex justify-between text-xs font-semibold">
          <span className="text-teal-800">Buying wins sooner</span>
          <span className="text-indigo-800">Renting wins longer</span>
        </div>
        <div aria-hidden="true" className="mt-1 h-2.5 rounded-full ring-1 ring-inset ring-stone-900/10" style={{ background: GRADIENT }} />
        <div aria-hidden="true" className="relative mt-1 h-4 text-[11px] text-stone-600 tabular-nums">
          {TICKS.map(([y, t]) => (
            <span key={t} className="absolute -translate-x-1/2 last:-translate-x-full" style={{ left: at(y) }}>{t}</span>
          ))}
        </div>
        <figcaption className="mt-1 flex flex-wrap items-center gap-x-3 text-xs text-stone-600">
          <span>Years to break even. Expand the map to zoom in and see each area's number.</span>
          <span className="inline-flex items-center gap-1"><span aria-hidden="true" className="inline-block h-3 w-3 rounded-sm border border-dashed border-stone-400" />No estimate</span>
        </figcaption>
      </figure>
      <div className={big || fill ? 'relative mt-3 flex min-h-0 flex-1 flex-col' : 'relative mt-3'}>
        {mapData && (
          <button
            type="button"
            onClick={() => setBig(!big)}
            aria-label={big ? 'Close full-screen map' : 'Expand map'}
            title={big ? 'Close full screen' : 'Full screen'}
            className="absolute right-2.5 top-2.5 z-[1000] grid h-11 w-11 place-items-center rounded-md border-2 border-black/20 bg-white bg-clip-padding text-stone-800 hover:bg-stone-50"
          >
            <svg aria-hidden="true" viewBox="0 0 20 20" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              {big ? <path d="M8 3v5H3M12 3v5h5M8 17v-5H3M12 17v-5h5" /> : <path d="M3 8V3h5M17 8V3h-5M3 12v5h5M17 12v5h-5" />}
            </svg>
          </button>
        )}
        {mapData === false ? (
          <MapUnavailable />
        ) : (
          <Suspense fallback={<div className="area-map rounded-xl bg-stone-100" />}>
            <AreaMap
              data={mapData}
              selected={selected}
              colourFor={(name) => colourFor(byName[name][kind].breakEven)}
              labelFor={(name) => label(byName[name][kind].breakEven)}
              tipFor={(name) => {
                const be = byName[name][kind].breakEven
                return `${name}: ${be === null ? `${LIMIT}+ years, renting wins` : `${halfYears(be)} years`}`
              }}
              onPick={(name) => { setBig(false); onPick(name) }}
              big={big}
              fill={fill}
            />
          </Suspense>
        )}
      </div>
      {offView.map((r) => (
        <p key={r.name} className="mt-2 text-xs text-stone-700">
          {r.name} is north of this view ({label(r[kind].breakEven)} years).{' '}
          <button type="button" onClick={() => onPick(r.name)} className="font-medium text-teal-800 underline decoration-dotted underline-offset-2">
            Open {r.name}
          </button>
        </p>
      ))}
    </section>
  )
}
