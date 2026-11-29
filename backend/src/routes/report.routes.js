const express = require('express');
const router = express.Router();
const { createReport, getMyReports, transcribeAudio } = require('../controllers/report.controller');
const { authenticate } = require('../middleware/auth');
const { uploadImages, uploadAudio } = require('../middleware/upload');
const { validateReport, handleValidationErrors } = require('../middleware/validate');

router.post('/', authenticate, uploadImages, validateReport, handleValidationErrors, createReport);
router.get('/my', authenticate, getMyReports);
router.post('/transcribe', authenticate, uploadAudio, transcribeAudio);

module.exports = router;
