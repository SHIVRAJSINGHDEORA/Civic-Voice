const { calculatePriority, RANKING_WEIGHTS } = require('../src/services/ranking.service');

describe('Priority Ranking Service', () => {
  test('ranking weights should sum to 1.0', () => {
    const sum = Object.values(RANKING_WEIGHTS).reduce((acc, w) => acc + w, 0);
    expect(sum).toBeCloseTo(1.0, 5);
  });

  test('critical verified issue with supporters scores higher than low unverified issue', () => {
    const criticalIssue = {
      uniqueSupporters: ['u1', 'u2', 'u3', 'u4', 'u5'],
      severity: 'critical',
      images: ['img1.jpg', 'img2.jpg'],
      verificationStatus: 'verified',
      createdAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
    };

    const minorIssue = {
      uniqueSupporters: ['u1'],
      severity: 'low',
      images: [],
      verificationStatus: 'unverified',
      createdAt: new Date(),
    };

    const criticalScore = calculatePriority(criticalIssue);
    const minorScore = calculatePriority(minorIssue);

    expect(criticalScore).toBeGreaterThan(minorScore);
    expect(criticalScore).toBeLessThanOrEqual(100);
    expect(minorScore).toBeGreaterThanOrEqual(0);
  });

  test('score is capped at 100 for maximum inputs', () => {
    const maxIssue = {
      uniqueSupporters: Array.from({ length: 50 }, (_, i) => `u${i}`),
      severity: 'critical',
      images: Array.from({ length: 10 }, (_, i) => `img${i}.jpg`),
      verificationStatus: 'verified',
      createdAt: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000),
    };

    expect(calculatePriority(maxIssue)).toBe(100);
  });
});
