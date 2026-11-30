import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import mapboxgl from 'mapbox-gl'
import { MapPin, Users, ArrowUpRight, Compass } from 'lucide-react'
import { useConfig } from '@/contexts/NotificationContext'

const JAIPUR_CENTER = [75.7873, 26.9124]

// Geographic bounds of Jaipur demo area for the Sand & Navy fallback canvas
const BOUNDS = {
  minLng: 75.72,
  maxLng: 75.87,
  minLat: 26.80,
  maxLat: 26.97,
}

const LOCALITY_WATERMARKS = [
  { name: 'Amer Road', lng: 75.851, lat: 26.953 },
  { name: 'Vaishali Nagar', lng: 75.736, lat: 26.915 },
  { name: 'MI Road', lng: 75.789, lat: 26.914 },
  { name: 'Johari Bazaar', lng: 75.824, lat: 26.924 },
  { name: 'C-Scheme', lng: 75.792, lat: 26.904 },
  { name: 'Sodala', lng: 75.768, lat: 26.906 },
  { name: 'Mansarovar', lng: 75.758, lat: 26.867 },
  { name: 'Malviya Nagar', lng: 75.809, lat: 26.855 },
  { name: 'Jagatpura', lng: 75.848, lat: 26.836 },
]

function getMarkerColor(priorityScore = 0, status = '') {
  if (status === 'resolved') return '#0F1E36' // Navy for resolved
  if (priorityScore >= 76) return '#DC2626' // Critical red
  if (priorityScore >= 51) return '#F26419' // Tangerine high
  if (priorityScore >= 26) return '#EA8C2E' // Warm amber-tangerine
  return '#1B3154' // Navy low
}

function projectToPercent(coords) {
  const [lng, lat] = coords
  const x = ((lng - BOUNDS.minLng) / (BOUNDS.maxLng - BOUNDS.minLng)) * 78 + 11
  const y = (1 - (lat - BOUNDS.minLat) / (BOUNDS.maxLat - BOUNDS.minLat)) * 76 + 12
  return {
    left: `${Math.max(8, Math.min(92, x))}%`,
    top: `${Math.max(10, Math.min(88, y))}%`,
  }
}

