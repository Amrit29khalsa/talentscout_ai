import jwt      from 'jsonwebtoken';
import bcrypt   from 'bcryptjs';
import Company  from '../models/Company.js';

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

const safeCompany = (c) => ({
  id:        c._id,
  name:      c.name,
  email:     c.email,
  plan:      c.plan,
  settings:  c.settings,
  createdAt: c.createdAt,
});

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/v1/auth/register
// ─────────────────────────────────────────────────────────────────────────────
export const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      res.status(400);
      throw new Error('Name, email and password are required');
    }
    if (name.trim().length < 2) {
      res.status(400);
      throw new Error('Company name must be at least 2 characters');
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400);
      throw new Error('Please enter a valid email address');
    }
    if (password.length < 6) {
      res.status(400);
      throw new Error('Password must be at least 6 characters');
    }

    const exists = await Company.findOne({ email: email.toLowerCase().trim() });
    if (exists) {
      res.status(400);
      throw new Error('Email already registered — please login instead');
    }

    const hashed = await bcrypt.hash(password, 12);

    const company = await Company.create({
      name:     name.trim(),
      email:    email.toLowerCase().trim(),
      password: hashed,
    });

    res.status(201).json({
      success: true,
      token:   signToken(company._id),
      company: safeCompany(company),
      message: `Welcome to TalentScout, ${company.name}!`,
    });
  } catch (err) {
    next(err);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/v1/auth/login
// ─────────────────────────────────────────────────────────────────────────────
export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400);
      throw new Error('Email and password are required');
    }

    const company = await Company.findOne({
      email: email.toLowerCase().trim(),
    }).select('+password');

    if (!company) {
      res.status(401);
      throw new Error('Invalid credentials');
    }

    const isMatch = await bcrypt.compare(password, company.password);
    if (!isMatch) {
      res.status(401);
      throw new Error('Invalid credentials');
    }

    res.json({
      success: true,
      token:   signToken(company._id),
      company: safeCompany(company),
      message: `Welcome back, ${company.name}!`,
    });
  } catch (err) {
    next(err);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/v1/auth/me   (protected)
// ─────────────────────────────────────────────────────────────────────────────
export const getMe = async (req, res, next) => {
  try {
    const company = await Company.findById(req.company._id);
    res.json({ success: true, company: safeCompany(company) });
  } catch (err) {
    next(err);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// PUT /api/v1/auth/update-profile   (protected)
// ─────────────────────────────────────────────────────────────────────────────
export const updateProfile = async (req, res, next) => {
  try {
    const { name, settings } = req.body;
    const update = {};
    if (name)     update.name     = name.trim();
    if (settings) update.settings = { ...req.company.settings, ...settings };

    const company = await Company.findByIdAndUpdate(
      req.company._id,
      { $set: update },
      { new: true, runValidators: true }
    );

    res.json({ success: true, company: safeCompany(company) });
  } catch (err) {
    next(err);
  }
};