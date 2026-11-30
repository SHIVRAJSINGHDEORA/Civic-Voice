const jwt = require('jsonwebtoken');
const User = require('../models/User');
const config = require('../config/env');

/**
 * Generate JWT token.
 */
function generateToken(user) {
  return jwt.sign(
    { userId: user._id, role: user.role },
    config.JWT_SECRET,
    { expiresIn: config.JWT_EXPIRES_IN }
  );
}

/**
 * Set token cookie on response.
 */
function setTokenCookie(res, token) {
  const isHttps = config.FRONTEND_URL.startsWith('https://');
  res.cookie('token', token, {
    httpOnly: true,
    secure: isHttps,
    sameSite: isHttps ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  });
}

const SUPPORTED_LANGUAGES = ['en', 'hi', 'mr', 'ta', 'te', 'bn', 'kn', 'gu'];

/**
 * Format user object consistently for auth responses.
 */
function formatUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    preferredLanguage: user.preferredLanguage || 'en',
    createdAt: user.createdAt,
  };
}

/**
 * POST /api/auth/register
 */
async function register(req, res) {
  try {
    const { name, email, password, role, preferredLanguage } = req.body;

    // Check if user already exists
    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(400).json({ error: 'Email already registered.' });
    }

    const lang = SUPPORTED_LANGUAGES.includes(preferredLanguage) ? preferredLanguage : 'en';

    const user = new User({
      name,
      email,
      password,
      role: role === 'admin' ? 'admin' : 'citizen',
      preferredLanguage: lang,
    });
    await user.save();

    const token = generateToken(user);
    setTokenCookie(res, token);

    res.status(201).json({
      message: 'Registration successful',
      token,
      user: formatUser(user),
    });
  } catch (err) {
    console.error('[Auth] Register error:', err.message);
    res.status(500).json({ error: 'Registration failed. Please try again.' });
  }
}

/**
 * POST /api/auth/login
 */
async function login(req, res) {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const token = generateToken(user);
    setTokenCookie(res, token);

    res.json({
      message: 'Login successful',
      token,
      user: formatUser(user),
    });
  } catch (err) {
    console.error('[Auth] Login error:', err.message);
    res.status(500).json({ error: 'Login failed. Please try again.' });
  }
}

/**
 * GET /api/auth/me
 */
async function getMe(req, res) {
  try {
    res.json({
      user: formatUser(req.user),
    });
  } catch (err) {
    console.error('[Auth] GetMe error:', err.message);
    res.status(500).json({ error: 'Failed to fetch user data.' });
  }
}

/**
 * PATCH /api/auth/language
 */
async function updateLanguage(req, res) {
  try {
    const { preferredLanguage } = req.body;
    if (!SUPPORTED_LANGUAGES.includes(preferredLanguage)) {
      return res.status(400).json({ error: 'Unsupported language.' });
    }
    const updated = await User.findByIdAndUpdate(
      req.user._id,
      { preferredLanguage },
      { new: true }
    );
    res.json({ user: formatUser(updated) });
  } catch (err) {
    console.error('[Auth] UpdateLanguage error:', err.message);
    res.status(500).json({ error: 'Failed to update preferred language.' });
  }
}

module.exports = { register, login, getMe, updateLanguage };