export default function MapView({
  issues = [],
  onIssueClick,
  selectedIssue = null,
  center = JAIPUR_CENTER,
  zoom = 11.8,
  fullHeight = false,
  className = '',
}) {
  const mapContainerRef = useRef(null)
  const mapRef = useRef(null)
  const markersRef = useRef([])
  const navigate = useNavigate()
  const config = useConfig()
  const [activePin, setActivePin] = useState(null)

  const mapboxToken = import.meta.env.VITE_MAPBOX_TOKEN || config.mapboxToken

  // Initialize Mapbox GL map when token is available
  useEffect(() => {
    if (!mapboxToken || !mapContainerRef.current) return

    mapboxgl.accessToken = mapboxToken

    const map = new mapboxgl.Map({
      container: mapContainerRef.current,
      style: 'mapbox://styles/mapbox/streets-v12',
      center,
      zoom,
    })

    map.addControl(new mapboxgl.NavigationControl(), 'bottom-right')
    mapRef.current = map

    return () => {
      markersRef.current.forEach((entry) => {
        try {
          ;(entry?.marker || entry)?.remove?.()
        } catch {
          // ignore
        }
      })
      markersRef.current = []
      try {
        map.remove()
      } catch {
        // ignore cleanup errors on rapid route transitions
      }
      mapRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapboxToken])

  // Render Mapbox markers
  useEffect(() => {
    const map = mapRef.current
    if (!map || !mapboxToken) return

    markersRef.current.forEach((entry) => {
      try {
        ;(entry?.marker || entry)?.remove?.()
      } catch {
        // ignore
      }
    })
    markersRef.current = []

    issues.forEach((issue) => {
      const coords = issue.location?.coordinates
      if (!coords || coords.length !== 2) return

      const color = getMarkerColor(issue.priorityScore, issue.status)
      const popupEl = document.createElement('div')
      popupEl.className = 'p-1.5 max-w-[230px]'
      popupEl.innerHTML = `
        <div style="font-weight:700;font-size:13px;margin-bottom:4px;color:#0F1E36">${issue.title}</div>
        <div style="font-size:11px;color:#475569;margin-bottom:8px">
          ${issue.locationDescription || issue.category || ''} · Priority ${Math.round(issue.priorityScore || 0)} · ${issue.supporterCount ?? 0} supporters
        </div>
        <button data-issue-id="${issue._id}" style="font-size:12px;color:#F26419;font-weight:700;background:none;border:none;padding:0;cursor:pointer;">
          Open Issue Details →
        </button>
      `

      popupEl.querySelector('button')?.addEventListener('click', () => {
        if (onIssueClick) {
          onIssueClick(issue)
        } else {
          navigate(`/issues/${issue._id}`)
        }
      })

      const popup = new mapboxgl.Popup({ offset: 22 }).setDOMContent(popupEl)
      const marker = new mapboxgl.Marker({ color })
        .setLngLat(coords)
        .setPopup(popup)
        .addTo(map)

      markersRef.current.push({ marker, id: issue._id })
    })
  }, [issues, mapboxToken, navigate, onIssueClick])

  // Fly to selected issue when sidebar item is clicked
  useEffect(() => {
    if (!selectedIssue) return
    setActivePin(selectedIssue)

    const map = mapRef.current
    const coords = selectedIssue.location?.coordinates
    if (map && mapboxToken && coords?.length === 2) {
      map.flyTo({ center: coords, zoom: 14, essential: true })
      const entry = markersRef.current.find((m) => m.id === selectedIssue._id)
      if (entry?.marker && !entry.marker.getPopup()?.isOpen()) {
        entry.marker.togglePopup()
      }
    }
  }, [selectedIssue, mapboxToken])

  const containerSize = fullHeight
    ? 'w-full h-full'
    : 'w-full h-[65vh] min-h-[420px] rounded-2xl border border-sand-border shadow-sm'

  // Minimalist Sand & Navy Interactive Canvas Fallback when Mapbox token is unset
  if (!mapboxToken) {
    const displayedPin = activePin || selectedIssue

    return (
      <div
        className={`relative overflow-hidden bg-[#F5EFE2] select-none ${containerSize} ${className}`}
        onClick={() => setActivePin(null)}
      >
        {/* Subtle topographic / street grid */}
        <svg className="absolute inset-0 w-full h-full opacity-55 pointer-events-none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="sand-grid" width="64" height="64" patternUnits="userSpaceOnUse">
              <path d="M 64 0 L 0 0 0 64" fill="none" stroke="#E3D8C5" strokeWidth="1" />
            </pattern>
            <pattern id="sand-subgrid" width="16" height="16" patternUnits="userSpaceOnUse">
              <path d="M 16 0 L 0 0 0 16" fill="none" stroke="#EDE4D3" strokeWidth="0.6" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#sand-subgrid)" />
          <rect width="100%" height="100%" fill="url(#sand-grid)" />
          {/* Stylized arterial roads */}
          <path d="M 0 38% Q 42% 45% 100% 35%" fill="none" stroke="#DFD2BC" strokeWidth="5" />
          <path d="M 35% 0 Q 48% 50% 58% 100%" fill="none" stroke="#DFD2BC" strokeWidth="5" />
          <path d="M 15% 75% Q 55% 65% 90% 80%" fill="none" stroke="#E7DCC8" strokeWidth="3.5" />
          <circle cx="46%" cy="44%" r="70" fill="none" stroke="#DFD2BC" strokeWidth="2.5" strokeDasharray="6 6" />
        </svg>

        {/* Jaipur Locality Labels */}
        {LOCALITY_WATERMARKS.map((loc) => {
          const pos = projectToPercent([loc.lng, loc.lat])
          return (
            <div
              key={loc.name}
              style={pos}
              className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none text-[10px] sm:text-xs font-semibold tracking-wider uppercase text-navy/30"
            >
              {loc.name}
            </div>
          )
        })}

        {/* Interactive Issue Pins */}
        {issues.map((issue) => {
          const coords = issue.location?.coordinates
          if (!coords || coords.length !== 2) return null
          const pos = projectToPercent(coords)
          const color = getMarkerColor(issue.priorityScore, issue.status)
          const isSelected = displayedPin?._id === issue._id

          return (
            <button
              key={issue._id}
              type="button"
              style={pos}
              onClick={(e) => {
                e.stopPropagation()
                setActivePin(issue)
              }}
              className={`absolute -translate-x-1/2 -translate-y-full group z-10 transition-transform ${
                isSelected ? 'scale-125 z-20' : 'hover:scale-115'
              }`}
              aria-label={issue.title}
            >
              <div className="relative flex flex-col items-center">
                {isSelected && (
                  <span
                    className="absolute -inset-2 rounded-full animate-ping opacity-30"
                    style={{ backgroundColor: color }}
                  />
                )}
                <div
                  className="h-8 w-8 rounded-full border-2 border-white shadow-lg flex items-center justify-center text-white text-[10px] font-bold"
                  style={{ backgroundColor: color }}
                >
                  {Math.round(issue.priorityScore || 0)}
                </div>
                <div
                  className="w-2 h-2 rotate-45 -mt-1 border-r border-b border-white"
                  style={{ backgroundColor: color }}
                />
              </div>
            </button>
          )
        })}

        {/* Selected Pin Floating Preview Card */}
        {displayedPin && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute bottom-16 left-1/2 -translate-x-1/2 md:left-auto md:translate-x-0 md:right-6 md:bottom-20 z-30 w-[300px] rounded-2xl bg-white/95 backdrop-blur-md border border-sand-border shadow-2xl p-4"
          >
            <div className="flex items-start justify-between gap-2 mb-1.5">
              <span className="inline-flex items-center rounded-full bg-tangerine-soft text-tangerine px-2 py-0.5 text-[10px] font-bold uppercase">
                Priority {Math.round(displayedPin.priorityScore || 0)}
              </span>
              <span className="text-[11px] font-medium text-navy/60 capitalize">
                {displayedPin.status}
              </span>
            </div>
            <h4 className="font-semibold text-sm text-navy line-clamp-2 mb-1">
              {displayedPin.title}
            </h4>
            {displayedPin.locationDescription && (
              <p className="text-xs text-navy/65 flex items-center gap-1 mb-3">
                <MapPin className="h-3 w-3 text-tangerine shrink-0" />
                <span className="truncate">{displayedPin.locationDescription}</span>
              </p>
            )}
            <div className="flex items-center justify-between pt-2 border-t border-sand-border">
              <span className="text-xs text-navy/75 flex items-center gap-1 font-medium">
                <Users className="h-3.5 w-3.5 text-tangerine" />
                {displayedPin.supporterCount ?? 0} supporters
              </span>
              <button
                type="button"
                onClick={() =>
                  onIssueClick ? onIssueClick(displayedPin) : navigate(`/issues/${displayedPin._id}`)
                }
                className="inline-flex items-center gap-1 rounded-full bg-navy hover:bg-navy-light text-sand px-3 py-1 text-xs font-semibold transition-colors"
              >
                Open <ArrowUpRight className="h-3 w-3" />
              </button>
            </div>
          </div>
        )}

        {/* Map Legend & Mode Badge */}
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 md:left-auto md:translate-x-0 md:right-6 z-20 flex items-center gap-3 rounded-full bg-navy/90 text-sand backdrop-blur-md px-3.5 py-1.5 text-[11px] shadow-lg border border-sand/15">
          <span className="flex items-center gap-1 font-medium text-sand/85">
            <Compass className="h-3 w-3 text-tangerine" /> Jaipur
          </span>
          <span className="h-3 w-px bg-sand/20" />
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-red-600" /> Critical</span>
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-[#F26419]" /> High</span>
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-navy-light border border-sand/40" /> Normal</span>
        </div>
      </div>
    )
  }

  return (
    <div className={`relative overflow-hidden ${containerSize} ${className}`}>
      <div ref={mapContainerRef} className="w-full h-full" />
      <div className="absolute bottom-4 right-14 z-20 bg-navy/90 text-sand backdrop-blur-md rounded-full px-3.5 py-1.5 text-[11px] shadow-lg border border-sand/15 flex items-center gap-3">
        <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-red-600" /> Critical</span>
        <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-[#F26419]" /> High</span>
        <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-[#EA8C2E]" /> Medium</span>
        <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-[#0F1E36] border border-sand/40" /> Resolved</span>
      </div>
    </div>
  )
}
