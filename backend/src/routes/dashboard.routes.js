const express = require('express');
const router = express.Router();
const {
  getStats,
  getTopIssues,
  getCategoryBreakdown,
  getRecentActivity,
  getLocalityTrends,
} = require('../controllers/dashboard.controller');
const { optionalAuth } = require('../middleware/auth');

router.get('/stats', getStats);
router.get('/top-issues', optionalAuth, getTopIssues);
router.get('/categories', getCategoryBreakdown);
router.get('/recent', getRecentActivity);
router.get('/locality-trends', getLocalityTrends);

module.exports = router;
