import rateLimit, { ipKeyGenerator } from 'express-rate-limit'

// FIX: app.set('trust proxy',1) ke baad ye sahi kaam karega
export const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success:false, message:'Too many requests' },
})

export const uploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success:false, message:'Upload limit reached' },
  keyGenerator: (req) => req.company?._id?.toString() || ipKeyGenerator(req),
})

export const chatLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success:false, message:'Chat limit reached' },
  keyGenerator: (req) => req.company?._id?.toString() || ipKeyGenerator(req),
})

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success:false, message:'Too many attempts' },
})