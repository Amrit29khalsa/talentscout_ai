import mongoose from 'mongoose';

const companySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: 6,
      select: false,
    },
    plan: {
      type: String,
      enum: ['free', 'pro', 'enterprise'],
      default: 'free',
    },
    settings: {
      aiModel: {
        type: String,
        enum: ['gpt-4o', 'gpt-4-turbo-preview'],
        default: 'gpt-4-turbo-preview',
      },
      biasDetection: { type: Boolean, default: false },
      autoShortlist: { type: Boolean, default: false },
    },
  },
  { timestamps: true }
);

const Company = mongoose.model('Company', companySchema);
export default Company;