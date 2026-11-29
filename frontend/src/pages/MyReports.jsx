import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { FileText, Mic, ArrowRight, Calendar } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import StatusBadge from '@/components/StatusBadge'
import { useAuth } from '@/contexts/AuthContext'
import api from '@/lib/api'

export default function MyReports() {
  const { user } = useAuth()
  const [reports, setReports] = useState([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [pages, setPages] = useState(1)

  useEffect(() => {
    if (!user) {
      setLoading(false)
      return
    }

    async function fetchMyReports() {
      setLoading(true)
      try {
        const { data } = await api.get(`/reports/my?page=${page}&limit=10`)
        setReports(data.reports || [])
        setPages(data.pagination?.pages || 1)
      } catch (err) {
        console.error('Failed to fetch reports:', err)
      } finally {
        setLoading(false)
      }
    }
    fetchMyReports()
  }, [user, page])

  if (!user) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <FileText className="h-12 w-12 mx-auto mb-4 text-muted-foreground/50" />
        <h1 className="text-2xl font-bold mb-2">Sign In to View Your Reports</h1>
        <p className="text-muted-foreground mb-6">Track the status of civic issues you have reported.</p>
        <Button asChild>
          <Link to="/login">Sign In</Link>
        </Button>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">My Reports</h1>
          <p className="text-muted-foreground">Track your individual submissions and consolidated issue status.</p>
        </div>
        <Button asChild>
          <Link to="/report">
            <Mic className="h-4 w-4 mr-2" /> New Report
          </Link>
        </Button>
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-xl" />
          ))}
        </div>
      ) : reports.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center">
            <FileText className="h-12 w-12 mx-auto mb-3 text-muted-foreground/40" />
            <h3 className="text-lg font-semibold mb-1">You haven't reported any issues yet</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Use your voice to report potholes, water leaks, or street lighting problems in seconds.
            </p>
            <Button asChild>
              <Link to="/report">Report Your First Issue</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {reports.map((report) => (
            <Card key={report._id} className="hover:shadow-sm transition-shadow">
              <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="secondary" className="capitalize">
                      {report.category?.replace('-', ' ')}
                    </Badge>
                    {report.masterIssueId?.status && (
                      <StatusBadge status={report.masterIssueId.status} />
                    )}
                    <span className="text-xs text-muted-foreground flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      {new Date(report.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-sm font-medium">{report.description}</p>
                  {report.masterIssueId && (
                    <p className="text-xs text-muted-foreground">
                      Linked Master Issue: <span className="font-medium">{report.masterIssueId.title}</span>
                    </p>
                  )}
                </div>

                {report.masterIssueId && (
                  <Button variant="outline" size="sm" asChild className="shrink-0">
                    <Link to={`/issues/${report.masterIssueId._id}`}>
                      View Issue <ArrowRight className="ml-1 h-3.5 w-3.5" />
                    </Link>
                  </Button>
                )}
              </CardContent>
            </Card>
          ))}

          {pages > 1 && (
            <div className="flex justify-center gap-2 pt-4">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                Previous
              </Button>
              <span className="text-sm py-1.5 px-3">
                Page {page} of {pages}
              </span>
              <Button variant="outline" size="sm" disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>
                Next
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
