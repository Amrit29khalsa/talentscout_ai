import rateLimit, { ipKeyGenerator } from 'express-rate-limit';

// ── General limiter ───────────────────────────────────────────────────────────
export const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests, try again in 15 minutes' },
});

// ── Upload — 100 req / 15 min ─────────────────────────────────────────────────
export const uploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Upload limit reached. Try again in 15 minutes.' },
  keyGenerator: (req) => {
    // Use company ID if authenticated, else fallback to IP (IPv6 safe)
    return req.company?._id?.toString() || ipKeyGenerator(req);
  },
});

// ── Chat — 30 req / min ───────────────────────────────────────────────────────
export const chatLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Chat limit reached. Wait a moment.' },
  keyGenerator: (req) => {
    return req.company?._id?.toString() || ipKeyGenerator(req);
  },
});

// ── Auth — 10 req / 15 min ────────────────────────────────────────────────────
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many login attempts. Try again in 15 minutes.' },
});