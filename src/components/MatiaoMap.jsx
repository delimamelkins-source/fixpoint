import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

// Center of Barangay Matiao, City of Mati, Davao Oriental
export const MATIAO_CENTER = [6.942, 126.245]

function getMarkerColor(report) {
  if (report.status === 'resolved') return '#bef264' // lime-300
  if (report.status === 'rejected') return '#a3a3a3' // neutral-400
  if (report.severity === 'high') return '#fb7185' // rose-400
  if (report.severity === 'medium' || report.status === 'in_progress') return '#fcd34d' // amber-300
  return '#d9f99d' // lime-200
}

function escapeHtml(text) {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/**
 * Open-source Leaflet + OpenStreetMap component for Barangay Matiao.
 * - mode="view": displays color-coded pins for reports with coordinates.
 * - mode="picker": lets a resident click anywhere on the map to pin an issue.
 */
export default function MatiaoMap({
  mode = 'view',
  reports = [],
  latitude = null,
  longitude = null,
  onPick,
  heightClass = 'h-[420px]',
}) {
  const containerRef = useRef(null)
  const mapRef = useRef(null)
  const layerRef = useRef(null)

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return

    const initialCenter =
      mode === 'picker' && latitude != null && longitude != null
        ? [latitude, longitude]
        : MATIAO_CENTER

    const map = L.map(containerRef.current, {
      center: initialCenter,
      zoom: mode === 'picker' ? 15 : 14,
      scrollWheelZoom: true,
    })

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map)

    const layerGroup = L.layerGroup().addTo(map)

    mapRef.current = map
    layerRef.current = layerGroup

    // Ensure tiles size correctly inside modals/tabs
    setTimeout(() => {
      map.invalidateSize()
    }, 150)

    return () => {
      map.remove()
      mapRef.current = null
      layerRef.current = null
    }
  }, [mode])

  // Click handler for picker mode
  useEffect(() => {
    const map = mapRef.current
    if (!map || mode !== 'picker' || !onPick) return

    function handleClick(e) {
      const lat = Number(e.latlng.lat.toFixed(6))
      const lng = Number(e.latlng.lng.toFixed(6))
      onPick(lat, lng)
    }

    map.on('click', handleClick)
    return () => {
      map.off('click', handleClick)
    }
  }, [mode, onPick])

  // Render marker(s)
  useEffect(() => {
    const map = mapRef.current
    const group = layerRef.current
    if (!map || !group) return

    group.clearLayers()

    if (mode === 'picker') {
      if (latitude != null && longitude != null) {
        L.circleMarker([latitude, longitude], {
          radius: 10,
          fillColor: '#fcd34d',
          color: '#171717',
          weight: 3,
          opacity: 1,
          fillOpacity: 0.95,
        })
          .bindPopup(
            `<strong>Pinned Location</strong><br/>${latitude.toFixed(5)}, ${longitude.toFixed(5)}`
          )
          .addTo(group)

        map.panTo([latitude, longitude], { animate: true })
      }
      return
    }

    // View mode: plot all reports that have coordinates
    const pinned = reports.filter(
      (r) => typeof r.latitude === 'number' && typeof r.longitude === 'number'
    )

    pinned.forEach((report) => {
      const color = getMarkerColor(report)
      const marker = L.circleMarker([report.latitude, report.longitude], {
        radius: 9,
        fillColor: color,
        color: '#171717',
        weight: 2.5,
        opacity: 1,
        fillOpacity: 0.95,
      })

      const popupHtml = `
        <div style="min-width:190px;font-family:system-ui,sans-serif;color:#171717;">
          <div style="font-size:11px;font-weight:700;text-transform:uppercase;opacity:0.7;">
            #${report.id} · ${escapeHtml(report.issue_categories?.name || 'Issue')}
          </div>
          <div style="font-size:14px;font-weight:800;margin:2px 0 4px;">
            ${escapeHtml(report.title)}
          </div>
          <div style="font-size:12px;margin-bottom:4px;">
            <strong>${escapeHtml(report.puroks?.name || '')}</strong> — ${escapeHtml(report.landmark)}
          </div>
          <div style="font-size:11px;font-weight:700;">
            Status: ${escapeHtml(String(report.status).replace('_', ' ').toUpperCase())} · Severity: ${escapeHtml(String(report.severity).toUpperCase())}
          </div>
        </div>
      `
      marker.bindPopup(popupHtml).addTo(group)
    })

    if (pinned.length > 0) {
      const bounds = L.latLngBounds(pinned.map((r) => [r.latitude, r.longitude]))
      map.fitBounds(bounds, { padding: [45, 45], maxZoom: 16 })
    }
  }, [mode, reports, latitude, longitude])

  return (
    <div
      ref={containerRef}
      className={`w-full overflow-hidden rounded-2xl border border-neutral-800 ${heightClass}`}
      style={{ zIndex: 1 }}
    />
  )
}
