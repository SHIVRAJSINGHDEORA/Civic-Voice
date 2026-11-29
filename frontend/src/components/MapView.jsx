import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import mapboxgl from 'mapbox-gl'
import { MapPin, AlertTriangle } from 'lucide-react'
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert'
import { useConfig } from '@/contexts/NotificationContext'
import IssueCard from './IssueCard'

const JAIPUR_CENTER = [75.7873, 26.9124]

function getMarkerColor(priorityScore = 0) {
  if (priorityScore >= 76) return '#dc2626' // red
  if (priorityScore >= 51) return '#ea580c' // orange
  if (priorityScore >= 26) return '#d97706' // amber
  return '#16a34a' // green
}

export default function MapView({ issues = [], onIssueClick, center = JAIPUR_CENTER, zoom = 11.5 }) {
  const mapContainerRef = useRef(null)
  const mapRef = useRef(null)
  const markersRef = useRef([])
  const navigate = useNavigate()
  const config = useConfig()

  const mapboxToken = import.meta.env.VITE_MAPBOX_TOKEN || config.mapboxToken

  useEffect(() => {
    if (!mapboxToken || !mapContainerRef.current) return

    mapboxgl.accessToken = mapboxToken

    const map = new mapboxgl.Map({
      container: mapContainerRef.current,
      style: 'mapbox://styles/mapbox/streets-v12',
      center,
      zoom,
    })

    map.addControl(new mapboxgl.NavigationControl(), 'top-right')
    mapRef.current = map

    return () => {
      markersRef.current.forEach((m) => m.remove())
      markersRef.current = []
      map.remove()
      mapRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapboxToken])

  useEffect(() => {
    const map = mapRef.current
    if (!map || !mapboxToken) return

    // Clear old markers
    markersRef.current.forEach((m) => m.remove())
    markersRef.current = []

    issues.forEach((issue) => {
      const coords = issue.location?.coordinates
      if (!coords || coords.length !== 2) return

      const color = getMarkerColor(issue.priorityScore)
      const popupEl = document.createElement('div')
      popupEl.className = 'p-1 max-w-[220px]'
      popupEl.innerHTML = `
        <div style="font-weight:600;font-size:13px;margin-bottom:4px;color:#111827">${issue.title}</div>
        <div style="font-size:11px;color:#4b5563;margin-bottom:6px">
          ${issue.category || ''} · Priority ${Math.round(issue.priorityScore || 0)} · ${issue.supporterCount ?? 0} supporters
        </div>
        <button data-issue-id="${issue._id}" style="font-size:12px;color:#2563eb;font-weight:600;background:none;border:none;padding:0;cursor:pointer;">
          View Details →
        </button>
      `

      popupEl.querySelector('button')?.addEventListener('click', () => {
        if (onIssueClick) {
          onIssueClick(issue)
        } else {
          navigate(`/issues/${issue._id}`)
        }
      })

      const popup = new mapboxgl.Popup({ offset: 20 }).setDOMContent(popupEl)
      const marker = new mapboxgl.Marker({ color })
        .setLngLat(coords)
        .setPopup(popup)
        .addTo(map)

      markersRef.current.push(marker)
    })
  }, [issues, mapboxToken, navigate, onIssueClick])

  if (!mapboxToken) {
    return (
      <div className="space-y-4">
        <Alert variant="warning">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Mapbox API Token Not Set</AlertTitle>
          <AlertDescription>
            Map requires a Mapbox API token. Add <code>VITE_MAPBOX_TOKEN</code> to <code>.env</code> and rebuild to enable the interactive Mapbox map. Showing issues by location below instead.
          </AlertDescription>
        </Alert>

        {issues.length === 0 ? (
          <div className="rounded-xl border bg-muted/30 p-12 text-center text-muted-foreground">
            <MapPin className="h-10 w-10 mx-auto mb-3 opacity-40" />
            <p>No issues match the selected filters.</p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {issues.map((issue) => (
              <IssueCard key={issue._id} issue={issue} />
            ))}
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="relative w-full h-[65vh] min-h-[420px] rounded-xl overflow-hidden border shadow-sm">
      <div ref={mapContainerRef} className="w-full h-full" />
      <div className="absolute bottom-3 left-3 bg-white/95 backdrop-blur rounded-lg px-3 py-2 text-xs shadow border flex items-center gap-3">
        <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-red-600" /> Critical</span>
        <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-orange-600" /> High</span>
        <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-amber-600" /> Medium</span>
        <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-green-600" /> Low</span>
      </div>
    </div>
  )
}
