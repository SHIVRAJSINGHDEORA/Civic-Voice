import { useEffect, useState } from 'react'
import { Mic, Square, Globe, RotateCcw, Loader2, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Alert, AlertDescription } from '@/components/ui/alert'
import useVoiceRecording from '@/hooks/useVoiceRecording'
import { useConfig } from '@/contexts/NotificationContext'
import api from '@/lib/api'

const LANGUAGES = [
  { code: 'en-US', short: 'en', label: 'English' },
  { code: 'hi-IN', short: 'hi', label: 'Hindi (हिन्दी)' },
  { code: 'mr-IN', short: 'mr', label: 'Marathi (मराठी)' },
  { code: 'ta-IN', short: 'ta', label: 'Tamil (தமிழ்)' },
  { code: 'te-IN', short: 'te', label: 'Telugu (తెలుగు)' },
  { code: 'bn-IN', short: 'bn', label: 'Bengali (বাংলা)' },
  { code: 'kn-IN', short: 'kn', label: 'Kannada (ಕನ್ನಡ)' },
  { code: 'gu-IN', short: 'gu', label: 'Gujarati (ગુજરાતી)' },
]

export default function VoiceRecorder({ onTranscriptReady, language = 'en', onLanguageChange }) {
  const config = useConfig()
  const selectedLang = LANGUAGES.find((l) => l.short === language) || LANGUAGES[0]
  const {
    isRecording,
    transcript,
    audioBlob,
    error,
    duration,
    isSupported,
    hasSpeechRecognition,
    startRecording,
    stopRecording,
    resetRecording,
  } = useVoiceRecording(selectedLang.code)

  const [transcribing, setTranscribing] = useState(false)

  // Send completed transcript upstream when recording stops
  useEffect(() => {
    if (!isRecording && audioBlob) {
      if (config.whisperAvailable) {
        // Upload audio to WhisperFlow API if configured
        const uploadToWhisper = async () => {
          setTranscribing(true)
          try {
            const fd = new FormData()
            fd.append('audio', audioBlob, 'recording.webm')
            fd.append('language', selectedLang.short)
            const { data } = await api.post('/reports/transcribe', fd, {
              headers: { 'Content-Type': 'multipart/form-data' },
            })
            if (data.transcript && onTranscriptReady) {
              onTranscriptReady(data.transcript.trim())
              return
            }
          } catch {
            // Fall back to browser transcript if Whisper call fails
          } finally {
            setTranscribing(false)
          }
          if (transcript.trim() && onTranscriptReady) {
            onTranscriptReady(transcript.trim())
          }
        }
        uploadToWhisper()
      } else if (transcript.trim() && onTranscriptReady) {
        onTranscriptReady(transcript.trim())
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isRecording, audioBlob])

  const formatDuration = (sec) => {
    const mins = Math.floor(sec / 60)
    const rem = sec % 60
    return `${mins}:${rem.toString().padStart(2, '0')}`
  }

  return (
    <div className="flex flex-col items-center gap-4 p-6 rounded-xl bg-gradient-to-b from-sand-dark/60 to-white border border-sand-border">
      {/* Language Selector */}
      <div className="flex items-center gap-2 w-full max-w-xs">
        <Globe className="h-4 w-4 text-muted-foreground shrink-0" />
        <Select
          value={selectedLang.short}
          onValueChange={(val) => onLanguageChange && onLanguageChange(val)}
          disabled={isRecording}
        >
          <SelectTrigger className="h-9 bg-white">
            <SelectValue placeholder="Language" />
          </SelectTrigger>
          <SelectContent>
            {LANGUAGES.map((lang) => (
              <SelectItem key={lang.short} value={lang.short}>
                {lang.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Prominent Microphone Button */}
      <div className="relative flex items-center justify-center my-2">
        {isRecording && (
          <span className="absolute h-28 w-28 rounded-full bg-red-400/30 animate-ping" />
        )}
        <button
          type="button"
          disabled={!isSupported || transcribing}
          onClick={() => (isRecording ? stopRecording() : startRecording(selectedLang.code))}
          className={`relative z-10 h-24 w-24 rounded-full flex items-center justify-center shadow-lg transition-all duration-200 focus:outline-none focus:ring-4 ${
            !isSupported
              ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
              : isRecording
                ? 'bg-red-600 hover:bg-red-700 text-white scale-105 focus:ring-red-200'
                : 'bg-tangerine hover:bg-tangerine-hover hover:scale-105 text-white focus:ring-tangerine/30'
          }`}
          aria-label={isRecording ? 'Stop recording' : 'Start voice recording'}
        >
          {transcribing ? (
            <Loader2 className="h-10 w-10 animate-spin" />
          ) : isRecording ? (
            <Square className="h-8 w-8 fill-current" />
          ) : (
            <Mic className="h-10 w-10" />
          )}
        </button>
      </div>

      {/* Status Text */}
      <div className="text-center space-y-1">
        {transcribing ? (
          <p className="text-sm font-medium text-blue-700 flex items-center justify-center gap-1.5">
            <Sparkles className="h-4 w-4" /> Transcribing with WhisperFlow...
          </p>
        ) : isRecording ? (
          <p className="text-sm font-semibold text-red-600 flex items-center justify-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-red-600 animate-pulse" />
            Recording {formatDuration(duration)} — Tap to stop
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">
            Tap microphone and describe the issue in <strong>{selectedLang.label}</strong>
          </p>
        )}

        {!config.whisperAvailable && !hasSpeechRecognition && isSupported && (
          <p className="text-xs text-amber-700">
            Live browser transcription is unavailable in this browser. You can record audio or type below.
          </p>
        )}
      </div>

      {/* Live Transcript Preview */}
      {(isRecording || transcript) && (
        <div className="w-full rounded-lg border bg-white p-3 text-sm text-gray-700 min-h-[3.5rem]">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-medium text-muted-foreground">
              {isRecording ? 'Live Transcript' : 'Captured Voice Text'}
            </span>
            {!isRecording && transcript && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-6 px-2 text-xs"
                onClick={resetRecording}
              >
                <RotateCcw className="h-3 w-3 mr-1" /> Clear
              </Button>
            )}
          </div>
          <p className="whitespace-pre-wrap">
            {transcript || (isRecording ? 'Listening...' : '')}
          </p>
        </div>
      )}

      {error && (
        <Alert variant="destructive" className="w-full">
          <AlertDescription className="text-xs">{error}</AlertDescription>
        </Alert>
      )}
    </div>
  )
}
