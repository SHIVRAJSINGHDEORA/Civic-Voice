const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();
const config = require('../config/env');
const cloudinaryService = require('../services/cloudinary.service');
const whisperService = require('../services/whisper.service');
const aiService = require('../services/ai.service');

const authRoutes = require('./auth.routes');
const reportRoutes = require('./report.routes');
const issueRoutes = require('./issue.routes');
const adminRoutes = require('./admin.routes');
const dashboardRoutes = require('./dashboard.routes');

router.use('/auth', authRoutes);
router.use('/reports', reportRoutes);
router.use('/issues', issueRoutes);
router.use('/admin', adminRoutes);
router.use('/dashboard', dashboardRoutes);

router.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    mongodb: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
  });
});

router.get('/config', (req, res) => {
  res.json({
    mapboxAvailable: !!config.MAPBOX_TOKEN,
    mapboxToken: config.MAPBOX_TOKEN || '',
    cloudinaryAvailable: cloudinaryService.isConfigured(),
    whisperAvailable: whisperService.isAvailable(),
    aiAvailable: aiService.isAIAvailable(),
  });
});

module.exports = router;
