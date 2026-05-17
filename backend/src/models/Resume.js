import mongoose from 'mongoose';

const resumeSchema = new mongoose.Schema(
  {
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
    },
    jobId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Job',
      required: true,
    },
    originalFile: {
      url: { type: String, default: '' },
      name: { type: String, default: '' },
      size: { type: Number, default: 0 },
      type: { type: String, default: '' },
    },
    parsedData: {
      fullName: { type: String, default: '' },
      email: { type: String, default: '' },
      phone: { type: String, default: '' },
      skills: { type: [String], default: [] },
      experience: [
        {
          title: String,
          company: String,
          years: Number,
          description: String,
        },
      ],
      education: [
        {
          degree: String,
          institution: String,
          year: Number,
        },
      ],
      totalExperienceYears: { type: Number, default: 0 },
      rawText: { type: String, default: '' },
    },
    embedding: {
      type: [Number],
      default: [],
    },
    scores: {
      overall: { type: Number, default: 0 },
      semanticMatch: { type: Number, default: 0 },
      keywordMatch: { type: Number, default: 0 },
      experienceFit: { type: Number, default: 0 },
      educationFit: { type: Number, default: 0 },
    },
    aiAnalysis: {
      strengths: { type: [String], default: [] },
      gaps: { type: [String], default: [] },
      recommendation: { type: String, default: 'pending' },
      reasoning: { type: String, default: '' },
      interviewQuestions: { type: [String], default: [] },
    },
    biasMetrics: {
      genderNeutral: { type: Number, default: 0 },
      racialNeutral: { type: Number, default: 0 },
      suggestions: { type: [String], default: [] },
    },
    status: {
      type: String,
      enum: ['pending', 'shortlisted', 'rejected', 'interviewing'],
      default: 'pending',
    },
  },
  { timestamps: true }
);

const Resume = mongoose.model('Resume', resumeSchema);
export default Resume;