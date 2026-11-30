import { useState } from 'react'
import { KeyRound, X, ChevronDown, ChevronUp } from 'lucide-react'
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { useConfig } from '@/contexts/NotificationContext'

export default function ApiKeyNotification({ floating = false }) {
  const config = useConfig()
  const [dismissed, setDismissed] = useState(
    () => sessionStorage.getItem('civic-voice-dismiss-api-banner') === 'true'
  )
  const [expanded, setExpanded] = useState(false)

  if (!config.loaded || dismissed) return null

  const missing = []
  if (!config.mapboxAvailable) missing.push('Mapbox (VITE_MAPBOX_TOKEN) — interactive Sand/Navy demo map')
  if (!config.cloudinaryAvailable) missing.push('Cloudinary (CLOUDINARY_*) — local uploads/ storage')
  if (!config.whisperAvailable) missing.push('WhisperFlow API (WHISPER_API_*) — Web Speech API fallback')
  if (!config.aiAvailable) missing.push('AI Service (AI_API_KEY) — keyword & dictionary localization')

  if (missing.length === 0) return null

  const handleDismiss = () => {
    sessionStorage.setItem('civic-voice-dismiss-api-banner', 'true')
    setDismissed(true)
  }

  if (floating) {
    return (
      <div className="fixed bottom-4 right-4 z-30 max-w-xs sm:max-w-sm">
        <div className="rounded-2xl bg-navy/95 text-sand backdrop-blur-md border border-sand/15 shadow-xl px-3.5 py-2.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-medium">
              <KeyRound className="h-3.5 w-3.5 text-tangerine shrink-0" />
              <span>Demo Mode ({missing.length} optional keys unset)</span>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setExpanded((p) => !p)}
                className="p-1 rounded-full hover:bg-white/10 text-sand/80"
                aria-label="Details"
              >
                {expanded ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
              </button>
              <button
                type="button"
                onClick={handleDismiss}
                className="p-1 rounded-full hover:bg-white/10 text-sand/80"
                aria-label="Dismiss"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
          {expanded && (
            <ul className="mt-2 pt-2 border-t border-sand/15 space-y-1 text-[11px] text-sand/80 list-disc list-inside">
              {missing.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto px-4 pb-3">
      <Alert className="relative pr-10 bg-sand-dark/80 border-sand-border text-navy">
        <KeyRound className="h-4 w-4 text-tangerine" />
        <AlertTitle className="flex items-center gap-2 text-sm font-semibold">
          Prototype Demo Mode
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="inline-flex items-center gap-1 text-xs underline font-normal ml-1 text-tangerine"
          >
            {expanded ? (
              <>
                Hide details <ChevronUp className="h-3 w-3" />
              </>
            ) : (
              <>
                {missing.length} optional keys <ChevronDown className="h-3 w-3" />
              </>
            )}
          </button>
        </AlertTitle>
        <AlertDescription className="text-xs mt-1 text-navy/80">
          All core features work with built-in fallbacks.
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
          className="absolute right-2 top-2 h-7 w-7 text-navy hover:bg-sand"
          aria-label="Dismiss notification"
        >
          <X className="h-4 w-4" />
        </Button>
      </Alert>
    </div>
  )
}
