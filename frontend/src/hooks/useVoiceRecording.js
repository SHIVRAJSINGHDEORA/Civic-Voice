import { useState, useRef, useCallback, useEffect } from 'react'

const SpeechRecognition = typeof window !== 'undefined'
  ? window.SpeechRecognition || window.webkitSpeechRecognition
  : null

export function useVoiceRecording(language = 'en-US') {
  const [isRecording, setIsRecording] = useState(false)
  const [transcript, setTranscript] = useState('')
  const [audioBlob, setAudioBlob] = useState(null)
  const [error, setError] = useState(null)
  const [duration, setDuration] = useState(0)

  const mediaRecorderRef = useRef(null)
  const recognitionRef = useRef(null)
  const chunksRef = useRef([])
  const timerRef = useRef(null)

  const isSupported = typeof window !== 'undefined' && !!navigator.mediaDevices?.getUserMedia

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop()
      }
      if (recognitionRef.current) {
        try { recognitionRef.current.stop() } catch {}
      }
    }
  }, [])

  const startRecording = useCallback(async (lang) => {
    const recordingLang = lang || language
    setError(null)
    setTranscript('')
    setAudioBlob(null)
    setDuration(0)
    chunksRef.current = []

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })

      // Determine supported MIME type
      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
          ? 'audio/webm'
          : 'audio/ogg'

      const mediaRecorder = new MediaRecorder(stream, { mimeType })
      mediaRecorderRef.current = mediaRecorder

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data)
      }

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mimeType })
        setAudioBlob(blob)
        // Stop all tracks
        stream.getTracks().forEach((t) => t.stop())
        if (timerRef.current) {
          clearInterval(timerRef.current)
          timerRef.current = null
        }
      }

      mediaRecorder.start(250) // collect chunks every 250ms
      setIsRecording(true)

      // Duration timer
      const start = Date.now()
      timerRef.current = setInterval(() => {
        setDuration(Math.floor((Date.now() - start) / 1000))
      }, 1000)

      // Start Speech Recognition (if available)
      if (SpeechRecognition) {
        const recognition = new SpeechRecognition()
        recognitionRef.current = recognition
        recognition.continuous = true
        recognition.interimResults = true
        recognition.lang = recordingLang

        let finalTranscript = ''

        recognition.onresult = (event) => {
          let interim = ''
          for (let i = event.resultIndex; i < event.results.length; i++) {
            const result = event.results[i]
            if (result.isFinal) {
              finalTranscript += result[0].transcript + ' '
            } else {
              interim += result[0].transcript
            }
          }
          setTranscript(finalTranscript + interim)
        }

        recognition.onerror = (event) => {
          // Don't treat "no-speech" or "aborted" as fatal
          if (event.error !== 'no-speech' && event.error !== 'aborted') {
            console.warn('SpeechRecognition error:', event.error)
          }
        }

        recognition.onend = () => {
          // Auto-restart if still recording
          if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
            try { recognition.start() } catch {}
          }
        }

        try { recognition.start() } catch {}
      }
    } catch (err) {
      setError(
        err.name === 'NotAllowedError'
          ? 'Microphone permission denied. Please allow microphone access.'
          : err.name === 'NotFoundError'
            ? 'No microphone found. Please connect a microphone.'
            : `Microphone error: ${err.message}`
      )
      setIsRecording(false)
    }
  }, [language])

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop()
    }
    if (recognitionRef.current) {
      try { recognitionRef.current.stop() } catch {}
    }
    setIsRecording(false)
  }, [])

  const resetRecording = useCallback(() => {
    setTranscript('')
    setAudioBlob(null)
    setError(null)
    setDuration(0)
    chunksRef.current = []
  }, [])

  return {
    isRecording,
    transcript,
    setTranscript,
    audioBlob,
    error,
    duration,
    isSupported,
    hasSpeechRecognition: !!SpeechRecognition,
    startRecording,
    stopRecording,
    resetRecording,
  }
}

export default useVoiceRecording
