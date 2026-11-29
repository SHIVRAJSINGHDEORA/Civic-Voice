const Report = require('../models/Report');
const cloudinaryService = require('../services/cloudinary.service');
const whisperService = require('../services/whisper.service');
const aiService = require('../services/ai.service');
const aggregationService = require('../services/aggregation.service');
const { calculatePriority } = require('../services/ranking.service');
const MasterIssue = require('../models/MasterIssue');

/**
 * POST /api/reports
 * Create a new civic report.
 */
async function createReport(req, res) {
  try {
    const { description, latitude, longitude, category, severity, locationDescription, transcript, voiceLanguage } = req.body;

    // 1. Upload images
    const imageUrls = [];
    if (req.files && req.files.length) {
      for (const file of req.files) {
        try {
          const url = await cloudinaryService.uploadImage(file.buffer, 'civic-voice/reports');
          imageUrls.push(url);
        } catch (uploadErr) {
          console.error('[Report] Image upload error:', uploadErr.message);
        }
      }
    }

    // 2. Use AI service to extract issue info
    let extractedInfo = {};
    let aiExtracted = false;
    if (description) {
      extractedInfo = await aiService.extractIssueInfo(description, voiceLanguage || 'en');
      aiExtracted = extractedInfo.aiProcessed || false;
    }

    // 3. Build report with user overrides taking precedence
    const reportData = {
      userId: req.user._id,
      description,
      transcript: transcript || null,
      voiceLanguage: voiceLanguage || 'en',
      category: category || extractedInfo.category || 'other',
      location: {
        type: 'Point',
        coordinates: [parseFloat(longitude), parseFloat(latitude)],
      },
      locationDescription: locationDescription || extractedInfo.locationDescription || '',
      images: imageUrls,
      severity: severity || extractedInfo.severity || 'medium',
      keywords: extractedInfo.keywords || [],
      aiExtracted,
    };

    const report = new Report(reportData);
    await report.save();

    // 5. Run aggregation to find matching issue
    const { match, confidence, isAutoMerge } = await aggregationService.findMatchingIssue(report);

    let masterIssue = null;
    let merged = false;

    if (match && isAutoMerge) {
      // 6. Auto-merge into existing issue
      masterIssue = await aggregationService.addReportToIssue(match._id, report);
      merged = true;
    } else if (match && !isAutoMerge) {
      // 7. Create new issue but flag for review
      masterIssue = await aggregationService.createMasterIssue(report, extractedInfo);
      masterIssue.needsReview = true;
      await masterIssue.save();
    } else {
      // 8. No match — create new master issue
      masterIssue = await aggregationService.createMasterIssue(report, extractedInfo);
    }

    // 9. Recalculate priority score
    if (masterIssue) {
      masterIssue.priorityScore = calculatePriority(masterIssue);
      await masterIssue.save();
    }

    // 10. Return response
    res.status(201).json({
      message: 'Report submitted successfully',
      report: {
        id: report._id,
        description: report.description,
        category: report.category,
        severity: report.severity,
        location: report.location,
        images: report.images,
        aiExtracted: report.aiExtracted,
        createdAt: report.createdAt,
      },
      masterIssue: masterIssue
        ? {
            id: masterIssue._id,
            title: masterIssue.title,
            status: masterIssue.status,
            priorityScore: masterIssue.priorityScore,
            supporterCount: masterIssue.uniqueSupporters ? masterIssue.uniqueSupporters.length : 0,
            reportCount: masterIssue.reports ? masterIssue.reports.length : 0,
          }
        : null,
      merged,
      matchConfidence: confidence,
    });
  } catch (err) {
    console.error('[Report] Create error:', err.message);
    res.status(500).json({ error: 'Failed to create report. Please try again.' });
  }
}

/**
 * GET /api/reports/my
 * Get current user's reports with pagination.
 */
async function getMyReports(req, res) {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const skip = (page - 1) * limit;

    const [reports, total] = await Promise.all([
      Report.find({ userId: req.user._id })
        .populate('masterIssueId', 'title status priorityScore')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Report.countDocuments({ userId: req.user._id }),
    ]);

    res.json({
      reports,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    console.error('[Report] GetMyReports error:', err.message);
    res.status(500).json({ error: 'Failed to fetch reports.' });
  }
}

/**
 * POST /api/reports/transcribe
 * Transcribe an audio file.
 */
async function transcribeAudio(req, res) {
  try {
    if (!whisperService.isAvailable()) {
      return res.status(503).json({
        error: 'Speech-to-text service is not available.',
        message: 'Please configure WHISPER_API_URL and WHISPER_API_KEY environment variables to enable voice transcription.',
      });
    }

    if (!req.files || !req.files.length) {
      return res.status(400).json({ error: 'No audio file provided.' });
    }

    const audioFile = req.files[0];
    const language = req.body.language || 'en';

    const result = await whisperService.transcribeAudio(audioFile.buffer, language);

    if (result.error) {
      return res.status(500).json({ error: result.error });
    }

    res.json({
      transcript: result.transcript,
      language,
    });
  } catch (err) {
    console.error('[Report] Transcribe error:', err.message);
    res.status(500).json({ error: 'Transcription failed.' });
  }
}

module.exports = { createReport, getMyReports, transcribeAudio };
