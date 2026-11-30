const express = require('express');
const router = express.Router();
const { getIssues, getIssueById, getIssuesForMap, supportIssue } = require('../controllers/issue.controller');
const { authenticate, optionalAuth } = require('../middleware/auth');

router.get('/', optionalAuth, getIssues);
router.get('/map', optionalAuth, getIssuesForMap);
router.get('/:id', optionalAuth, getIssueById);
router.post('/:id/support', authenticate, supportIssue);

module.exports = router;
