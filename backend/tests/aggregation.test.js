const {
  jaccardSimilarity,
  haversineDistance,
  areCategoriesRelated,
  timeRelevanceScore,
} = require('../src/services/aggregation.service');

describe('Issue Aggregation Helpers', () => {
  test('haversineDistance returns ~0 for identical coordinates', () => {
    const dist = haversineDistance([75.7873, 26.9124], [75.7873, 26.9124]);
    expect(dist).toBeCloseTo(0, 2);
  });

  test('haversineDistance measures ~111m for 0.001 degree latitude difference', () => {
    const dist = haversineDistance([75.7873, 26.9124], [75.7873, 26.9134]);
    expect(dist).toBeGreaterThan(90);
    expect(dist).toBeLessThan(130);
  });

  test('jaccardSimilarity computes overlap accurately', () => {
    const sim = jaccardSimilarity(['pothole', 'road', 'market'], ['pothole', 'road', 'traffic']);
    // intersection: 2 (pothole, road), union: 4 (pothole, road, market, traffic)
    expect(sim).toBeCloseTo(0.5, 5);
  });

  test('jaccardSimilarity handles empty arrays', () => {
    expect(jaccardSimilarity([], ['pothole'])).toBe(0);
    expect(jaccardSimilarity([], [])).toBe(0);
  });

  test('areCategoriesRelated identifies identical and related categories', () => {
    expect(areCategoriesRelated('road-infrastructure', 'road-infrastructure')).toBe(true);
    expect(areCategoriesRelated('road-infrastructure', 'traffic')).toBe(true);
    expect(areCategoriesRelated('water-supply', 'drainage')).toBe(true);
    expect(areCategoriesRelated('garbage', 'electricity')).toBe(false);
  });

  test('timeRelevanceScore decays for older issues', () => {
    const recent = timeRelevanceScore(new Date());
    const older = timeRelevanceScore(new Date(Date.now() - 20 * 24 * 60 * 60 * 1000));
    const veryOld = timeRelevanceScore(new Date(Date.now() - 45 * 24 * 60 * 60 * 1000));

    expect(recent).toBe(1.0);
    expect(older).toBeLessThan(1.0);
    expect(older).toBeGreaterThan(0.5);
    expect(veryOld).toBe(0.3);
  });
});
