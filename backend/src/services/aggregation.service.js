const MasterIssue = require('../models/MasterIssue');
const Report = require('../models/Report');
const config = require('../config/env');

// Related category pairs for partial matching
const RELATED_CATEGORIES = [
  ['road-infrastructure', 'traffic'],
  ['water-supply', 'drainage'],
  ['electricity', 'street-lighting'],
  ['garbage', 'drainage'],
  ['public-safety', 'road-infrastructure'],
];

/**
 * Check if two categories are related.
 */
function areCategoriesRelated(cat1, cat2) {
  if (cat1 === cat2) return true;
  return RELATED_CATEGORIES.some(
    ([a, b]) => (a === cat1 && b === cat2) || (a === cat2 && b === cat1)
  );
}

/**
 * Compute Jaccard similarity between two arrays of strings.
 */
function jaccardSimilarity(arr1, arr2) {
  if (!arr1.length || !arr2.length) return 0;
  const set1 = new Set(arr1.map((s) => s.toLowerCase()));
  const set2 = new Set(arr2.map((s) => s.toLowerCase()));
  const intersection = new Set([...set1].filter((x) => set2.has(x)));
  const union = new Set([...set1, ...set2]);
  return union.size === 0 ? 0 : intersection.size / union.size;
}

/**
 * Calculate distance in meters between two [lng, lat] coordinate pairs.
 * Uses the Haversine formula.
 */
function haversineDistance(coord1, coord2) {
  const R = 6371000; // Earth radius in meters
  const toRad = (deg) => (deg * Math.PI) / 180;

  const lat1 = toRad(coord1[1]);
  const lat2 = toRad(coord2[1]);
  const dLat = toRad(coord2[1] - coord1[1]);
  const dLng = toRad(coord2[0] - coord1[0]);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
}

/**
 * Compute time relevance score.
 * Issues within 7 days → 1.0, decay to 0.5 over 30 days, then 0.3.
 */
function timeRelevanceScore(issueCreatedAt) {
  const daysSinceCreation = (Date.now() - new Date(issueCreatedAt).getTime()) / (1000 * 60 * 60 * 24);
  if (daysSinceCreation <= 7) return 1.0;
  if (daysSinceCreation <= 30) {
    // Linear decay from 1.0 to 0.5 over days 7-30
    return 1.0 - ((daysSinceCreation - 7) / 23) * 0.5;
  }
  return 0.3;
}

/**
 * Find a matching MasterIssue for a given report.
 * @param {Object} report - The report with location, category, keywords, description
 * @returns {Promise<{match: Object|null, confidence: number, isAutoMerge: boolean}>}
 */
async function findMatchingIssue(report) {
  const maxRadius = config.AGGREGATION_RADIUS_METERS;
  const threshold = config.SIMILARITY_THRESHOLD;

  try {
    // Find nearby non-resolved/closed master issues
    const nearbyIssues = await MasterIssue.find({
      location: {
        $nearSphere: {
          $geometry: {
            type: 'Point',
            coordinates: report.location.coordinates,
          },
          $maxDistance: maxRadius,
        },
      },
      status: { $nin: ['resolved', 'closed'] },
    }).populate({
      path: 'reports',
      select: 'keywords description',
    });

    if (!nearbyIssues.length) {
      return { match: null, confidence: 0, isAutoMerge: false };
    }

    let bestMatch = null;
    let bestScore = 0;

    for (const issue of nearbyIssues) {
      // 1. Geographic proximity score
      const distance = haversineDistance(report.location.coordinates, issue.location.coordinates);
      const geoScore = Math.max(0, 1 - distance / maxRadius);

      // 2. Category match score
      let categoryScore = 0;
      if (report.category === issue.category) {
        categoryScore = 1.0;
      } else if (areCategoriesRelated(report.category, issue.category)) {
        categoryScore = 0.3;
      }

      // 3. Text similarity score (Jaccard on keywords + description words)
      const issueKeywords = [];
      if (issue.reports && issue.reports.length) {
        for (const r of issue.reports) {
          if (r.keywords) issueKeywords.push(...r.keywords);
        }
      }
      // Also extract key nouns from issue description
      const issueDescWords = (issue.description || '')
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, '')
        .split(/\s+/)
        .filter((w) => w.length > 3);
      const reportDescWords = (report.description || '')
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, '')
        .split(/\s+/)
        .filter((w) => w.length > 3);

      const combinedIssueWords = [...new Set([...issueKeywords, ...issueDescWords])];
      const combinedReportWords = [...new Set([...(report.keywords || []), ...reportDescWords])];

      const textScore = jaccardSimilarity(combinedReportWords, combinedIssueWords);

      // 4. Time relevance score
      const timeScore = timeRelevanceScore(issue.createdAt);

      // Weighted score
      const totalScore = 0.35 * geoScore + 0.25 * categoryScore + 0.30 * textScore + 0.10 * timeScore;

      if (totalScore > bestScore) {
        bestScore = totalScore;
        bestMatch = issue;
      }
    }

    if (bestScore >= threshold) {
      return { match: bestMatch, confidence: bestScore, isAutoMerge: true };
    } else if (bestScore >= 0.4) {
      return { match: bestMatch, confidence: bestScore, isAutoMerge: false };
    }

    return { match: null, confidence: bestScore, isAutoMerge: false };
  } catch (err) {
    console.error('[Aggregation] Error finding matching issue:', err.message);
    return { match: null, confidence: 0, isAutoMerge: false };
  }
}

/**
 * Add a report to an existing master issue.
 * Uses atomic operations for thread safety.
 */
async function addReportToIssue(masterIssueId, report) {
  const severityOrder = { low: 0, medium: 1, high: 2, critical: 3 };

  const issue = await MasterIssue.findById(masterIssueId);
  if (!issue) {
    throw new Error('Master issue not found');
  }

  // Add report and supporter atomically
  const updateOps = {
    $addToSet: {
      reports: report._id,
      uniqueSupporters: report.userId,
    },
    $set: { updatedAt: new Date() },
  };

  // Add images if the report has any
  if (report.images && report.images.length) {
    updateOps.$push = { images: { $each: report.images } };
  }

  // Upgrade severity if report's is higher
  if (severityOrder[report.severity] > severityOrder[issue.severity]) {
    updateOps.$set.severity = report.severity;
  }

  const updated = await MasterIssue.findByIdAndUpdate(masterIssueId, updateOps, { new: true });

  // Update the report's masterIssueId
  await Report.findByIdAndUpdate(report._id, { masterIssueId });

  return updated;
}

/**
 * Create a new MasterIssue from a report.
 */
async function createMasterIssue(report, extractedInfo = {}) {
  const masterIssue = new MasterIssue({
    title: extractedInfo.title || report.description.substring(0, 80),
    description: extractedInfo.description || report.description,
    category: report.category,
    location: report.location,
    locationDescription: report.locationDescription || extractedInfo.locationDescription || '',
    reports: [report._id],
    uniqueSupporters: [report.userId],
    severity: report.severity,
    images: report.images || [],
  });

  await masterIssue.save();

  // Link report to master issue
  await Report.findByIdAndUpdate(report._id, { masterIssueId: masterIssue._id });

  return masterIssue;
}

module.exports = {
  findMatchingIssue,
  addReportToIssue,
  createMasterIssue,
  // Exported for testing
  jaccardSimilarity,
  haversineDistance,
  areCategoriesRelated,
  timeRelevanceScore,
};
