import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { ShieldCheck, CheckCircle2, XCircle, AlertTriangle, ExternalLink } from 'lucide-react'
import { toast } from 'sonner'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import PriorityBadge from '@/components/PriorityBadge'
import StatusBadge from '@/components/StatusBadge'
import StatsCard from '@/components/StatsCard'
import { useAuth } from '@/contexts/AuthContext'
import api from '@/lib/api'

const STATUS_OPTIONS = ['reported', 'acknowledged', 'in-progress', 'resolved', 'closed']

export default function AdminPanel() {
  const { user } = useAuth()
  const [issues, setIssues] = useState([])
  const [reviewQueue, setReviewQueue] = useState([])
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)

  const fetchAll = async () => {
    setLoading(true)
    try {
      const [issuesRes, reviewRes, statsRes] = await Promise.all([
        api.get('/admin/issues?limit=50'),
        api.get('/admin/review?limit=50'),
        api.get('/dashboard/stats'),
      ])
      setIssues(issuesRes.data.issues || [])
      setReviewQueue(reviewRes.data.issues || [])
      setStats(statsRes.data)
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to load admin data.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (user?.role === 'admin') {
      fetchAll()
    } else {
      setLoading(false)
    }
  }, [user])

  const handleStatusChange = async (id, status) => {
    try {
      const { data } = await api.put(`/admin/issues/${id}/status`, { status })
      setIssues((prev) => prev.map((item) => (item._id === id ? data.issue : item)))
      toast.success(`Status updated to ${status}`)
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to update status')
    }
  }

  const handleVerify = async (id, verificationStatus) => {
    try {
      const { data } = await api.put(`/admin/issues/${id}/verify`, { verificationStatus })
      setIssues((prev) => prev.map((item) => (item._id === id ? data.issue : item)))
      setReviewQueue((prev) => prev.map((item) => (item._id === id ? data.issue : item)))
      toast.success(`Issue marked as ${verificationStatus}`)
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to update verification')
    }
  }

  if (!user || user.role !== 'admin') {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <ShieldCheck className="h-12 w-12 mx-auto mb-3 text-red-500" />
        <h1 className="text-2xl font-bold mb-2">Access Denied</h1>
        <p className="text-muted-foreground mb-6">
          Administrator privileges are required to view this page.
        </p>
        <Button asChild variant="outline">
          <Link to="/">Return Home</Link>
        </Button>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
      <div>
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <ShieldCheck className="h-7 w-7 text-blue-600" />
          Administration Panel
        </h1>
        <p className="text-muted-foreground">
          Manage consolidated civic issues, verify citizen reports, and review potential duplicates.
        </p>
      </div>

      <Tabs defaultValue="all" className="space-y-6">
        <TabsList>
          <TabsTrigger value="all">All Issues ({issues.length})</TabsTrigger>
          <TabsTrigger value="review">Review Queue ({reviewQueue.length})</TabsTrigger>
          <TabsTrigger value="stats">Statistics</TabsTrigger>
        </TabsList>

        <TabsContent value="all" className="space-y-3">
          {loading ? (
            Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-xl" />)
          ) : (
            issues.map((issue) => (
              <Card key={issue._id}>
                <CardContent className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link to={`/issues/${issue._id}`} className="font-semibold hover:text-blue-600 flex items-center gap-1">
                        {issue.title}
                        <ExternalLink className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <Badge variant="secondary" className="capitalize">
                        {issue.category?.replace('-', ' ')}
                      </Badge>
                      <StatusBadge status={issue.status} />
                      <PriorityBadge score={issue.priorityScore} />
                      <Badge variant="outline">
                        {issue.verificationStatus}
                      </Badge>
                      <span className="text-muted-foreground">
                        {issue.supporterCount ?? issue.uniqueSupporters?.length ?? 0} supporters · {issue.reportCount ?? issue.reports?.length ?? 0} reports
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Select value={issue.status} onValueChange={(val) => handleStatusChange(issue._id, val)}>
                      <SelectTrigger className="w-[145px] h-9">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {STATUS_OPTIONS.map((s) => (
                          <SelectItem key={s} value={s} className="capitalize">
                            {s.replace('-', ' ')}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>

                    <Button
                      size="sm"
                      variant={issue.verificationStatus === 'verified' ? 'default' : 'outline'}
                      onClick={() => handleVerify(issue._id, 'verified')}
                    >
                      <CheckCircle2 className="h-4 w-4 mr-1" /> Verify
                    </Button>
                    <Button
                      size="sm"
                      variant={issue.verificationStatus === 'rejected' ? 'destructive' : 'outline'}
                      onClick={() => handleVerify(issue._id, 'rejected')}
                    >
                      <XCircle className="h-4 w-4 mr-1" /> Reject
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        <TabsContent value="review" className="space-y-3">
          {reviewQueue.length === 0 ? (
            <Card>
              <CardContent className="p-10 text-center text-muted-foreground">
                No items pending review right now.
              </CardContent>
            </Card>
          ) : (
            reviewQueue.map((issue) => (
              <Card key={issue._id}>
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-base">{issue.title}</CardTitle>
                    {issue.needsReview && (
                      <Badge variant="outline" className="bg-amber-50 text-amber-800 border-amber-200">
                        Potential Duplicate Match
                      </Badge>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <p className="text-sm text-muted-foreground line-clamp-2">{issue.description}</p>
                  <div className="flex items-center gap-2 shrink-0">
                    <Button size="sm" variant="outline" asChild>
                      <Link to={`/issues/${issue._id}`}>Inspect</Link>
                    </Button>
                    <Button size="sm" onClick={() => handleVerify(issue._id, 'verified')}>
                      Verify
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        <TabsContent value="stats">
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <StatsCard icon={AlertTriangle} label="Total Master Issues" value={stats?.totalMasterIssues ?? 0} />
            <StatsCard icon={CheckCircle2} label="Resolved Issues" value={stats?.resolvedIssues ?? 0} color="text-green-600" />
            <StatsCard icon={ShieldCheck} label="Total Reports" value={stats?.totalReports ?? 0} color="text-blue-600" />
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
