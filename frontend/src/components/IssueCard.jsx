import { Link } from 'react-router-dom'
import { MapPin, Users, Camera, Clock } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { useAuth } from '@/contexts/AuthContext'
import { getCategoryLabel, getUIText } from '@/lib/i18n'
import PriorityBadge from './PriorityBadge'
import StatusBadge from './StatusBadge'

function formatTimeAgo(dateStr) {
  if (!dateStr) return ''
  const diffMins = Math.floor((Date.now() - new Date(dateStr).getTime()) / 60000)
  if (diffMins < 1) return 'Just now'
  if (diffMins < 60) return `${diffMins}m ago`
  const diffHours = Math.floor(diffMins / 60)
  if (diffHours < 24) return `${diffHours}h ago`
  return `${Math.floor(diffHours / 24)}d ago`
}

export default function IssueCard({ issue }) {
  const { user } = useAuth()
  const lang = user?.preferredLanguage || 'en'
  const ui = getUIText(lang)

  const id = issue._id || issue.id
  const supporters = issue.supporterCount ?? issue.uniqueSupporters?.length ?? 0
  const photos = issue.imageCount ?? issue.images?.length ?? 0
  const categoryLabel = getCategoryLabel(issue.category, lang)

  return (
    <Link to={`/issues/${id}`} className="block group">
      <Card className="h-full border-sand-border transition-all hover:shadow-md hover:border-tangerine/60">
        <CardContent className="p-4 flex flex-col justify-between h-full gap-3">
          <div>
            <div className="flex items-start justify-between gap-2 mb-2">
              <Badge variant="secondary" className="text-xs bg-sand-dark text-navy">
                {categoryLabel}
              </Badge>
              <StatusBadge status={issue.status} />
            </div>
            <h3 className="font-semibold text-base text-navy group-hover:text-tangerine transition-colors line-clamp-2 mb-1.5">
              {issue.title}
            </h3>
            {issue.locationDescription && (
              <p className="text-xs text-muted-foreground flex items-center gap-1 mb-2 line-clamp-1">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-tangerine" />
                {issue.locationDescription}
              </p>
            )}
          </div>

          <div className="space-y-2 pt-2 border-t border-sand-border">
            <div className="flex items-center justify-between">
              <PriorityBadge score={issue.priorityScore} />
              {issue.createdAt && (
                <span className="text-xs text-muted-foreground flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {formatTimeAgo(issue.createdAt)}
                </span>
              )}
            </div>
            <div className="flex items-center gap-4 text-xs text-muted-foreground">
              <span className="flex items-center gap-1 font-medium text-navy">
                <Users className="h-3.5 w-3.5 text-tangerine" />
                {supporters} {ui.supporters}
              </span>
              {photos > 0 && (
                <span className="flex items-center gap-1">
                  <Camera className="h-3.5 w-3.5" />
                  {photos} {ui.photos}
                </span>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  )
}
