import mongoose from 'mongoose';

const shortlistSchema = new mongoose.Schema(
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
    hrUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
    },
    candidates: [
      {
        resumeId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'Resume',
        },
        rank: { type: Number, default: 0 },
        score: { type: Number, default: 0 },
        notes: { type: String, default: '' },
        addedAt: { type: Date, default: Date.now },
      },
    ],
    finalShortlist: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Resume',
      },
    ],
  },
  { timestamps: true }
);

const Shortlist = mongoose.model('Shortlist', shortlistSchema);
export default Shortlist;