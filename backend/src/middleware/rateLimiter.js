import rateLimit from 'express-rate-limit';

// ── Generic API limiter ───────────────────────────────────────────────────────
export const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests, please try again in 15 minutes' },
});

// ── Resume upload — 100 req / 15 min ─────────────────────────────────────────
export const uploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Upload limit reached. Try again in 15 minutes.' },
  keyGenerator: (req) => req.company?._id?.toString() || req.ip,
});

// ── AI Chat — 30 req / min ────────────────────────────────────────────────────
export const chatLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Chat limit reached. Wait a moment.' },
  keyGenerator: (req) => req.company?._id?.toString() || req.ip,
});

// ── Auth — 10 req / 15 min (brute force protection) ──────────────────────────
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many login attempts. Try again in 15 minutes.' },
});