const MasterIssue = require('../models/MasterIssue');
const { calculatePriority } = require('../services/ranking.service');
const { localizeIssue, localizeIssues } = require('../services/localization.service');

/**
 * Resolve preferred language from query param or authenticated user.
 */
function resolveLanguage(req) {
  return req.query.lang || req.user?.preferredLanguage || 'en';
}

/**
 * GET /api/issues
 * List master issues with filters and pagination.
 */
async function getIssues(req, res) {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const skip = (page - 1) * limit;

    // Build filter
    const filter = {};
    if (req.query.category) filter.category = req.query.category;
    if (req.query.status) filter.status = req.query.status;
    if (req.query.severity) filter.severity = req.query.severity;
    if (req.query.search) {
      filter.$or = [
        { title: { $regex: req.query.search, $options: 'i' } },
        { description: { $regex: req.query.search, $options: 'i' } },
        { locationDescription: { $regex: req.query.search, $options: 'i' } },
      ];
    }

    const [rawIssues, total] = await Promise.all([
      MasterIssue.find(filter)
        .sort({ priorityScore: -1 })
        .skip(skip)
        .limit(limit),
      MasterIssue.countDocuments(filter),
    ]);

    const lang = resolveLanguage(req);
    const issues = await localizeIssues(rawIssues, lang);

    res.json({
      issues,
      language: lang,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    console.error('[Issue] GetIssues error:', err.message);
    res.status(500).json({ error: 'Failed to fetch issues.' });
  }
}

/**
 * GET /api/issues/:id
 * Get a single issue by ID with populated reports.
 */
async function getIssueById(req, res) {
  try {
    const rawIssue = await MasterIssue.findById(req.params.id)
      .populate({
        path: 'reports',
        populate: { path: 'userId', select: 'name' },
      })
      .populate('uniqueSupporters', 'name');

    if (!rawIssue) {
      return res.status(404).json({ error: 'Issue not found.' });
    }

    const lang = resolveLanguage(req);
    const issue = await localizeIssue(rawIssue, lang);

    res.json({ issue, language: lang });
  } catch (err) {
    console.error('[Issue] GetIssueById error:', err.message);
    res.status(500).json({ error: 'Failed to fetch issue.' });
  }
}

/**
 * GET /api/issues/map
 * Return issues optimized for map rendering.
 */
async function getIssuesForMap(req, res) {
  try {
    const issues = await MasterIssue.find({ status: { $nin: ['closed'] } })
      .select('title category severity location locationDescription priorityScore status images uniqueSupporters createdAt demoId translations')
      .lean();

    // Add computed fields for lean results
    const rawMapIssues = issues.map((issue) => ({
      _id: issue._id,
      title: issue.title,
      category: issue.category,
      severity: issue.severity,
      location: issue.location,
      locationDescription: issue.locationDescription,
      priorityScore: issue.priorityScore,
      status: issue.status,
      demoId: issue.demoId,
      translations: issue.translations,
      supporterCount: issue.uniqueSupporters ? issue.uniqueSupporters.length : 0,
      imageCount: issue.images ? issue.images.length : 0,
      createdAt: issue.createdAt,
    }));

    const lang = resolveLanguage(req);
    const localized = await localizeIssues(rawMapIssues, lang);

    // Strip internal translation maps from map payload
    const mapIssues = localized.map(({ translations, ...rest }) => rest);

    res.json({ issues: mapIssues, language: lang });
  } catch (err) {
    console.error('[Issue] GetIssuesForMap error:', err.message);
    res.status(500).json({ error: 'Failed to fetch map issues.' });
  }
}

/**
 * POST /api/issues/:id/support
 * Add support (upvote) for an issue.
 */
async function supportIssue(req, res) {
  try {
    const issue = await MasterIssue.findById(req.params.id);
    if (!issue) {
      return res.status(404).json({ error: 'Issue not found.' });
    }

    // Check if already supporting
    const userId = req.user._id;
    const alreadySupporting = issue.uniqueSupporters.some(
      (id) => id.toString() === userId.toString()
    );

    if (alreadySupporting) {
      return res.status(400).json({ error: 'You are already supporting this issue.' });
    }

    // Add supporter atomically
    const updated = await MasterIssue.findByIdAndUpdate(
      req.params.id,
      {
        $addToSet: { uniqueSupporters: userId },
        $set: { updatedAt: new Date() },
      },
      { new: true }
    );

    // Recalculate priority
    updated.priorityScore = calculatePriority(updated);
    await updated.save();

    res.json({
      message: 'Support added successfully',
      issue: {
        id: updated._id,
        title: updated.title,
        supporterCount: updated.uniqueSupporters.length,
        priorityScore: updated.priorityScore,
      },
    });
  } catch (err) {
    console.error('[Issue] SupportIssue error:', err.message);
    res.status(500).json({ error: 'Failed to support issue.' });
  }
}

module.exports = { getIssues, getIssueById, getIssuesForMap, supportIssue };
