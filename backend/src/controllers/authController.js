import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import Company from '../models/Company.js';

// ── Password helpers ──────────────────────────────────────────────────────────
const hashPassword = (password) => {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
};

const verifyPassword = (password, stored) => {
  try {
    const [salt, hash] = stored.split(':');
    if (!salt || !hash) return false;
    const hashVerify = crypto.scryptSync(password, salt, 64).toString('hex');
    return crypto.timingSafeEqual(
      Buffer.from(hash, 'hex'),
      Buffer.from(hashVerify, 'hex')
    );
  } catch {
    return false;
  }
};

const generateToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

const sendTokenResponse = (company, statusCode, res) => {
  const token = generateToken(company._id);
  res.status(statusCode).json({
    success: true,
    token,
    company: {
      id:    company._id,
      name:  company.name,
      email: company.email,
      plan:  company.plan,
    },
  });
};

// ── Register ──────────────────────────────────────────────────────────────────
export const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    const existing = await Company.findOne({ email: email.toLowerCase() });
    if (existing) {
      res.status(400);
      throw new Error('Email already registered');
    }

    const company = await Company.create({
      name:     name.trim(),
      email:    email.toLowerCase().trim(),
      password: hashPassword(password),
    });

    sendTokenResponse(company, 201, res);
  } catch (error) {
    next(error);
  }
};

// ── Login ─────────────────────────────────────────────────────────────────────
export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const company = await Company.findOne({
      email: email.toLowerCase().trim(),
    }).select('+password');

    if (!company) {
      res.status(401);
      throw new Error('Invalid credentials');
    }

    const isMatch = verifyPassword(password, company.password);
    if (!isMatch) {
      res.status(401);
      throw new Error('Invalid credentials');
    }

    sendTokenResponse(company, 200, res);
  } catch (error) {
    next(error);
  }
};

// ── Get Me ────────────────────────────────────────────────────────────────────
export const getMe = async (req, res, next) => {
  try {
    const company = await Company.findById(req.company._id);
    res.json({
      success: true,
      data: {
        id:        company._id,
        name:      company.name,
        email:     company.email,
        plan:      company.plan,
        settings:  company.settings,
        createdAt: company.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ── Update Profile ────────────────────────────────────────────────────────────
export const updateProfile = async (req, res, next) => {
  try {
    const { name, settings } = req.body;
    const updates = {};
    if (name)     updates.name     = name.trim();
    if (settings) updates.settings = { ...req.company.settings, ...settings };

    const company = await Company.findByIdAndUpdate(
      req.company._id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    res.json({
      success: true,
      data: {
        id:    company._id,
        name:  company.name,
        email: company.email,
        plan:  company.plan,
      },
    });
  } catch (error) {
    next(error);
  }
};