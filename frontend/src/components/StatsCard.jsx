import { Card, CardContent } from '@/components/ui/card'

export default function StatsCard({ icon: Icon, label, value, color = 'text-blue-600' }) {
  return (
    <Card className="shadow-sm">
      <CardContent className="p-4 md:p-5">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs md:text-sm font-medium text-muted-foreground">{label}</span>
          {Icon && <Icon className={`h-4 w-4 md:h-5 md:w-5 ${color}`} />}
        </div>
        <div className="text-2xl md:text-3xl font-bold tracking-tight">{value}</div>
      </CardContent>
    </Card>
  )
}
