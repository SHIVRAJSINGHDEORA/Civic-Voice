import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import {
  MapPin, Users, Calendar, Share2, ThumbsUp, ChevronLeft, Image as ImageIcon,
  Clock, User,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import PriorityBadge from '@/components/PriorityBadge'
import StatusBadge from '@/components/StatusBadge'
import { useAuth } from '@/contexts/AuthContext'
import { getCategoryLabel, getUIText } from '@/lib/i18n'
import api from '@/lib/api'

function formatDate(dateStr) {
  if (!dateStr) return ''
  const d = new Date(dateStr)
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
}

function formatTimeAgo(dateStr) {
  const now = new Date()
  const date = new Date(dateStr)
  const diffMs = now - date
  const diffMins = Math.floor(diffMs / 60000)
  if (diffMins < 1) return 'Just now'
  if (diffMins < 60) return `${diffMins} min ago`
  const diffHours = Math.floor(diffMins / 60)
  if (diffHours < 24) return `${diffHours}h ago`
  const diffDays = Math.floor(diffHours / 24)
  if (diffDays < 30) return `${diffDays} days ago`
  return formatDate(dateStr)
}

export default function IssueDetail() {
  const { id } = useParams()
  const { user } = useAuth()
  const [issue, setIssue] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [supporting, setSupporting] = useState(false)
  const [lightboxImage, setLightboxImage] = useState(null)

  const preferredLang = user?.preferredLanguage || 'en'
  const ui = getUIText(preferredLang)

  useEffect(() => {
    async function fetchIssue() {
      try {
        const res = await api.get(`/issues/${id}`, {
          params: { lang: preferredLang },
        })
        setIssue(res.data.issue || res.data)
      } catch (err) {
        setError(err.response?.data?.error || err.response?.data?.message || 'Failed to load issue.')
      } finally {
        setLoading(false)
      }
    }
    fetchIssue()
  }, [id, preferredLang])

  async function handleSupport() {
    if (!user) {
      toast.error('Please sign in to support this issue.')
      return
    }
    setSupporting(true)
    try {
      const res = await api.post(`/issues/${id}/support`)
      const updated = res.data.issue || res.data
      setIssue((prev) => ({
        ...prev,
        supporterCount: updated.supporterCount ?? prev.supporterCount,
        priorityScore: updated.priorityScore ?? prev.priorityScore,
      }))
      toast.success('You are now supporting this issue!')
    } catch (err) {
      toast.error(err.response?.data?.error || err.response?.data?.message || 'Could not support this issue.')
    } finally {
      setSupporting(false)
    }
  }

  function handleShare() {
    navigator.clipboard.writeText(window.location.href)
    toast.success('Link copied to clipboard!')
  }

  // Collect all images from the issue and its reports
  function getAllImages() {
    const images = []
    if (issue?.images?.length) images.push(...issue.images)
    if (issue?.reports) {
      issue.reports.forEach((r) => {
        if (r.images?.length) images.push(...r.images)
      })
    }
    return images
  }

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
        <Skeleton className="h-8 w-3/4" />
        <div className="flex gap-2">
          <Skeleton className="h-6 w-20" />
          <Skeleton className="h-6 w-20" />
          <Skeleton className="h-6 w-20" />
        </div>
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-60 w-full" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <p className="text-red-500 mb-4">{error}</p>
        <Button variant="outline" asChild>
          <Link to="/">Go Home</Link>
        </Button>
      </div>
    )
  }

  if (!issue) return null

  const images = getAllImages()

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      {/* Back link */}
      <Button variant="ghost" size="sm" asChild className="mb-4 -ml-2">
        <Link to="/dashboard">
          <ChevronLeft className="h-4 w-4 mr-1" /> Back
        </Link>
      </Button>

      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl md:text-3xl font-bold mb-3">{issue.title}</h1>
        <div className="flex flex-wrap items-center gap-2">
          {issue.category && (
            <Badge className="bg-navy text-sand">{getCategoryLabel(issue.category, preferredLang)}</Badge>
          )}
          <StatusBadge status={issue.status} />
          <PriorityBadge score={issue.priorityScore} />
        </div>
      </div>

      {/* Meta row */}
      <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground mb-6">
        {(issue.location?.description || issue.locationDescription) && (
          <span className="flex items-center gap-1">
            <MapPin className="h-4 w-4" />
            {issue.location?.description || issue.locationDescription}
          </span>
        )}
        <span className="flex items-center gap-1">
          <Users className="h-4 w-4" />
          {issue.supporterCount ?? issue.supporters?.length ?? 0} supporters
        </span>
        <span className="flex items-center gap-1">
          <Calendar className="h-4 w-4" />
          {formatDate(issue.createdAt)}
        </span>
      </div>

      {/* Action buttons */}
      <div className="flex gap-3 mb-8">
        <Button onClick={handleSupport} disabled={supporting}>
          <ThumbsUp className="mr-2 h-4 w-4" />
          {supporting ? 'Supporting…' : 'Support This Issue'}
        </Button>
        <Button variant="outline" onClick={handleShare}>
          <Share2 className="mr-2 h-4 w-4" />
          Share
        </Button>
      </div>

      {/* Description */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Description</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground leading-relaxed whitespace-pre-wrap">
            {issue.description || issue.summary || 'No description provided.'}
          </p>
        </CardContent>
      </Card>

      {/* Photo Gallery */}
      {images.length > 0 && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ImageIcon className="h-5 w-5" />
              Photos ({images.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {images.map((img, i) => (
                <button
                  key={i}
                  onClick={() => setLightboxImage(typeof img === 'string' ? img : img.url)}
                  className="aspect-square rounded-lg overflow-hidden bg-muted hover:opacity-90 transition-opacity"
                >
                  <img
                    src={typeof img === 'string' ? img : img.url}
                    alt={`Evidence ${i + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Individual Reports Timeline */}
      {issue.reports && issue.reports.length > 0 && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Individual Reports ({issue.reports.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {issue.reports.map((report, i) => (
                <div key={report._id || i}>
                  {i > 0 && <Separator className="mb-6" />}
                  <div className="flex items-start gap-3">
                    <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center shrink-0 mt-0.5">
                      <User className="h-4 w-4 text-blue-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-medium text-sm">
                          {report.userId?.name || report.user?.name || 'Anonymous'}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {formatTimeAgo(report.createdAt)}
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                        {report.description || report.transcript}
                      </p>
                      {report.images && report.images.length > 0 && (
                        <div className="flex gap-2 mt-2">
                          {report.images.map((img, j) => (
                            <button
                              key={j}
                              onClick={() => setLightboxImage(typeof img === 'string' ? img : img.url)}
                              className="h-16 w-16 rounded-md overflow-hidden bg-muted"
                            >
                              <img
                                src={typeof img === 'string' ? img : img.url}
                                alt=""
                                className="w-full h-full object-cover"
                              />
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Lightbox Dialog */}
      <Dialog open={!!lightboxImage} onOpenChange={() => setLightboxImage(null)}>
        <DialogContent className="max-w-3xl p-2">
          {lightboxImage && (
            <img
              src={lightboxImage}
              alt="Full size"
              className="w-full h-auto rounded-lg"
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
