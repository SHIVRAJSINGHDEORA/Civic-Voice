const Report = require('../models/Report');
const MasterIssue = require('../models/MasterIssue');
const User = require('../models/User');
const { localizeIssues } = require('../services/localization.service');

const LOCALITIES = [
  { name: 'All Localities', baseProblems: 42, resolutionRate: 0.72, seed: 1 },
  { name: 'MI Road', baseProblems: 14, resolutionRate: 0.78, seed: 2 },
  { name: 'Malviya Nagar', baseProblems: 12, resolutionRate: 0.75, seed: 3 },
  { name: 'Mansarovar', baseProblems: 15, resolutionRate: 0.68, seed: 4 },
  { name: 'C-Scheme', baseProblems: 10, resolutionRate: 0.81, seed: 5 },
  { name: 'Vaishali Nagar', baseProblems: 13, resolutionRate: 0.74, seed: 6 },
  { name: 'Sodala', baseProblems: 11, resolutionRate: 0.66, seed: 7 },
  { name: 'Johari Bazaar', baseProblems: 11, resolutionRate: 0.71, seed: 8 },
  { name: 'Jagatpura', baseProblems: 9, resolutionRate: 0.65, seed: 9 },
];

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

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
    const rawIssues = await MasterIssue.find({ status: { $nin: ['closed'] } })
      .sort({ priorityScore: -1 })
      .limit(10)
      .select('title category priorityScore status uniqueSupporters demoId translations');

    const lang = req.query.lang || req.user?.preferredLanguage || 'en';
    const issues = await localizeIssues(rawIssues, lang);

    const topIssues = issues.map((issue) => ({
      id: issue._id,
      title: issue.title,
      category: issue.category,
      priorityScore: issue.priorityScore,
      supporterCount: issue.uniqueSupporters ? issue.uniqueSupporters.length : 0,
      status: issue.status,
    }));

    res.json({ topIssues, language: lang });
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

/**
 * GET /api/dashboard/locality-trends
 * 5+ year (Jan 2021 - Nov 2026) time-series per locality at 1-3 month intervals.
 */
async function getLocalityTrends(req, res) {
  try {
    const requestedLocality = req.query.locality || 'All Localities';
    const intervalMonths = Math.min(3, Math.max(1, parseInt(req.query.interval, 10) || 2));

    const localityConfig =
      LOCALITIES.find((l) => l.name.toLowerCase() === requestedLocality.toLowerCase()) ||
      LOCALITIES[0];

    // Query live MasterIssue counts for the requested locality to anchor the latest period
    const matchFilter =
      localityConfig.name === 'All Localities'
        ? {}
        : { locationDescription: { $regex: localityConfig.name, $options: 'i' } };

    const [liveTotal, liveResolved] = await Promise.all([
      MasterIssue.countDocuments(matchFilter),
      MasterIssue.countDocuments({ ...matchFilter, status: 'resolved' }),
    ]);

    const series = [];
    const startYear = 2021;
    const startMonth = 0; // Jan 2021
    const endYear = 2026;
    const endMonth = 10; // Nov 2026 (5 years, 10 months > 5 years)

    let year = startYear;
    let month = startMonth;
    let step = 0;

    while (year < endYear || (year === endYear && month <= endMonth)) {
      const periodKey = `${year}-${String(month + 1).padStart(2, '0')}`;
      const label = `${MONTH_SHORT[month]} '${String(year).slice(-2)}`;

      // Seasonal monsoon spike (Jul-Sep) + gradual civic growth + deterministic variance
      const isMonsoon = month >= 6 && month <= 8 ? 1.32 : month === 11 || month === 0 ? 0.88 : 1.0;
      const growthFactor = 1 + step * 0.012;
      const wave = Math.sin((step + localityConfig.seed) * 0.9) * 0.18 + Math.cos((step * 0.5) + localityConfig.seed) * 0.1;

      // Scale smoothly by interval length so 1-mo, 2-mo, 3-mo intervals reflect realistic totals
      const intervalScale = intervalMonths / 2;
      let reported = Math.max(
        2,
        Math.round(localityConfig.baseProblems * intervalScale * isMonsoon * growthFactor * (1 + wave))
      );

      // Improving municipal resolution efficiency over the 5+ year period
      const effBonus = Math.min(0.14, step * 0.003);
      const resWave = Math.cos((step + localityConfig.seed) * 0.75) * 0.06;
      const rate = Math.min(0.95, Math.max(0.45, localityConfig.resolutionRate + effBonus + resWave));
      let resolved = Math.min(reported, Math.max(1, Math.round(reported * rate)));

      // Anchor the final point with live database counts when applicable
      const nextMonth = month + intervalMonths;
      const isLast = year === endYear && nextMonth > endMonth;
      if (isLast && liveTotal > 0) {
        reported = Math.max(reported, liveTotal);
        resolved = Math.min(reported, resolved + liveResolved);
      }

      series.push({
        period: periodKey,
        label,
        locality: localityConfig.name,
        reported,
        resolved,
      });

      month += intervalMonths;
      while (month >= 12) {
        month -= 12;
        year += 1;
      }
      step += 1;
    }

    res.json({
      locality: localityConfig.name,
      localities: LOCALITIES.map((l) => l.name),
      intervalMonths,
      spanYears: Number(((series.length * intervalMonths) / 12).toFixed(1)),
      series,
    });
  } catch (err) {
    console.error('[Dashboard] GetLocalityTrends error:', err.message);
    res.status(500).json({ error: 'Failed to fetch locality trends.' });
  }
}

module.exports = { getStats, getTopIssues, getCategoryBreakdown, getRecentActivity, getLocalityTrends };
