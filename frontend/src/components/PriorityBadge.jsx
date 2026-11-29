import { Badge } from '@/components/ui/badge'

export default function PriorityBadge({ score = 0 }) {
  const num = Math.round(Number(score) || 0)
  let colorClass = 'bg-emerald-100 text-emerald-800 border-emerald-200'
  let label = 'Low'

  if (num >= 76) {
    colorClass = 'bg-red-100 text-red-800 border-red-200'
    label = 'Critical'
  } else if (num >= 51) {
    colorClass = 'bg-orange-100 text-orange-800 border-orange-200'
    label = 'High'
  } else if (num >= 26) {
    colorClass = 'bg-amber-100 text-amber-800 border-amber-200'
    label = 'Medium'
  }

  return (
    <Badge variant="outline" className={`font-semibold ${colorClass}`}>
      Priority {num} · {label}
    </Badge>
  )
}
