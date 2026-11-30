import { Badge } from '@/components/ui/badge'
import { useAuth } from '@/contexts/AuthContext'
import { getStatusLabel } from '@/lib/i18n'

const STATUS_STYLES = {
  reported: 'bg-tangerine-soft text-tangerine border-tangerine/30',
  acknowledged: 'bg-navy/10 text-navy border-navy/20',
  'in-progress': 'bg-amber-100 text-amber-800 border-amber-200',
  resolved: 'bg-navy text-sand border-navy',
  closed: 'bg-sand-dark text-navy/70 border-sand-border',
}

export default function StatusBadge({ status = 'reported' }) {
  const { user } = useAuth()
  const style = STATUS_STYLES[status] || STATUS_STYLES.reported
  const label = getStatusLabel(status, user?.preferredLanguage || 'en')

  return (
    <Badge variant="outline" className={style}>
      {label}
    </Badge>
  )
}
