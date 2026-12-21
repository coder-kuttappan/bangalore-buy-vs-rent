import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { circle } from './lib/mapScale'

// A real map of Bangalore. The wards that make up each of our areas are
// shaded by how long buying takes to break even; the rest of the city is left
// pale because we have no estimate for it. Ward boundaries from DataMeet (see
// scripts/build-map.mjs).
// In the page the map is a still picture of the whole city, drawn like the one
// on the area pages: no street map, white borders, no zooming. Expanded, it
// becomes a real map: the OpenStreetMap streets fade in underneath, and it
// zooms and pans, with each area's number once you zoom in.

const NO_DATA = { color: '#a8a29e', weight: 0.75, opacity: 0.9, dashArray: '3 3', fill: true, fillColor: '#f5f5f4', fillOpacity: 1, interactive: false }
const WARDS_CREDIT = 'wards: DataMeet (CC BY 4.0)'


// colourFor(area) -> fill colour; labelFor(area) -> number on the map; tipFor(area) -> hover text
export default function AreaMap({ data, colourFor, labelFor, tipFor, selected, onPick, big, fill }) {
  const holder = useRef(null)
  const mapRef = useRef(null)
  const shapes = useRef({}) // area name -> its polygons
  const labels = useRef({}) // area name -> its label marker
  const cityBounds = useRef(null)
  const streets = useRef(null) // the street map, shown only when expanded
  const zoomButtons = useRef(null)
  const blanks = useRef([]) // wards with no estimate
  const handlers = useRef({ onPick })
  useEffect(() => { handlers.current = { onPick } })

  // build the map once the ward data is in
  useEffect(() => {
    if (!data || mapRef.current) return
    // Starts as a still picture: nothing to drag or zoom, so one finger always
    // scrolls the page, and a tap picks an area. Expanding turns it into a map.
    const map = L.map(holder.current, {
      zoomControl: false, zoomSnap: 0.25, attributionControl: true,
      scrollWheelZoom: false, dragging: false, touchZoom: false, doubleClickZoom: false, boxZoom: false, keyboard: false,
    })
    mapRef.current = map
    map.attributionControl.setPrefix(false).addAttribution(WARDS_CREDIT)
    streets.current = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 15,
      minZoom: 9,
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    })
    zoomButtons.current = L.control.zoom({ position: 'topleft' })

    const city = [] // every point of every ward: the view is fitted to the city itself
    const byArea = {}
    for (const [area, rings] of data.wards) {
      city.push(...rings.flat())
      if (!area) blanks.current.push(L.polygon(rings, NO_DATA).addTo(map))
      else (byArea[area] ||= []).push(...rings)
    }
    for (const [area, info] of Object.entries(data.areas)) {
      const rings = byArea[area] || [circle(info.centre)]
      const layer = L.polygon(rings, { weight: 0.75, fillOpacity: 0.85 }).addTo(map)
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
    return () => { ro.disconnect(); map.remove(); mapRef.current = null; shapes.current = {}; labels.current = {}; blanks.current = [] }
  }, [data])

  // expanded, the map is the page: streets underneath, and the wheel, a finger,
  // the buttons and the keyboard all move it. Closed, it's a picture again.
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    const moves = [map.scrollWheelZoom, map.dragging, map.touchZoom, map.doubleClickZoom, map.boxZoom, map.keyboard]
    if (big) {
      streets.current.addTo(map).bringToBack()
      zoomButtons.current.addTo(map)
      moves.forEach((m) => m.enable())
    } else {
      streets.current.remove()
      zoomButtons.current.remove()
      moves.forEach((m) => m.disable())
    }
    // with streets underneath, let them show through: blank wards go clear and
    // shaded areas a little lighter
    for (const w of blanks.current) w.setStyle({ fillOpacity: big ? 0 : 1 })
    for (const layer of Object.values(shapes.current)) layer.setStyle({ fillOpacity: big ? 0.7 : 0.85 })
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
        opacity: 1,
        weight: isSelected ? 2.5 : 0.75,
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

  // Leaflet owns the inner box's classes; React only styles the outer one, so
  // a re-render can't wipe Leaflet's own classes
  return (
    <div
      className={`relative w-full overflow-hidden rounded-xl ${big ? 'min-h-[60vh] flex-1' : fill ? 'min-h-[340px] flex-1' : 'area-map'} ${big ? '' : 'map-still'}`}
      role="img"
      aria-label="Map of Bangalore with areas shaded by years until buying breaks even. The table of all areas has the same numbers."
    >
      <div ref={holder} className="absolute inset-0" />
    </div>
  )
}
