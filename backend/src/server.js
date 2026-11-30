require('dotenv').config();
const path = require('path');
const fs = require('fs');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');

const config = require('./config/env');
const db = require('./config/db');
const routes = require('./routes');
const cloudinaryService = require('./services/cloudinary.service');
const whisperService = require('./services/whisper.service');
const aiService = require('./services/ai.service');

const app = express();

// Ensure uploads directory exists
const uploadsDir = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Security & middleware
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(morgan('dev'));
const frontendOrigin = (config.FRONTEND_URL || '').trim().replace(/\/+$/, '');
app.use(
  cors({
    origin: [frontendOrigin, 'http://localhost', 'http://localhost:3000', 'http://localhost:5173'].filter(Boolean),
    credentials: true,
  })
);
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());

// Serve locally uploaded files
app.use('/uploads', express.static(uploadsDir));

// API routes
app.use('/api', routes);

// Global error handler
app.use((err, req, res, _next) => {
  console.error('[Server] Error:', err.message);
  if (err.name === 'MulterError') {
    return res.status(400).json({ error: `Upload error: ${err.message}` });
  }
  const status = err.status || 500;
  res.status(status).json({ error: err.message || 'Internal server error' });
});

async function start() {
  try {
    await db.connect();

    const server = app.listen(config.PORT, () => {
      console.log(`\n🏛️  Civic Voice Backend running on port ${config.PORT}`);
      console.log(`   Environment : ${config.NODE_ENV}`);
      console.log(`   Cloudinary  : ${cloudinaryService.isConfigured() ? 'Configured' : 'Fallback (local uploads/)'}`);
      console.log(`   Whisper API : ${whisperService.isAvailable() ? 'Configured' : 'Fallback (browser Web Speech API)'}`);
      console.log(`   AI Service  : ${aiService.isAIAvailable() ? `Configured (${config.AI_PROVIDER})` : 'Fallback (keyword matching)'}`);
      console.log(`   Mapbox      : ${config.MAPBOX_TOKEN ? 'Configured' : 'Fallback (list view)'}\n`);
    });

    const shutdown = () => {
      console.log('\n[Server] Shutting down gracefully...');
      server.close(() => {
        process.exit(0);
      });
    };

    process.on('SIGTERM', shutdown);
    process.on('SIGINT', shutdown);
  } catch (err) {
    console.error('[Server] Failed to start:', err.message);
    process.exit(1);
  }
}

start();
