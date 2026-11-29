import { useState } from 'react'
import { KeyRound, X, ChevronDown, ChevronUp } from 'lucide-react'
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { useConfig } from '@/contexts/NotificationContext'

export default function ApiKeyNotification() {
  const config = useConfig()
  const [dismissed, setDismissed] = useState(
    () => sessionStorage.getItem('civic-voice-dismiss-api-banner') === 'true'
  )
  const [expanded, setExpanded] = useState(false)

  if (!config.loaded || dismissed) return null

  const missing = []
  if (!config.mapboxAvailable) missing.push('Mapbox (VITE_MAPBOX_TOKEN) — using list fallback instead of interactive map')
  if (!config.cloudinaryAvailable) missing.push('Cloudinary (CLOUDINARY_*) — using local uploads/ storage')
  if (!config.whisperAvailable) missing.push('WhisperFlow API (WHISPER_API_*) — using browser Web Speech API')
  if (!config.aiAvailable) missing.push('AI Service (AI_API_KEY) — using keyword-based issue classification')

  if (missing.length === 0) return null

  const handleDismiss = () => {
    sessionStorage.setItem('civic-voice-dismiss-api-banner', 'true')
    setDismissed(true)
  }

  return (
    <div className="max-w-6xl mx-auto px-4 pt-3">
      <Alert variant="warning" className="relative pr-10">
        <KeyRound className="h-4 w-4" />
        <AlertTitle className="flex items-center gap-2 text-sm font-semibold">
          API Keys Are Not Set — Running in Prototype Demo Mode
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="inline-flex items-center gap-1 text-xs underline font-normal ml-1"
          >
            {expanded ? (
              <>
                Hide details <ChevronUp className="h-3 w-3" />
              </>
            ) : (
              <>
                Show {missing.length} missing <ChevronDown className="h-3 w-3" />
              </>
            )}
          </button>
        </AlertTitle>
        <AlertDescription className="text-xs mt-1">
          All core features still work with local fallbacks. Configure optional keys in <code>.env</code> for full cloud integrations.
          {expanded && (
            <ul className="mt-2 list-disc list-inside space-y-0.5 text-xs">
              {missing.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          )}
        </AlertDescription>
        <Button
          variant="ghost"
          size="icon"
          onClick={handleDismiss}
          className="absolute right-2 top-2 h-7 w-7 text-amber-800 hover:bg-amber-100"
          aria-label="Dismiss notification"
        >
          <X className="h-4 w-4" />
        </Button>
      </Alert>
    </div>
  )
}
