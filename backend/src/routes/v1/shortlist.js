import express          from 'express';
import protect          from '../../middleware/auth.js';
import Resume           from '../../models/Resume.js';
import Shortlist        from '../../models/Shortlist.js';
import Job              from '../../models/Job.js';

const router = express.Router();
router.use(protect);

// ── GET /api/v1/shortlist/ranked/:jobId ──────────────────────────────────────
// All resumes for a job sorted by score, with optional filters

router.get('/ranked/:jobId', async (req, res, next) => {
  try {
    const { minScore = 0, maxScore = 100, status } = req.query;

    // Verify job belongs to this company
    const job = await Job.findOne({ _id: req.params.jobId, companyId: req.company._id });
    if (!job) { res.status(404); throw new Error('Job not found'); }

    const filter = {
      jobId:          req.params.jobId,
      companyId:      req.company._id,
      'scores.overall': { $gte: Number(minScore), $lte: Number(maxScore) },
    };
    if (status) filter.status = status;

    const resumes = await Resume.find(filter)
      .sort({ 'scores.overall': -1 })
      .select('-embedding');

    res.json({ success: true, count: resumes.length, data: resumes });
  } catch (err) { next(err); }
});

// ── POST /api/v1/shortlist/finalize/:jobId ───────────────────────────────────
// Collect all resumes with status "shortlisted" and save as a Shortlist doc

router.post('/finalize/:jobId', async (req, res, next) => {
  try {
    // Verify job belongs to this company
    const job = await Job.findOne({ _id: req.params.jobId, companyId: req.company._id });
    if (!job) { res.status(404); throw new Error('Job not found'); }

    // Find all resumes currently marked shortlisted for this job
    const shortlisted = await Resume.find({
      jobId:     req.params.jobId,
      companyId: req.company._id,
      status:    'shortlisted',
    }).select('-embedding');

    // Upsert the Shortlist document
    const shortlist = await Shortlist.findOneAndUpdate(
      { jobId: req.params.jobId, companyId: req.company._id },
      {
        $set: {
          jobId:         req.params.jobId,
          companyId:     req.company._id,
          hrUserId:      req.company._id,
          finalShortlist: shortlisted.map(r => r._id),
          candidates:     shortlisted.map((r, i) => ({
            resumeId: r._id,
            rank:     i + 1,
            score:    r.scores?.overall || 0,
            notes:    '',
            addedAt:  new Date(),
          })),
        },
      },
      { upsert: true, new: true }
    );

    // Update job analytics
    await Job.findByIdAndUpdate(req.params.jobId, {
      'analytics.shortlisted': shortlisted.length,
    });

    res.json({
      success: true,
      count:   shortlisted.length,
      data:    shortlist,
      message: `Shortlist finalized with ${shortlisted.length} candidate(s)`,
    });
  } catch (err) { next(err); }
});

// ── POST /api/v1/shortlist/score/:jobId ──────────────────────────────────────
// (Re)score all resumes for a job using stored embeddings

router.post('/score/:jobId', async (req, res, next) => {
  try {
    const { default: scoringService }   = await import('../../services/scoringService.js');

    const job = await Job.findOne({ _id: req.params.jobId, companyId: req.company._id });
    if (!job) { res.status(404); throw new Error('Job not found'); }

    const resumes   = await Resume.find({ jobId: req.params.jobId, companyId: req.company._id });
    let processed   = 0;
    let skipped     = 0;

    for (const resume of resumes) {
      const hasEmb = Array.isArray(resume.embedding) && resume.embedding.length === 1536;
      if (!hasEmb) { skipped++; continue; }

      const scores = await scoringService.computeFinalScore(resume, job);
      await Resume.findByIdAndUpdate(resume._id, { scores });
      processed++;
    }

    res.json({ success: true, processed, skipped,
      message: `Scored ${processed} resumes (${skipped} skipped — no embedding)` });
  } catch (err) { next(err); }
});

export default router;