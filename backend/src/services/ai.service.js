const axios = require('axios');
const config = require('../config/env');

// Keyword-to-category mapping for fallback extraction
const CATEGORY_KEYWORDS = {
  'road-infrastructure': ['pothole', 'road', 'crack', 'pavement', 'asphalt', 'highway', 'bridge', 'footpath', 'sidewalk', 'divider', 'speed-breaker', 'speedbreaker'],
  'water-supply': ['water', 'leak', 'pipe', 'pipeline', 'tap', 'supply', 'tanker', 'boring', 'borewell'],
  'garbage': ['garbage', 'trash', 'waste', 'dump', 'litter', 'rubbish', 'debris', 'sanitation', 'dustbin', 'bin'],
  'street-lighting': ['light', 'lamp', 'pole', 'streetlight', 'bulb', 'dark', 'lighting', 'illumination'],
  'drainage': ['drain', 'sewer', 'flood', 'waterlogging', 'waterlog', 'clog', 'blocked', 'overflow', 'sewage', 'nala'],
  'electricity': ['wire', 'electric', 'power', 'voltage', 'transformer', 'outage', 'blackout', 'electrocution', 'current', 'cable'],
  'traffic': ['traffic', 'signal', 'jam', 'congestion', 'intersection', 'crossing', 'zebra', 'parking', 'vehicle'],
  'public-safety': ['safety', 'danger', 'hazard', 'accident', 'railing', 'guard', 'barrier', 'risk', 'threat', 'unsafe'],
  'public-property': ['bench', 'park', 'fountain', 'playground', 'garden', 'public', 'property', 'monument', 'statue', 'fence'],
};

// Severity keyword mapping
const SEVERITY_KEYWORDS = {
  critical: ['danger', 'emergency', 'collapse', 'electrocution', 'death', 'fatal', 'immediate', 'urgent', 'life-threatening', 'exposed', 'high-voltage'],
  high: ['broken', 'damaged', 'large', 'major', 'severe', 'serious', 'multiple', 'significant', 'dangerous', 'hazardous'],
  medium: ['moderate', 'noticeable', 'inconvenient', 'uncomfortable', 'ongoing', 'recurring'],
  low: ['minor', 'small', 'cosmetic', 'slight', 'negligible', 'aesthetic'],
};

// Common stop words to filter out
const STOP_WORDS = new Set([
  'the', 'a', 'an', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
  'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could',
  'should', 'may', 'might', 'shall', 'can', 'to', 'of', 'in', 'for',
  'on', 'with', 'at', 'by', 'from', 'as', 'into', 'through', 'during',
  'before', 'after', 'above', 'below', 'between', 'and', 'but', 'or',
  'nor', 'not', 'so', 'yet', 'both', 'either', 'neither', 'each',
  'every', 'all', 'any', 'few', 'more', 'most', 'other', 'some',
  'such', 'no', 'only', 'own', 'same', 'than', 'too', 'very',
  'just', 'because', 'if', 'when', 'where', 'how', 'what', 'which',
  'who', 'whom', 'this', 'that', 'these', 'those', 'i', 'me', 'my',
  'we', 'our', 'you', 'your', 'he', 'him', 'his', 'she', 'her',
  'it', 'its', 'they', 'them', 'their', 'there', 'here',
]);

/**
 * Check if AI API is available.
 */
function isAIAvailable() {
  return !!(config.AI_API_KEY);
}

/**
 * Extract issue information from a description using AI or fallback.
 * @param {string} description - The report description
 * @param {string} language - Language code
 * @returns {Promise<Object>} Extracted issue info
 */
async function extractIssueInfo(description, language = 'en') {
  if (isAIAvailable()) {
    try {
      return await aiExtract(description, language);
    } catch (err) {
      console.error('[AI] AI extraction failed, falling back to keyword extraction:', err.message);
      return fallbackExtract(description);
    }
  }
  return fallbackExtract(description);
}

/**
 * AI-based extraction using Gemini or OpenAI.
 */
async function aiExtract(description, language) {
  const prompt = `You are a civic issue classification system. Analyze the following citizen report and extract structured information.

Report: "${description}"
Language: ${language}

Respond ONLY with valid JSON (no markdown, no code fences):
{
  "category": one of ["road-infrastructure", "water-supply", "drainage", "electricity", "garbage", "public-safety", "street-lighting", "traffic", "public-property", "other"],
  "title": "a concise title for this issue (max 80 chars)",
  "description": "a clear, formal description of the issue",
  "severity": one of ["low", "medium", "high", "critical"],
  "keywords": ["array", "of", "relevant", "keywords"],
  "locationDescription": "extracted location description if mentioned, or empty string"
}`;

  let response;

  if (config.AI_PROVIDER === 'openai') {
    response = await axios.post(
      'https://api.openai.com/v1/chat/completions',
      {
        model: 'gpt-3.5-turbo',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.3,
        max_tokens: 500,
      },
      {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${config.AI_API_KEY}`,
        },
        timeout: 30000,
      }
    );

    const content = response.data.choices[0].message.content;
    const parsed = JSON.parse(content);
    return { ...parsed, aiProcessed: true };
  }

  // Default: Gemini
  response = await axios.post(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${config.AI_API_KEY}`,
    {
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.3,
        maxOutputTokens: 500,
      },
    },
    {
      headers: { 'Content-Type': 'application/json' },
      timeout: 30000,
    }
  );

  const text = response.data.candidates[0].content.parts[0].text;
  // Strip any markdown code fences if present
  const jsonStr = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
  const parsed = JSON.parse(jsonStr);
  return { ...parsed, aiProcessed: true };
}

/**
 * Fallback keyword-based extraction.
 */
function fallbackExtract(description) {
  const lowerDesc = description.toLowerCase();
  const words = lowerDesc
    .replace(/[^a-z0-9\s-]/g, '')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w));

  // Determine category by keyword matching
  let bestCategory = 'other';
  let bestCategoryScore = 0;

  for (const [category, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    let score = 0;
    for (const keyword of keywords) {
      if (lowerDesc.includes(keyword)) {
        score += 1;
      }
    }
    if (score > bestCategoryScore) {
      bestCategoryScore = score;
      bestCategory = category;
    }
  }

  // Determine severity
  let severity = 'medium';
  for (const [sev, keywords] of Object.entries(SEVERITY_KEYWORDS)) {
    for (const keyword of keywords) {
      if (lowerDesc.includes(keyword)) {
        severity = sev;
        break;
      }
    }
    if (severity !== 'medium') break;
  }

  // Generate title from first 50 chars
  const title = description.length > 50
    ? description.substring(0, 50).trim() + '...'
    : description.trim();

  // Extract keywords
  const uniqueWords = [...new Set(words)];
  const keywords = uniqueWords.slice(0, 10);

  return {
    category: bestCategory,
    title,
    description,
    severity,
    keywords,
    locationDescription: '',
    aiProcessed: false,
  };
}

module.exports = { extractIssueInfo, isAIAvailable };
