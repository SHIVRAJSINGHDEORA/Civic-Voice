import { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import {
  Mic, MapPin, Camera, Send, CheckCircle2, Loader2, Navigation, AlertTriangle,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Separator } from '@/components/ui/separator'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog'
import VoiceRecorder from '@/components/VoiceRecorder'
import PhotoUpload from '@/components/PhotoUpload'
import { useAuth } from '@/contexts/AuthContext'
import useGeolocation from '@/hooks/useGeolocation'
import api from '@/lib/api'

const CATEGORIES = [
  { value: 'road-infrastructure', label: 'Road Infrastructure & Potholes' },
  { value: 'water-supply', label: 'Water Supply & Leakage' },
  { value: 'drainage', label: 'Drainage & Sewage' },
  { value: 'electricity', label: 'Electricity & Wires' },
  { value: 'garbage', label: 'Garbage & Sanitation' },
  { value: 'street-lighting', label: 'Street Lighting' },
  { value: 'traffic', label: 'Traffic & Signals' },
  { value: 'public-safety', label: 'Public Safety' },
  { value: 'public-property', label: 'Public Property & Parks' },
  { value: 'other', label: 'Other' },
]

const SEVERITIES = [
  { value: 'low', label: 'Low — Minor inconvenience' },
  { value: 'medium', label: 'Medium — Affects daily life' },
  { value: 'high', label: 'High — Safety concern' },
  { value: 'critical', label: 'Critical — Immediate danger' },
]

export default function ReportIssue() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const geo = useGeolocation()

  const [description, setDescription] = useState('')
  const [language, setLanguage] = useState(user?.preferredLanguage || 'en')
  const [category, setCategory] = useState('')

  useEffect(() => {
    if (user?.preferredLanguage) {
      setLanguage(user.preferredLanguage)
    }
  }, [user?.preferredLanguage])
  const [severity, setSeverity] = useState('')
  const [latitude, setLatitude] = useState('')
  const [longitude, setLongitude] = useState('')
  const [locationDescription, setLocationDescription] = useState('')
  const [photos, setPhotos] = useState([])
  const [submitting, setSubmitting] = useState(false)
  const [successData, setSuccessData] = useState(null)

  useEffect(() => {
    if (geo.latitude && geo.longitude) {
      setLatitude(geo.latitude.toFixed(6))
      setLongitude(geo.longitude.toFixed(6))
    }
  }, [geo.latitude, geo.longitude])

  function handleTranscriptReady(transcript) {
    setDescription((prev) => (prev ? `${prev} ${transcript}` : transcript))
  }

  function handleUseDemoLocation() {
    setLatitude('26.9124')
    setLongitude('75.7873')
    if (!locationDescription) {
      setLocationDescription('MI Road near Panch Batti, Jaipur')
    }
    toast.info('Demo coordinates set to Jaipur (MI Road).')
  }

  async function handleSubmit(e) {
    e.preventDefault()

    if (!description.trim() || description.trim().length < 10) {
      toast.error('Please describe the issue (at least 10 characters).')
      return
    }

    const latNum = parseFloat(latitude)
    const lngNum = parseFloat(longitude)
    if (Number.isNaN(latNum) || Number.isNaN(lngNum)) {
      toast.error('Please capture GPS location or click "Use Demo Jaipur Location".')
      return
    }

    setSubmitting(true)
    try {
      const formData = new FormData()
      formData.append('description', description.trim())
      formData.append('transcript', description.trim())
      if (category) formData.append('category', category)
      if (severity) formData.append('severity', severity)
      if (locationDescription) formData.append('locationDescription', locationDescription)
      formData.append('voiceLanguage', language)
      formData.append('latitude', String(latNum))
      formData.append('longitude', String(lngNum))

      photos.forEach((file) => {
        formData.append('images', file)
      })

      const res = await api.post('/reports', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })

      setSuccessData(res.data)
      toast.success('Report submitted successfully!')
    } catch (err) {
      const msg =
        err.response?.data?.errors?.[0]?.message ||
        err.response?.data?.error ||
        err.response?.data?.message ||
        'Failed to submit report. Please try again.'
      toast.error(msg)
    } finally {
      setSubmitting(false)
    }
  }

  if (!user) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <div className="mx-auto mb-4 h-16 w-16 rounded-full bg-blue-100 flex items-center justify-center">
          <Mic className="h-8 w-8 text-blue-600" />
        </div>
        <h1 className="text-2xl font-bold mb-2">Sign In to Report an Issue</h1>
        <p className="text-muted-foreground mb-6">
          You need to be logged in to submit a civic report.
        </p>
        <div className="flex items-center justify-center gap-3">
          <Button asChild>
            <Link to="/login">Sign In</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link to="/register">Create Account</Link>
          </Button>
        </div>
      </div>
    )
  }

  const masterIssueId = successData?.masterIssue?.id || successData?.masterIssue?._id

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Report a Civic Issue</h1>
        <p className="text-muted-foreground">
          Speak in your language or type a description. Our aggregation engine automatically merges duplicate reports nearby.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Section 1: Voice Report */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Mic className="h-5 w-5 text-blue-600" />
              Describe the Issue
            </CardTitle>
            <CardDescription>Speak into the microphone or type below</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <VoiceRecorder
              onTranscriptReady={handleTranscriptReady}
              language={language}
              onLanguageChange={setLanguage}
            />

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <Separator />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-background px-2 text-muted-foreground">
                  review or edit description
                </span>
              </div>
            </div>

            <Textarea
              placeholder="Describe the civic issue in detail (at least 10 characters)…"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
              className="resize-none"
            />
          </CardContent>
        </Card>

        {/* Section 2: Category & Severity */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-orange-500" />
              Classification Details
            </CardTitle>
            <CardDescription>Optional — AI or keyword extraction will classify automatically if left blank</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Category</Label>
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger>
                    <SelectValue placeholder="Auto-detect category" />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map((c) => (
                      <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Severity</Label>
                <Select value={severity} onValueChange={setSeverity}>
                  <SelectTrigger>
                    <SelectValue placeholder="Auto-detect severity" />
                  </SelectTrigger>
                  <SelectContent>
                    {SEVERITIES.map((s) => (
                      <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Section 3: Location */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MapPin className="h-5 w-5 text-red-500" />
              Location
            </CardTitle>
            <CardDescription>Required for geospatial duplicate matching</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => geo.getLocation()}
                disabled={geo.loading}
              >
                {geo.loading ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Navigation className="mr-2 h-4 w-4" />
                )}
                Use My GPS Location
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={handleUseDemoLocation}
              >
                <MapPin className="mr-2 h-4 w-4" />
                Use Demo Jaipur Location
              </Button>
            </div>

            {geo.error && (
              <p className="text-sm text-red-500">{geo.error}</p>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="lat">Latitude</Label>
                <Input
                  id="lat"
                  placeholder="26.9124"
                  value={latitude}
                  onChange={(e) => setLatitude(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="lng">Longitude</Label>
                <Input
                  id="lng"
                  placeholder="75.7873"
                  value={longitude}
                  onChange={(e) => setLongitude(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="locDesc">Location Landmark / Street</Label>
              <Input
                id="locDesc"
                placeholder="e.g., Near Panch Batti, MI Road, Jaipur"
                value={locationDescription}
                onChange={(e) => setLocationDescription(e.target.value)}
              />
            </div>
          </CardContent>
        </Card>

        {/* Section 4: Photos */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Camera className="h-5 w-5 text-green-600" />
              Photo Evidence
            </CardTitle>
            <CardDescription>Optional — upload up to 5 photos</CardDescription>
          </CardHeader>
          <CardContent>
            <PhotoUpload photos={photos} onPhotosChange={setPhotos} maxPhotos={5} />
          </CardContent>
        </Card>

        {/* Section 5: Submit */}
        <Button type="submit" size="lg" className="w-full h-14 text-lg" disabled={submitting}>
          {submitting ? (
            <>
              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
              Analyzing & Submitting…
            </>
          ) : (
            <>
              <Send className="mr-2 h-5 w-5" />
              Submit Report
            </>
          )}
        </Button>
      </form>

      {/* Success Dialog */}
      <Dialog open={!!successData} onOpenChange={() => setSuccessData(null)}>
        <DialogContent>
          <DialogHeader>
            <div className="mx-auto mb-2 h-12 w-12 rounded-full bg-green-100 flex items-center justify-center">
              <CheckCircle2 className="h-6 w-6 text-green-600" />
            </div>
            <DialogTitle className="text-center">Report Submitted!</DialogTitle>
            <DialogDescription className="text-center">
              {successData?.merged
                ? 'Smart Aggregation matched a nearby report! Your report was merged into the existing master issue.'
                : 'A new master civic issue has been created from your report.'}
            </DialogDescription>
          </DialogHeader>

          {successData?.masterIssue && (
            <div className="bg-muted rounded-lg p-4 space-y-1.5 text-sm">
              <p className="font-semibold">{successData.masterIssue.title}</p>
              <p className="text-muted-foreground">
                Status: {successData.masterIssue.status} · Priority: {successData.masterIssue.priorityScore}
              </p>
              <p className="text-muted-foreground">
                Supporting Citizens: {successData.masterIssue.supporterCount ?? 1}
              </p>
            </div>
          )}

          <DialogFooter className="flex-col sm:flex-row gap-2">
            {masterIssueId && (
              <Button
                onClick={() => navigate(`/issues/${masterIssueId}`)}
                className="w-full sm:w-auto"
              >
                View Consolidated Issue
              </Button>
            )}
            <Button
              variant="outline"
              onClick={() => {
                setSuccessData(null)
                setDescription('')
                setCategory('')
                setSeverity('')
                setLocationDescription('')
                setPhotos([])
              }}
              className="w-full sm:w-auto"
            >
              Report Another
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
