const path = require('path');
const fs = require('fs');
const dotenv = require('dotenv');

// Load .env from backend/.env, backend/src/.env, or project root .env (first found wins per variable)
const envCandidates = [
  path.resolve(__dirname, '../../.env'),     // backend/.env
  path.resolve(__dirname, '../.env'),        // backend/src/.env
  path.resolve(__dirname, '../../../.env'),  // root .env
];

for (const envPath of envCandidates) {
  if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath });
  }
}

const config = {
  PORT: parseInt(process.env.PORT, 10) || 5000,
  MONGODB_URI: process.env.MONGODB_URI || 'mongodb://localhost:27017/civic',
  JWT_SECRET: process.env.JWT_SECRET || 'civic-voice-dev-secret-change-in-production',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME || '',
  CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY || '',
  CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET || '',
  WHISPER_API_URL: process.env.WHISPER_API_URL || '',
  WHISPER_API_KEY: process.env.WHISPER_API_KEY || '',
  AI_API_KEY: process.env.AI_API_KEY || '',
  AI_PROVIDER: process.env.AI_PROVIDER || 'gemini',
  AGGREGATION_RADIUS_METERS: parseInt(process.env.AGGREGATION_RADIUS_METERS, 10) || 200,
  SIMILARITY_THRESHOLD: parseFloat(process.env.SIMILARITY_THRESHOLD) || 0.6,
  NODE_ENV: process.env.NODE_ENV || 'development',
  FRONTEND_URL: process.env.FRONTEND_URL || 'http://localhost:3000',
  MAPBOX_TOKEN: process.env.MAPBOX_TOKEN || '',
};

module.exports = config;
