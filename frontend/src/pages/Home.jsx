import { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Mic, MapPin, Users, TrendingUp, AlertTriangle, CheckCircle, ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/badge'
import StatsCard from '@/components/StatsCard'
import IssueCard from '@/components/IssueCard'
import { useAuth } from '@/contexts/AuthContext'
import api from '@/lib/api'

function formatTimeAgo(dateStr) {
  const now = new Date()
  const date = new Date(dateStr)
  const diffMs = now - date
  const diffMins = Math.floor(diffMs / 60000)
  if (diffMins < 1) return 'Just now'
  if (diffMins < 60) return `${diffMins}m ago`
  const diffHours = Math.floor(diffMins / 60)
  if (diffHours < 24) return `${diffHours}h ago`
  const diffDays = Math.floor(diffHours / 24)
  if (diffDays < 30) return `${diffDays}d ago`
  return date.toLocaleDateString()
}

export default function Home() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [stats, setStats] = useState(null)
  const [topIssues, setTopIssues] = useState([])
  const [recentActivity, setRecentActivity] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchData() {
      try {
        const [statsRes, issuesRes, recentRes] = await Promise.all([
          api.get('/dashboard/stats'),
          api.get('/issues?limit=6'),
          api.get('/dashboard/recent'),
        ])
        setStats(statsRes.data)
        setTopIssues((issuesRes.data.issues || []).slice(0, 6))
        setRecentActivity((recentRes.data.activity || []).slice(0, 5))
      } catch (err) {
        console.error('Failed to load dashboard data:', err)
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [])

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="bg-gradient-to-br from-blue-600 to-blue-800 text-white">
        <div className="max-w-5xl mx-auto px-4 py-16 md:py-24 text-center">
          <div className="inline-flex items-center gap-2 bg-white/15 rounded-full px-4 py-1.5 mb-6 text-sm font-medium">
            <Mic className="h-4 w-4" />
            Voice-First Platform
          </div>
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight mb-4">
            Report Civic Issues with Your Voice
          </h1>
          <p className="text-lg md:text-xl text-blue-100 max-w-2xl mx-auto mb-8">
            Transform citizen complaints into collective civic action. Speak, snap a photo, and let AI do the rest.
          </p>
          <Button
            size="lg"
            onClick={() => navigate('/report')}
            className="bg-white text-blue-700 hover:bg-blue-50 h-14 px-8 text-lg font-semibold shadow-lg"
          >
            <Mic className="mr-2 h-5 w-5" />
            Report an Issue
          </Button>
        </div>
      </section>

      {/* Stats Row */}
      <section className="max-w-5xl mx-auto px-4 -mt-8">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {loading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <Card key={i}>
                <CardContent className="p-4">
                  <Skeleton className="h-4 w-20 mb-2" />
                  <Skeleton className="h-8 w-16" />
                </CardContent>
              </Card>
            ))
          ) : (
            <>
              <StatsCard
                icon={AlertTriangle}
                label="Total Issues"
                value={stats?.totalMasterIssues ?? 0}
                color="text-blue-600"
              />
              <StatsCard
                icon={CheckCircle}
                label="Resolved"
                value={stats?.resolvedIssues ?? 0}
                color="text-green-600"
              />
              <StatsCard
                icon={TrendingUp}
                label="Active"
                value={stats?.pendingIssues ?? 0}
                color="text-orange-600"
              />
              <StatsCard
                icon={Users}
                label="Citizens"
                value={stats?.totalCitizens ?? 0}
                color="text-purple-600"
              />
            </>
          )}
        </div>
      </section>

      {/* Top Priority Issues */}
      <section className="max-w-5xl mx-auto px-4 py-12">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold">Highest Priority Issues</h2>
          <Button variant="ghost" onClick={() => navigate('/dashboard')} className="text-blue-600">
            View All <ArrowRight className="ml-1 h-4 w-4" />
          </Button>
        </div>
        {loading ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Card key={i}>
                <CardContent className="p-4 space-y-3">
                  <Skeleton className="h-5 w-3/4" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-1/2" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : topIssues.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center text-muted-foreground">
              <AlertTriangle className="h-10 w-10 mx-auto mb-3 text-muted-foreground/50" />
              <p>No issues reported yet. Be the first to report!</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {topIssues.map((issue) => (
              <IssueCard key={issue._id} issue={issue} />
            ))}
          </div>
        )}
      </section>

      {/* Recent Activity */}
      <section className="max-w-5xl mx-auto px-4 pb-12">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold">Recent Activity</h2>
        </div>
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Card key={i}>
                <CardContent className="p-4 flex items-center gap-4">
                  <Skeleton className="h-10 w-10 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-3 w-1/3" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : recentActivity.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center text-muted-foreground">
              <p>No recent activity yet.</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {recentActivity.map((activity, i) => (
              <Card key={i} className="hover:shadow-sm transition-shadow">
                <CardContent className="p-4 flex items-center gap-4">
                  <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center shrink-0">
                    <Mic className="h-5 w-5 text-blue-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">
                      {activity.description || activity.title || 'New report submitted'}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {activity.userName || activity.user?.name || 'A citizen'} • {formatTimeAgo(activity.createdAt)}
                    </p>
                  </div>
                  {activity.category && (
                    <Badge variant="secondary" className="shrink-0">{activity.category}</Badge>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Sign-up prompt if not logged in */}
      {!user && (
        <section className="bg-blue-50 border-t">
          <div className="max-w-5xl mx-auto px-4 py-12 text-center">
            <h3 className="text-xl font-semibold mb-2">Join Your Community</h3>
            <p className="text-muted-foreground mb-6">
              Create an account to report issues, support causes, and track progress in your area.
            </p>
            <div className="flex items-center justify-center gap-3">
              <Button onClick={() => navigate('/register')}>
                Sign Up Free
              </Button>
              <Button variant="outline" onClick={() => navigate('/login')}>
                Log In
              </Button>
            </div>
          </div>
        </section>
      )}
    </div>
  )
}
