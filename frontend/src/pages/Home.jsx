import { useState, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Mic,
  Search,
  Maximize2,
  Minimize2,
  PanelLeftClose,
  PanelLeftOpen,
  MapPin,
  Users,
  TrendingUp,
  Clock,
  Globe,
  ArrowUpRight,
  Sparkles,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import MapView from '@/components/MapView'
import LocalityTrendChart from '@/components/LocalityTrendChart'
import { useAuth } from '@/contexts/AuthContext'
import { getCategoryLabel, getStatusLabel, getLanguageMeta, getUIText } from '@/lib/i18n'
import api from '@/lib/api'

function formatTimeAgo(dateStr) {
  if (!dateStr) return ''
  const diffMins = Math.floor((Date.now() - new Date(dateStr).getTime()) / 60000)
  if (diffMins < 1) return 'Just now'
  if (diffMins < 60) return `${diffMins}m ago`
  const diffHours = Math.floor(diffMins / 60)
  if (diffHours < 24) return `${diffHours}h ago`
  return `${Math.floor(diffHours / 24)}d ago`
}

export default function Home() {
  const navigate = useNavigate()
  const { user } = useAuth()

  const preferredLang = user?.preferredLanguage || 'en'
  const langMeta = getLanguageMeta(preferredLang)
  const ui = getUIText(preferredLang)

  const [stats, setStats] = useState(null)
  const [issues, setIssues] = useState([])
  const [recentActivity, setRecentActivity] = useState([])
  const [loading, setLoading] = useState(true)

  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [activeTab, setActiveTab] = useState('issues')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedIssue, setSelectedIssue] = useState(null)
  const [isFullscreen, setIsFullscreen] = useState(false)

  // Fetch issues in the user's preferred language
  useEffect(() => {
    async function fetchData() {
      setLoading(true)
      try {
        const [statsRes, mapRes, recentRes] = await Promise.all([
          api.get('/dashboard/stats'),
          api.get('/issues/map', { params: { lang: preferredLang } }),
          api.get('/dashboard/recent'),
        ])
        setStats(statsRes.data)
        const sorted = (mapRes.data.issues || []).sort(
          (a, b) => (b.priorityScore || 0) - (a.priorityScore || 0)
        )
        setIssues(sorted)
        setRecentActivity((recentRes.data.activity || []).slice(0, 8))
      } catch (err) {
        console.error('Failed to load home map data:', err)
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [preferredLang])

  // Sync state if user exits native fullscreen via Esc key
  useEffect(() => {
    const onFsChange = () => {
      if (!document.fullscreenElement) {
        // Keep focus toggle responsive while respecting native Esc
      }
    }
    document.addEventListener('fullscreenchange', onFsChange)
    return () => document.removeEventListener('fullscreenchange', onFsChange)
  }, [])

  const toggleFullscreen = async () => {
    const next = !isFullscreen
    setIsFullscreen(next)
    setSidebarOpen(!next)
    try {
      if (next && !document.fullscreenElement && document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen()
      } else if (!next && document.fullscreenElement && document.exitFullscreen) {
        await document.exitFullscreen()
      }
    } catch {
      // Browser sandbox may deny native fullscreen; UI focus-fullscreen still works seamlessly
    }
  }

  const filteredIssues = useMemo(() => {
    if (!searchQuery.trim()) return issues
    const q = searchQuery.toLowerCase()
    return issues.filter(
      (issue) =>
        issue.title?.toLowerCase().includes(q) ||
        issue.locationDescription?.toLowerCase().includes(q) ||
        issue.category?.toLowerCase().includes(q)
    )
  }, [issues, searchQuery])

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-sand">
      {/* Full-bleed Map Layer */}
      <MapView
        issues={filteredIssues}
        selectedIssue={selectedIssue}
        fullHeight
      />

      {/* Google Maps-Style Left Sidebar */}
      {!isFullscreen && (
        <aside
          className={`fixed top-20 bottom-4 left-4 z-30 transition-all duration-300 flex items-stretch ${
            sidebarOpen ? 'w-[350px] sm:w-[390px] max-w-[calc(100vw-2rem)]' : 'w-0'
          }`}
        >
          {sidebarOpen && (
            <div className="w-full h-full rounded-2xl bg-sand/95 backdrop-blur-md border border-sand-border shadow-2xl flex flex-col overflow-hidden">
              {/* Minimal Sidebar Header + WhisperFlow Brand */}
              <div className="p-4 pb-3 border-b border-sand-border bg-white/70 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-navy text-sand px-2.5 py-1 text-[11px] font-medium">
                    <Sparkles className="h-3 w-3 text-tangerine" />
                    <span>WhisperFlow Voice AI</span>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-sand-dark border border-sand-border px-2.5 py-1 text-[11px] font-medium text-navy">
                    <Globe className="h-3 w-3 text-tangerine" />
                    {langMeta.native}
                  </span>
                </div>

                {/* Search + Quick Report */}
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <Search className="h-3.5 w-3.5 text-navy/45 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={ui.searchPlaceholder}
                      className="w-full h-9 pl-8 pr-3 rounded-full bg-white border border-sand-border text-xs text-navy placeholder:text-navy/45 focus:outline-none focus:ring-2 focus:ring-tangerine/40"
                    />
                  </div>
                  <Button
                    size="sm"
                    onClick={() => navigate('/report')}
                    className="h-9 rounded-full bg-tangerine hover:bg-tangerine-hover text-white px-3.5 text-xs font-semibold shrink-0 shadow-sm"
                  >
                    <Mic className="h-3.5 w-3.5 mr-1" />
                    Report
                  </Button>
                </div>

                {/* Minimal Stats Strip */}
                <div className="grid grid-cols-3 gap-2 pt-0.5">
                  <div className="rounded-xl bg-sand px-2.5 py-1.5 border border-sand-border/80 text-center">
                    <div className="text-xs font-bold text-navy">{stats?.totalMasterIssues ?? issues.length}</div>
                    <div className="text-[10px] text-navy/60">{ui.totalLabel}</div>
                  </div>
                  <div className="rounded-xl bg-tangerine-soft px-2.5 py-1.5 border border-tangerine/20 text-center">
                    <div className="text-xs font-bold text-tangerine">{stats?.pendingIssues ?? 0}</div>
                    <div className="text-[10px] text-navy/70">{ui.activeLabel}</div>
                  </div>
                  <div className="rounded-xl bg-navy px-2.5 py-1.5 text-center">
                    <div className="text-xs font-bold text-sand">{stats?.resolvedIssues ?? 0}</div>
                    <div className="text-[10px] text-sand/75">{ui.resolvedLabel}</div>
                  </div>
                </div>

                {/* Minimal 3-Tab Switcher */}
                <div className="grid grid-cols-3 rounded-full bg-sand-dark p-1 border border-sand-border">
                  <button
                    type="button"
                    onClick={() => setActiveTab('issues')}
                    className={`py-1.5 rounded-full text-xs font-semibold transition-all ${
                      activeTab === 'issues' ? 'bg-navy text-sand shadow-sm' : 'text-navy/70 hover:text-navy'
                    }`}
                  >
                    {ui.issuesTab}
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('trends')}
                    className={`py-1.5 rounded-full text-xs font-semibold transition-all flex items-center justify-center gap-1 ${
                      activeTab === 'trends' ? 'bg-navy text-sand shadow-sm' : 'text-navy/70 hover:text-navy'
                    }`}
                  >
                    <TrendingUp className="h-3 w-3 text-tangerine" />
                    {ui.trendsTab}
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('activity')}
                    className={`py-1.5 rounded-full text-xs font-semibold transition-all ${
                      activeTab === 'activity' ? 'bg-navy text-sand shadow-sm' : 'text-navy/70 hover:text-navy'
                    }`}
                  >
                    {ui.activityTab}
                  </button>
                </div>
              </div>

              {/* Scrollable Sidebar Body */}
              <div className="flex-1 overflow-y-auto minimal-scroll p-3 space-y-2.5">
                {activeTab === 'issues' && (
                  <>
                    {loading ? (
                      Array.from({ length: 4 }).map((_, i) => (
                        <div key={i} className="rounded-xl bg-white p-3 border border-sand-border space-y-2">
                          <Skeleton className="h-4 w-3/4" />
                          <Skeleton className="h-3 w-1/2" />
                        </div>
                      ))
                    ) : filteredIssues.length === 0 ? (
                      <div className="text-center py-10 text-xs text-navy/60">
                        {ui.noIssues}
                      </div>
                    ) : (
                      filteredIssues.map((issue) => {
                        const isSelected = selectedIssue?._id === issue._id
                        return (
                          <div
                            key={issue._id}
                            onClick={() => setSelectedIssue(issue)}
                            className={`cursor-pointer rounded-xl p-3 border transition-all ${
                              isSelected
                                ? 'bg-tangerine-soft border-tangerine shadow-sm'
                                : 'bg-white hover:bg-white/90 border-sand-border hover:border-navy/30'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 mb-1">
                              <span className="text-[10px] font-semibold uppercase tracking-wide text-tangerine">
                                {getCategoryLabel(issue.category, preferredLang)}
                              </span>
                              <span className="rounded-full bg-sand-dark px-2 py-0.5 text-[10px] font-semibold text-navy">
                                {getStatusLabel(issue.status, preferredLang)}
                              </span>
                            </div>

                            <h3 className="text-sm font-semibold text-navy line-clamp-2 mb-1">
                              {issue.title}
                            </h3>

                            {issue.locationDescription && (
                              <p className="text-[11px] text-navy/65 flex items-center gap-1 mb-2">
                                <MapPin className="h-3 w-3 text-tangerine shrink-0" />
                                <span className="truncate">{issue.locationDescription}</span>
                              </p>
                            )}

                            <div className="flex items-center justify-between pt-2 border-t border-sand-border/70 text-[11px]">
                              <div className="flex items-center gap-3 text-navy/75">
                                <span className="font-bold text-navy">
                                  P{Math.round(issue.priorityScore || 0)}
                                </span>
                                <span className="flex items-center gap-1">
                                  <Users className="h-3 w-3 text-tangerine" />
                                  {issue.supporterCount ?? 0} {ui.supporters}
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  navigate(`/issues/${issue._id}`)
                                }}
                                className="inline-flex items-center gap-0.5 font-semibold text-tangerine hover:underline"
                              >
                                {ui.viewDetails} <ArrowUpRight className="h-3 w-3" />
                              </button>
                            </div>
                          </div>
                        )
                      })
                    )}
                  </>
                )}

                {activeTab === 'trends' && (
                  <div className="space-y-3">
                    <div className="rounded-xl bg-navy text-sand p-3 text-xs">
                      <p className="font-semibold mb-0.5">5+ Year Locality Analytics</p>
                      <p className="text-[11px] text-sand/75">
                        Compare reported vs resolved civic problems across Jaipur neighborhoods at 1–3 month intervals.
                      </p>
                    </div>
                    <LocalityTrendChart compact />
                  </div>
                )}

                {activeTab === 'activity' && (
                  <div className="space-y-2">
                    <div className="rounded-xl bg-tangerine-soft border border-tangerine/20 p-3 text-xs text-navy">
                      <p className="font-semibold flex items-center gap-1.5">
                        <Mic className="h-3.5 w-3.5 text-tangerine" />
                        WhisperFlow Multilingual Intake
                      </p>
                      <p className="text-[11px] text-navy/75 mt-1">
                        Speak in 8 Indian languages. Reports are transcribed by WhisperFlow and automatically clustered on the map.
                      </p>
                    </div>
                    {recentActivity.map((act, idx) => (
                      <div
                        key={act.id || idx}
                        className="rounded-xl bg-white border border-sand-border p-3 space-y-1"
                      >
                        <p className="text-xs font-medium text-navy line-clamp-2">
                          {act.description}
                        </p>
                        <div className="flex items-center justify-between text-[11px] text-navy/60">
                          <span>{act.userName}</span>
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {formatTimeAgo(act.createdAt)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Google Maps-Style Edge Collapse / Expand Tab */}
          <button
            type="button"
            onClick={() => setSidebarOpen((p) => !p)}
            title={sidebarOpen ? 'Collapse sidebar' : 'Open sidebar'}
            className={`pointer-events-auto self-center h-12 w-7 rounded-r-xl bg-navy/95 hover:bg-navy text-sand border border-l-0 border-sand/15 shadow-lg flex items-center justify-center transition-all ${
              sidebarOpen ? '-ml-px' : 'ml-0 rounded-xl border-l'
            }`}
          >
            {sidebarOpen ? <PanelLeftClose className="h-4 w-4" /> : <PanelLeftOpen className="h-4 w-4" />}
          </button>
        </aside>
      )}

      {/* Top-Right / Floating Fullscreen & Quick WhisperFlow Action Controls */}
      <div className="fixed top-20 right-4 z-30 flex flex-col items-end gap-2">
        <button
          type="button"
          onClick={toggleFullscreen}
          className="inline-flex items-center gap-1.5 rounded-full bg-navy/95 hover:bg-navy text-sand border border-sand/15 backdrop-blur-md px-3.5 py-2 text-xs font-semibold shadow-xl transition-all"
        >
          {isFullscreen ? (
            <>
              <Minimize2 className="h-3.5 w-3.5 text-tangerine" />
              Exit Full Screen
            </>
          ) : (
            <>
              <Maximize2 className="h-3.5 w-3.5 text-tangerine" />
              Full Screen
            </>
          )}
        </button>

        {(!sidebarOpen || isFullscreen) && (
          <button
            type="button"
            onClick={() => navigate('/report')}
            className="inline-flex items-center gap-1.5 rounded-full bg-tangerine hover:bg-tangerine-hover text-white px-4 py-2 text-xs font-semibold shadow-xl transition-all"
          >
            <Mic className="h-3.5 w-3.5" />
            WhisperFlow Report
          </button>
        )}
      </div>
    </div>
  )
}
