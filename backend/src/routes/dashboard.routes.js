const express = require('express');
const router = express.Router();
const { getStats, getTopIssues, getCategoryBreakdown, getRecentActivity } = require('../controllers/dashboard.controller');

router.get('/stats', getStats);
router.get('/top-issues', getTopIssues);
router.get('/categories', getCategoryBreakdown);
router.get('/recent', getRecentActivity);

module.exports = router;
