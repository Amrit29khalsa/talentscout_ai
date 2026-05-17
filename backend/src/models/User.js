// backend/src/models/User.js
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema({
  companyId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Company',
    required: true
  },
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: 8,
    select: false
  },
  role: {
    type: String,
    enum: ['admin', 'recruiter', 'viewer'],
    default: 'recruiter'
  },
  avatar: String,
  lastLogin: Date,
  isActive: {
    type: Boolean,
    default: true
  },
  permissions: {
    canShortlist: Boolean,
    canEditJobs: Boolean,
    canInviteUsers: Boolean,
    canViewReports: Boolean
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Hash password before saving
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  
  try {
    const salt = await bcrypt.genSalt(parseInt(process.env.BCRYPT_ROUNDS) || 10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Compare password method
userSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Set default permissions based on role
userSchema.pre('save', function(next) {
  const rolePermissions = {
    admin: { canShortlist: true, canEditJobs: true, canInviteUsers: true, canViewReports: true },
    recruiter: { canShortlist: true, canEditJobs: true, canInviteUsers: false, canViewReports: true },
    viewer: { canShortlist: false, canEditJobs: false, canInviteUsers: false, canViewReports: false }
  };
  
  this.permissions = rolePermissions[this.role];
  next();
});

const User = mongoose.model('User', userSchema);
export default User;