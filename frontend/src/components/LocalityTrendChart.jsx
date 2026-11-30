import { useState, useEffect } from 'react'
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts'
import { TrendingUp, MapPin, Calendar } from 'lucide-react'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import api from '@/lib/api'

const DEFAULT_LOCALITIES = [
  'All Localities',
  'MI Road',
  'Malviya Nagar',
  'Mansarovar',
  'C-Scheme',
  'Vaishali Nagar',
  'Sodala',
  'Johari Bazaar',
  'Jagatpura',
]

export default function LocalityTrendChart({ compact = false, initialLocality = 'All Localities' }) {
  const [locality, setLocality] = useState(initialLocality)
  const [interval, setInterval] = useState('2')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    async function fetchTrends() {
      setLoading(true)
      try {
        const res = await api.get('/dashboard/locality-trends', {
          params: { locality, interval },
        })
        if (active) setData(res.data)
      } catch (err) {
        console.error('Failed to load locality trends:', err)
      } finally {
        if (active) setLoading(false)
      }
    }
    fetchTrends()
    return () => {
      active = false
    }
  }, [locality, interval])

  const localities = data?.localities || DEFAULT_LOCALITIES
  const series = data?.series || []
  const totalReported = series.reduce((sum, d) => sum + (d.reported || 0), 0)
  const totalResolved = series.reduce((sum, d) => sum + (d.resolved || 0), 0)
  const resolutionRate = totalReported > 0 ? Math.round((totalResolved / totalReported) * 100) : 0

  return (
    <div className="space-y-3">
      {/* Controls */}
      <div className={`flex flex-wrap items-center justify-between gap-2 ${compact ? '' : 'mb-2'}`}>
        <div className="flex items-center gap-1.5 min-w-0 flex-1">
          <MapPin className="h-3.5 w-3.5 text-tangerine shrink-0" />
          <Select value={locality} onValueChange={setLocality}>
            <SelectTrigger className="h-8 text-xs bg-white border-sand-border text-navy">
              <SelectValue placeholder="Select Locality" />
            </SelectTrigger>
            <SelectContent>
              {localities.map((loc) => (
                <SelectItem key={loc} value={loc} className="text-xs">
                  {loc}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* 1-3 Month Interval Selector */}
        <div className="inline-flex items-center rounded-full bg-sand-dark p-0.5 border border-sand-border">
          {['1', '2', '3'].map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setInterval(m)}
              className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors ${
                interval === m
                  ? 'bg-navy text-sand shadow-sm'
                  : 'text-navy/70 hover:text-navy'
              }`}
            >
              {m}M
            </button>
          ))}
        </div>
      </div>

      {/* Meta Summary Pills */}
      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-xl bg-white border border-sand-border px-2.5 py-2">
          <p className="text-[10px] uppercase tracking-wide text-navy/60 font-medium">Reported</p>
          <p className="text-sm font-bold text-tangerine">{totalReported}</p>
        </div>
        <div className="rounded-xl bg-white border border-sand-border px-2.5 py-2">
          <p className="text-[10px] uppercase tracking-wide text-navy/60 font-medium">Resolved</p>
          <p className="text-sm font-bold text-navy">{totalResolved}</p>
        </div>
        <div className="rounded-xl bg-white border border-sand-border px-2.5 py-2">
          <p className="text-[10px] uppercase tracking-wide text-navy/60 font-medium">Rate</p>
          <p className="text-sm font-bold text-navy">{resolutionRate}%</p>
        </div>
      </div>

      {/* Line Chart */}
      <div className="rounded-xl bg-white border border-sand-border p-3">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-semibold text-navy flex items-center gap-1.5">
            <TrendingUp className="h-3.5 w-3.5 text-tangerine" />
            {locality}
          </span>
          <span className="text-[10px] text-navy/65 flex items-center gap-1">
            <Calendar className="h-3 w-3" />
            {data?.spanYears || '5.8'} yrs · {interval}m step
          </span>
        </div>

        {loading ? (
          <Skeleton className={`w-full rounded-lg ${compact ? 'h-48' : 'h-72'}`} />
        ) : (
          <div className={compact ? 'h-52 w-full' : 'h-72 w-full'}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={series} margin={{ top: 6, right: 8, left: -22, bottom: 2 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E3D8C5" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 10, fill: '#0F1E36' }}
                  interval={compact ? 6 : 4}
                  tickLine={false}
                  axisLine={{ stroke: '#E3D8C5' }}
                />
                <YAxis
                  tick={{ fontSize: 10, fill: '#0F1E36' }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F1E36',
                    border: '1px solid rgba(250,246,238,0.15)',
                    borderRadius: '10px',
                    color: '#FAF6EE',
                    fontSize: '12px',
                  }}
                  itemStyle={{ color: '#FAF6EE' }}
                />
                <Legend
                  wrapperStyle={{ fontSize: '11px', paddingTop: '6px' }}
                  iconType="circle"
                />
                <Line
                  type="monotone"
                  dataKey="reported"
                  name="Problems Reported"
                  stroke="#F26419"
                  strokeWidth={2.5}
                  dot={false}
                  activeDot={{ r: 4, fill: '#F26419' }}
                />
                <Line
                  type="monotone"
                  dataKey="resolved"
                  name="Problems Resolved"
                  stroke="#0F1E36"
                  strokeWidth={2.5}
                  dot={false}
                  activeDot={{ r: 4, fill: '#0F1E36' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  )
}
