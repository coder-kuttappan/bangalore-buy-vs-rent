import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { circle } from './lib/mapScale'

// A real map of Bangalore. The wards that make up each of our areas are
// shaded by how long buying takes to break even; the rest of the city is left
// unshaded because we have no estimate for it. Street map underneath from
// OpenStreetMap, ward boundaries from DataMeet (see scripts/build-map.mjs).

const NO_DATA = { color: '#a8a29e', weight: 1, opacity: 0.9, dashArray: '3 3', fill: false, interactive: false }


// colourFor(area) -> fill colour; labelFor(area) -> number on the map; tipFor(area) -> hover text
export default function AreaMap({ data, colourFor, labelFor, tipFor, selected, onPick, big, fill }) {
  const holder = useRef(null)
  const mapRef = useRef(null)
  const shapes = useRef({}) // area name -> its polygons
  const labels = useRef({}) // area name -> its label marker
  const cityBounds = useRef(null)
  const handlers = useRef({ onPick })
  useEffect(() => { handlers.current = { onPick } })

  // build the map once the ward data is in
  useEffect(() => {
    if (!data || mapRef.current) return
    // On a touch screen one finger scrolls the page, never the map: no
    // dragging, and a tap picks an area. Zoom with the buttons or two fingers.
    const map = L.map(holder.current, {
      scrollWheelZoom: false, zoomSnap: 0.25, attributionControl: true,
      dragging: !L.Browser.mobile,
    })
    mapRef.current = map
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 15,
      minZoom: 9,
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors · wards: DataMeet (CC BY 4.0)',
    }).addTo(map)

    const city = [] // every point of every ward: the view is fitted to the city itself
    const byArea = {}
    for (const [area, rings] of data.wards) {
      city.push(...rings.flat())
      if (!area) L.polygon(rings, NO_DATA).addTo(map)
      else (byArea[area] ||= []).push(...rings)
    }
    for (const [area, info] of Object.entries(data.areas)) {
      const rings = byArea[area] || [circle(info.centre)]
      const layer = L.polygon(rings, { weight: 1, fillOpacity: 0.78 }).addTo(map)
      layer.on('click', () => handlers.current.onPick(area))
      layer.bindTooltip(area, { sticky: true, direction: 'top', opacity: 0.95 })
      shapes.current[area] = layer
      labels.current[area] = L.marker(info.centre, {
        interactive: false,
        icon: L.divIcon({ className: 'area-label', html: '', iconSize: [0, 0] }),
      }).addTo(map)
    }
    cityBounds.current = L.latLngBounds(city)
    map.fitBounds(cityBounds.current, { padding: [4, 4] })
    // With 60+ areas the numbers crowd at city scale: show them once zoomed in
    // (the selected area always keeps its number).
    const showAt = map.getZoom() + 0.75
    const setLabels = () => holder.current?.classList.toggle('labels-off', map.getZoom() < showAt)
    map.on('zoomend', setLabels)
    setLabels()
    // the panel can grow (Expand) or the window resize: keep the map filling it
    const ro = new ResizeObserver(() => map.invalidateSize())
    ro.observe(holder.current)
    return () => { ro.disconnect(); map.remove(); mapRef.current = null; shapes.current = {}; labels.current = {} }
  }, [data])

  // expanded, the map is the page: let the mouse wheel and a finger move it
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    if (big) { map.scrollWheelZoom.enable(); map.dragging.enable() }
    else { map.scrollWheelZoom.disable(); if (L.Browser.mobile) map.dragging.disable() }
    // refit the city to the new size once the panel has grown or shrunk
    const t = setTimeout(() => {
      map.invalidateSize()
      if (cityBounds.current) map.fitBounds(cityBounds.current, { padding: [8, 8] })
    }, 50)
    return () => clearTimeout(t)
  }, [big])

  // recolour and relabel whenever the numbers or the selection change
  useEffect(() => {
    for (const [area, layer] of Object.entries(shapes.current)) {
      const fill = colourFor(area)
      const isSelected = area === selected
      layer.setStyle({
        fillColor: fill,
        color: isSelected ? '#1c1917' : '#ffffff',
        opacity: isSelected ? 1 : 0.7,
        weight: isSelected ? 2.5 : 1,
      })
      if (isSelected) layer.bringToFront()
      const el = labels.current[area]?.getElement()
      if (el) {
        el.innerHTML = `<span>${labelFor(area)}</span>`
        el.classList.toggle('is-selected', isSelected)
      }
      layer.setTooltipContent(tipFor(area))
    }
  })

  return (
    <div
      ref={holder}
      className={`w-full overflow-hidden rounded-xl ${big ? 'min-h-[60vh] flex-1' : fill ? 'min-h-[340px] flex-1' : 'area-map'}`}
      role="img"
      aria-label="Map of Bangalore with areas shaded by years until buying breaks even. The table of all areas has the same numbers."
    />
  )
}
