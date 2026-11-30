import { useState, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { Map, Filter } from 'lucide-react'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import MapView from '@/components/MapView'
import { useAuth } from '@/contexts/AuthContext'
import api from '@/lib/api'

const CATEGORIES = [
  { value: 'all', label: 'All Categories' },
  { value: 'road-infrastructure', label: 'Road Infrastructure' },
  { value: 'water-supply', label: 'Water Supply' },
  { value: 'drainage', label: 'Drainage' },
  { value: 'electricity', label: 'Electricity' },
  { value: 'garbage', label: 'Garbage' },
  { value: 'public-safety', label: 'Public Safety' },
  { value: 'street-lighting', label: 'Street Lighting' },
  { value: 'traffic', label: 'Traffic' },
  { value: 'public-property', label: 'Public Property' },
  { value: 'other', label: 'Other' },
]

export default function MapPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const preferredLang = user?.preferredLanguage || 'en'
  const [issues, setIssues] = useState([])
  const [loading, setLoading] = useState(true)
  const [category, setCategory] = useState('all')
  const [severity, setSeverity] = useState('all')
  const [status, setStatus] = useState('all')

  useEffect(() => {
    async function fetchMapIssues() {
      try {
        const { data } = await api.get('/issues/map', {
          params: { lang: preferredLang },
        })
        setIssues(data.issues || [])
      } catch (err) {
        console.error('Failed to fetch map issues:', err)
      } finally {
        setLoading(false)
      }
    }
    fetchMapIssues()
  }, [preferredLang])

  const filteredIssues = useMemo(() => {
    return issues.filter((issue) => {
      if (category !== 'all' && issue.category !== category) return false
      if (severity !== 'all' && issue.severity !== severity) return false
      if (status !== 'all' && issue.status !== status) return false
      return true
    })
  }, [issues, category, severity, status])

  const resetFilters = () => {
    setCategory('all')
    setSeverity('all')
    setStatus('all')
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold flex items-center gap-2">
            <Map className="h-7 w-7 text-blue-600" />
            Interactive Civic Issue Map
          </h1>
          <p className="text-sm text-muted-foreground">
            Showing {filteredIssues.length} of {issues.length} active consolidated issues
          </p>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2">
          <Filter className="h-4 w-4 text-muted-foreground hidden sm:block" />
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger className="w-[170px] h-9">
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              {CATEGORIES.map((c) => (
                <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={severity} onValueChange={setSeverity}>
            <SelectTrigger className="w-[140px] h-9">
              <SelectValue placeholder="Severity" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Severities</SelectItem>
              <SelectItem value="critical">Critical</SelectItem>
              <SelectItem value="high">High</SelectItem>
              <SelectItem value="medium">Medium</SelectItem>
              <SelectItem value="low">Low</SelectItem>
            </SelectContent>
          </Select>

          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="w-[140px] h-9">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="reported">Reported</SelectItem>
              <SelectItem value="acknowledged">Acknowledged</SelectItem>
              <SelectItem value="in-progress">In Progress</SelectItem>
              <SelectItem value="resolved">Resolved</SelectItem>
            </SelectContent>
          </Select>

          {(category !== 'all' || severity !== 'all' || status !== 'all') && (
            <Button variant="ghost" size="sm" onClick={resetFilters}>
              Reset
            </Button>
          )}
        </div>
      </div>

      {loading ? (
        <Skeleton className="w-full h-[500px] rounded-xl" />
      ) : (
        <MapView
          issues={filteredIssues}
          onIssueClick={(issue) => navigate(`/issues/${issue._id}`)}
        />
      )}
    </div>
  )
}
