const MasterIssue = require('../models/MasterIssue');
const { calculatePriority } = require('../services/ranking.service');

const VALID_STATUSES = ['reported', 'acknowledged', 'in-progress', 'resolved', 'closed'];
const VALID_VERIFICATION = ['unverified', 'verified', 'rejected'];

/**
 * GET /api/admin/issues
 * Admin view of issues with more detail.
 */
async function getAdminIssues(req, res) {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const skip = (page - 1) * limit;

    const filter = {};
    if (req.query.category) filter.category = req.query.category;
    if (req.query.status) filter.status = req.query.status;
    if (req.query.severity) filter.severity = req.query.severity;
    if (req.query.verificationStatus) filter.verificationStatus = req.query.verificationStatus;
    if (req.query.search) {
      filter.$or = [
        { title: { $regex: req.query.search, $options: 'i' } },
        { description: { $regex: req.query.search, $options: 'i' } },
      ];
    }

    const [issues, total] = await Promise.all([
      MasterIssue.find(filter)
        .sort({ priorityScore: -1 })
        .skip(skip)
        .limit(limit),
      MasterIssue.countDocuments(filter),
    ]);

    res.json({
      issues,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    console.error('[Admin] GetAdminIssues error:', err.message);
    res.status(500).json({ error: 'Failed to fetch admin issues.' });
  }
}

/**
 * PUT /api/admin/issues/:id/status
 * Update issue status.
 */
async function updateIssueStatus(req, res) {
  try {
    const { status } = req.body;

    if (!status || !VALID_STATUSES.includes(status)) {
      return res.status(400).json({
        error: `Invalid status. Must be one of: ${VALID_STATUSES.join(', ')}`,
      });
    }

    const updateData = { status, updatedAt: new Date() };
    if (status === 'resolved') {
      updateData.resolvedAt = new Date();
    }

    const issue = await MasterIssue.findByIdAndUpdate(
      req.params.id,
      { $set: updateData },
      { new: true }
    );

    if (!issue) {
      return res.status(404).json({ error: 'Issue not found.' });
    }

    res.json({
      message: `Issue status updated to '${status}'`,
      issue,
    });
  } catch (err) {
    console.error('[Admin] UpdateIssueStatus error:', err.message);
    res.status(500).json({ error: 'Failed to update issue status.' });
  }
}

/**
 * PUT /api/admin/issues/:id/verify
 * Update issue verification status.
 */
async function verifyIssue(req, res) {
  try {
    const { verificationStatus } = req.body;

    if (!verificationStatus || !VALID_VERIFICATION.includes(verificationStatus)) {
      return res.status(400).json({
        error: `Invalid verification status. Must be one of: ${VALID_VERIFICATION.join(', ')}`,
      });
    }

    const issue = await MasterIssue.findByIdAndUpdate(
      req.params.id,
      {
        $set: {
          verificationStatus,
          updatedAt: new Date(),
        },
      },
      { new: true }
    );

    if (!issue) {
      return res.status(404).json({ error: 'Issue not found.' });
    }

    // Recalculate priority since verification affects score
    issue.priorityScore = calculatePriority(issue);
    await issue.save();

    res.json({
      message: `Issue verification updated to '${verificationStatus}'`,
      issue,
    });
  } catch (err) {
    console.error('[Admin] VerifyIssue error:', err.message);
    res.status(500).json({ error: 'Failed to verify issue.' });
  }
}

/**
 * GET /api/admin/review
 * Get issues flagged for review.
 */
async function getReviewQueue(req, res) {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const skip = (page - 1) * limit;

    const filter = {
      $or: [
        { needsReview: true },
        {
          createdAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
          verificationStatus: 'unverified',
        },
      ],
    };

    const [issues, total] = await Promise.all([
      MasterIssue.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      MasterIssue.countDocuments(filter),
    ]);

    res.json({
      issues,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    console.error('[Admin] GetReviewQueue error:', err.message);
    res.status(500).json({ error: 'Failed to fetch review queue.' });
  }
}

module.exports = { getAdminIssues, updateIssueStatus, verifyIssue, getReviewQueue };
