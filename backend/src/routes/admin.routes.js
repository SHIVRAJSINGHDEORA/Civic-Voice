const express = require('express');
const router = express.Router();
const { getAdminIssues, updateIssueStatus, verifyIssue, getReviewQueue } = require('../controllers/admin.controller');
const { authenticate, requireAdmin } = require('../middleware/auth');

router.use(authenticate, requireAdmin);

router.get('/issues', getAdminIssues);
router.put('/issues/:id/status', updateIssueStatus);
router.put('/issues/:id/verify', verifyIssue);
router.get('/review', getReviewQueue);

module.exports = router;
