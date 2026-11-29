const axios = require('axios');
const config = require('../config/env');

/**
 * Check if Whisper / WhisperFlow API is available.
 * @returns {boolean}
 */
function isAvailable() {
  return !!(config.WHISPER_API_URL && config.WHISPER_API_KEY);
}

/**
 * Transcribe audio buffer using Whisper / WhisperFlow API.
 * @param {Buffer} audioBuffer - Audio file buffer
 * @param {string} language - Language code (e.g., 'en', 'hi')
 * @returns {Promise<{transcript: string|null, error: string|null}>}
 */
async function transcribeAudio(audioBuffer, language = 'en') {
  if (!isAvailable()) {
    return {
      transcript: null,
      error: 'Whisper API is not configured. Set WHISPER_API_URL and WHISPER_API_KEY environment variables.',
    };
  }

  try {
    const response = await axios.post(
      config.WHISPER_API_URL,
      {
        audio: audioBuffer.toString('base64'),
        language,
      },
      {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${config.WHISPER_API_KEY}`,
        },
        timeout: 60000,
      }
    );

    const transcript = response.data.text || response.data.transcript || null;
    return { transcript, error: null };
  } catch (err) {
    console.error('[Whisper] Transcription error:', err.message);
    return {
      transcript: null,
      error: `Transcription failed: ${err.message}`,
    };
  }
}

module.exports = { transcribeAudio, isAvailable };
