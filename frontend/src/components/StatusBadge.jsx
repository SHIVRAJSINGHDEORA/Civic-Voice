import { Badge } from '@/components/ui/badge'

const STATUS_STYLES = {
  reported: 'bg-blue-100 text-blue-800 border-blue-200',
  acknowledged: 'bg-purple-100 text-purple-800 border-purple-200',
  'in-progress': 'bg-amber-100 text-amber-800 border-amber-200',
  resolved: 'bg-green-100 text-green-800 border-green-200',
  closed: 'bg-gray-100 text-gray-700 border-gray-200',
}

export default function StatusBadge({ status = 'reported' }) {
  const style = STATUS_STYLES[status] || STATUS_STYLES.reported
  const label = status.replace('-', ' ').replace(/\b\w/g, (c) => c.toUpperCase())

  return (
    <Badge variant="outline" className={style}>
      {label}
    </Badge>
  )
}
