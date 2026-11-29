const Report = require('../models/Report');
const MasterIssue = require('../models/MasterIssue');
const User = require('../models/User');

/**
 * GET /api/dashboard/stats
 * Overall platform statistics.
 */
async function getStats(req, res) {
  try {
    const [totalReports, totalMasterIssues, pendingIssues, resolvedIssues, totalCitizens] =
      await Promise.all([
        Report.countDocuments(),
        MasterIssue.countDocuments(),
        MasterIssue.countDocuments({ status: { $nin: ['resolved', 'closed'] } }),
        MasterIssue.countDocuments({ status: 'resolved' }),
        User.countDocuments({ role: 'citizen' }),
      ]);

    // Count total images across all reports
    const imageAgg = await Report.aggregate([
      { $project: { imageCount: { $size: { $ifNull: ['$images', []] } } } },
      { $group: { _id: null, totalImages: { $sum: '$imageCount' } } },
    ]);
    const totalImages = imageAgg.length > 0 ? imageAgg[0].totalImages : 0;

    res.json({
      totalReports,
      totalMasterIssues,
      pendingIssues,
      resolvedIssues,
      totalCitizens,
      totalImages,
    });
  } catch (err) {
    console.error('[Dashboard] GetStats error:', err.message);
    res.status(500).json({ error: 'Failed to fetch statistics.' });
  }
}

/**
 * GET /api/dashboard/top-issues
 * Top 10 issues by priority score.
 */
async function getTopIssues(req, res) {
  try {
    const issues = await MasterIssue.find({ status: { $nin: ['closed'] } })
      .sort({ priorityScore: -1 })
      .limit(10)
      .select('title category priorityScore status uniqueSupporters');

    const topIssues = issues.map((issue) => ({
      id: issue._id,
      title: issue.title,
      category: issue.category,
      priorityScore: issue.priorityScore,
      supporterCount: issue.uniqueSupporters ? issue.uniqueSupporters.length : 0,
      status: issue.status,
    }));

    res.json({ topIssues });
  } catch (err) {
    console.error('[Dashboard] GetTopIssues error:', err.message);
    res.status(500).json({ error: 'Failed to fetch top issues.' });
  }
}

/**
 * GET /api/dashboard/categories
 * Breakdown of issues by category.
 */
async function getCategoryBreakdown(req, res) {
  try {
    const breakdown = await MasterIssue.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);

    const total = breakdown.reduce((sum, item) => sum + item.count, 0);

    const categories = breakdown.map((item) => ({
      category: item._id,
      count: item.count,
      percentage: total > 0 ? Math.round((item.count / total) * 1000) / 10 : 0,
    }));

    res.json({ categories, total });
  } catch (err) {
    console.error('[Dashboard] GetCategoryBreakdown error:', err.message);
    res.status(500).json({ error: 'Failed to fetch category breakdown.' });
  }
}

/**
 * GET /api/dashboard/recent
 * Last 20 reports with user info.
 */
async function getRecentActivity(req, res) {
  try {
    const reports = await Report.find()
      .sort({ createdAt: -1 })
      .limit(20)
      .populate('userId', 'name')
      .select('description category createdAt userId severity');

    const activity = reports.map((r) => ({
      id: r._id,
      description: r.description,
      category: r.category,
      severity: r.severity,
      userName: r.userId ? r.userId.name : 'Unknown',
      createdAt: r.createdAt,
    }));

    res.json({ activity });
  } catch (err) {
    console.error('[Dashboard] GetRecentActivity error:', err.message);
    res.status(500).json({ error: 'Failed to fetch recent activity.' });
  }
}

module.exports = { getStats, getTopIssues, getCategoryBreakdown, getRecentActivity };
