import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle, CheckCircle, FileText, Users, TrendingUp, BarChart3, Clock,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import StatsCard from '@/components/StatsCard'
import PriorityBadge from '@/components/PriorityBadge'
import StatusBadge from '@/components/StatusBadge'
import LocalityTrendChart from '@/components/LocalityTrendChart'
import { useAuth } from '@/contexts/AuthContext'
import api from '@/lib/api'

export default function Dashboard() {
  const { user } = useAuth()
  const preferredLang = user?.preferredLanguage || 'en'
  const [stats, setStats] = useState(null)
  const [topIssues, setTopIssues] = useState([])
  const [categories, setCategories] = useState([])
  const [activity, setActivity] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function loadDashboard() {
      try {
        const [statsRes, topRes, catRes, actRes] = await Promise.all([
          api.get('/dashboard/stats'),
          api.get('/dashboard/top-issues', { params: { lang: preferredLang } }),
          api.get('/dashboard/categories'),
          api.get('/dashboard/recent'),
        ])
        setStats(statsRes.data)
        setTopIssues(topRes.data.topIssues || [])
        setCategories(catRes.data.categories || [])
        setActivity(actRes.data.activity || [])
      } catch (err) {
        console.error('Failed to load dashboard:', err)
      } finally {
        setLoading(false)
      }
    }
    loadDashboard()
  }, [preferredLang])

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">
      <div>
        <h1 className="text-3xl font-bold">Civic Analytics Dashboard</h1>
        <p className="text-muted-foreground">
          Real-time overview of consolidated civic issues, community demand, and resolution progress.
        </p>
      </div>

      {/* Stats Row */}
      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-xl" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatsCard icon={FileText} label="Total Reports" value={stats?.totalReports ?? 0} color="text-blue-600" />
          <StatsCard icon={AlertTriangle} label="Consolidated Issues" value={stats?.totalMasterIssues ?? 0} color="text-orange-600" />
          <StatsCard icon={TrendingUp} label="Awaiting Resolution" value={stats?.pendingIssues ?? 0} color="text-amber-600" />
          <StatsCard icon={CheckCircle} label="Resolved Issues" value={stats?.resolvedIssues ?? 0} color="text-green-600" />
        </div>
      )}

      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList className="bg-sand-dark border border-sand-border">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="trends">Locality 5Y Trends</TabsTrigger>
          <TabsTrigger value="top-issues">Top Priority Issues</TabsTrigger>
          <TabsTrigger value="categories">Categories</TabsTrigger>
          <TabsTrigger value="activity">Recent Activity</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <Card className="border-sand-border">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg text-navy">
                <TrendingUp className="h-5 w-5 text-tangerine" />
                5+ Year Locality Problem & Resolution Trends (1–3 Month Intervals)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <LocalityTrendChart />
            </CardContent>
          </Card>

          <div className="grid gap-6 md:grid-cols-2">
          {/* Top Issues Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <TrendingUp className="h-5 w-5 text-red-500" /> Highest Priority Issues
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {topIssues.slice(0, 5).map((issue) => (
                <Link
                  key={issue.id}
                  to={`/issues/${issue.id}`}
                  className="block p-3 rounded-lg border hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <span className="font-medium text-sm line-clamp-1">{issue.title}</span>
                    <PriorityBadge score={issue.priorityScore} />
                  </div>
                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Users className="h-3.5 w-3.5" /> {issue.supporterCount} supporters
                    </span>
                    <StatusBadge status={issue.status} />
                  </div>
                </Link>
              ))}
              {!loading && topIssues.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-4">No issues reported yet.</p>
              )}
            </CardContent>
          </Card>

          {/* Category Breakdown Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <BarChart3 className="h-5 w-5 text-blue-600" /> Category Breakdown
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {categories.map((cat) => (
                <div key={cat.category} className="space-y-1">
                  <div className="flex items-center justify-between text-sm">
                    <span className="capitalize font-medium">{cat.category.replace('-', ' ')}</span>
                    <span className="text-muted-foreground">
                      {cat.count} ({cat.percentage}%)
                    </span>
                  </div>
                  <div className="w-full bg-muted rounded-full h-2">
                    <div
                      className="bg-blue-600 h-2 rounded-full transition-all"
                      style={{ width: `${Math.max(4, cat.percentage)}%` }}
                    />
                  </div>
                </div>
              ))}
              {!loading && categories.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-4">No category data yet.</p>
              )}
            </CardContent>
          </Card>
          </div>
        </TabsContent>

        <TabsContent value="trends">
          <Card className="border-sand-border">
            <CardHeader>
              <CardTitle className="text-navy">
                Per-Locality Reported vs Resolved Problems (2021–2026)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <LocalityTrendChart />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="top-issues">
          <Card>
            <CardHeader>
              <CardTitle>Top 10 Priority Issues</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {topIssues.map((issue, idx) => (
                <Link
                  key={issue.id}
                  to={`/issues/${issue.id}`}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-lg border hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-sm font-bold text-muted-foreground w-6">#{idx + 1}</span>
                    <div className="min-w-0">
                      <p className="font-medium text-sm truncate">{issue.title}</p>
                      <p className="text-xs text-muted-foreground capitalize">
                        {issue.category?.replace('-', ' ')} · {issue.supporterCount} supporters
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <StatusBadge status={issue.status} />
                    <PriorityBadge score={issue.priorityScore} />
                  </div>
                </Link>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="categories">
          <Card>
            <CardHeader>
              <CardTitle>Issues by Category</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {categories.map((cat) => (
                <div key={cat.category} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="capitalize font-medium">{cat.category.replace('-', ' ')}</span>
                    <Badge variant="secondary">
                      {cat.count} issues · {cat.percentage}%
                    </Badge>
                  </div>
                  <div className="w-full bg-muted rounded-full h-2.5">
                    <div
                      className="bg-blue-600 h-2.5 rounded-full"
                      style={{ width: `${Math.max(3, cat.percentage)}%` }}
                    />
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="activity">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5 text-blue-600" /> Recent Citizen Reports
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {activity.map((item) => (
                <div key={item.id} className="p-3 rounded-lg border flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{item.description}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      By {item.userName} · {new Date(item.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <Badge variant="outline" className="shrink-0 capitalize">
                    {item.category?.replace('-', ' ')}
                  </Badge>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
