const MasterIssue = require('../models/MasterIssue');

/**
 * Ranking weights — can be adjusted at runtime.
 */
const RANKING_WEIGHTS = {
  supporters: 0.30,
  severity: 0.25,
  evidence: 0.15,
  age: 0.15,
  verification: 0.15,
};

/**
 * Severity numeric values.
 */
const SEVERITY_VALUES = {
  critical: 100,
  high: 75,
  medium: 50,
  low: 25,
};

/**
 * Verification numeric values.
 */
const VERIFICATION_VALUES = {
  verified: 100,
  unverified: 50,
  rejected: 0,
};

/**
 * Calculate priority score for a master issue.
 * @param {Object} masterIssue - MasterIssue document (or plain object with required fields)
 * @returns {number} Priority score (0-100)
 */
function calculatePriority(masterIssue) {
  // Supporter score: min(supporters/20, 1) * 100 * weight
  const supporterCount = masterIssue.uniqueSupporters
    ? masterIssue.uniqueSupporters.length
    : 0;
  const supporterScore = Math.min(supporterCount / 20, 1.0) * 100 * RANKING_WEIGHTS.supporters;

  // Severity score
  const sevVal = SEVERITY_VALUES[masterIssue.severity] || SEVERITY_VALUES.medium;
  const severityScore = sevVal * RANKING_WEIGHTS.severity;

  // Evidence score: min(images/5, 1) * 100 * weight
  const imageCount = masterIssue.images ? masterIssue.images.length : 0;
  const evidenceScore = Math.min(imageCount / 5, 1.0) * 100 * RANKING_WEIGHTS.evidence;

  // Age score: older unresolved = higher priority, capped at 30 days
  const daysSinceCreation = (Date.now() - new Date(masterIssue.createdAt).getTime()) / (1000 * 60 * 60 * 24);
  const ageScore = Math.min(daysSinceCreation / 30, 1.0) * 100 * RANKING_WEIGHTS.age;

  // Verification bonus
  const verifVal = VERIFICATION_VALUES[masterIssue.verificationStatus] || VERIFICATION_VALUES.unverified;
  const verificationScore = verifVal * RANKING_WEIGHTS.verification;

  const total = supporterScore + severityScore + evidenceScore + ageScore + verificationScore;
  return Math.round(total * 10) / 10; // Round to 1 decimal
}

/**
 * Recalculate priority scores for all non-resolved/closed master issues.
 */
async function recalculateAllPriorities() {
  const issues = await MasterIssue.find({
    status: { $nin: ['resolved', 'closed'] },
  });

  let updated = 0;
  for (const issue of issues) {
    const newScore = calculatePriority(issue);
    if (issue.priorityScore !== newScore) {
      issue.priorityScore = newScore;
      await issue.save();
      updated++;
    }
  }

  console.log(`[Ranking] Recalculated priorities for ${updated}/${issues.length} issues`);
  return { total: issues.length, updated };
}

module.exports = { calculatePriority, recalculateAllPriorities, RANKING_WEIGHTS };
