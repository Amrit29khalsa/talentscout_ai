import Resume from '../models/Resume.js';
import Job from '../models/Job.js';
import { extractTextFromBuffer, parseResumeWithGroq } from '../services/parsingService.js';
import { computeScores } from '../services/scoringService.js';
import { explainScore } from '../services/aiService.js';

// ── Upload single resume — full AI pipeline ───────────────────────────────────
export const uploadSingle = async (req, res, next) => {
  try {
    const { jobId } = req.body;
    if (!jobId)    { res.status(400); throw new Error('jobId is required'); }
    if (!req.file) { res.status(400); throw new Error('No file uploaded'); }

    const job = await Job.findOne({ _id: jobId, companyId: req.company._id });
    if (!job) { res.status(404); throw new Error('Job not found'); }

    // Emit: started
    if (req.io) req.io.emit('resume-progress', { fileName: req.file.originalname, step: 'Extracting text...', percent: 20 });

    // Step 1 — Extract text
    const rawText = await extractTextFromBuffer(req.file.buffer, req.file.mimetype, req.file.originalname);

    // Emit: parsing
    if (req.io) req.io.emit('resume-progress', { fileName: req.file.originalname, step: 'AI parsing resume...', percent: 45 });

    // Step 2 — AI parse
    const parsedData = await parseResumeWithGroq(rawText);
    parsedData.rawText = rawText.substring(0, 2000);

    // Emit: scoring
    if (req.io) req.io.emit('resume-progress', { fileName: req.file.originalname, step: 'Computing scores...', percent: 65 });

    // Step 3 — Score
    const scores = computeScores(parsedData, job);

    // Emit: explaining
    if (req.io) req.io.emit('resume-progress', { fileName: req.file.originalname, step: 'Generating AI analysis...', percent: 82 });

    // Step 4 — AI explain
    const aiAnalysis = await explainScore(parsedData, job, scores);

    // Step 5 — Save
    const resume = await Resume.create({
      companyId: req.company._id,
      jobId,
      originalFile: {
        name: req.file.originalname,
        size: req.file.size,
        type: req.file.mimetype,
        url:  '',
      },
      parsedData,
      scores,
      aiAnalysis,
      status: 'pending',
    });

    // Update job analytics
    const allResumes = await Resume.find({ jobId, companyId: req.company._id });
    const avgScore   = Math.round(
      allResumes.reduce((s, r) => s + (r.scores?.overall || 0), 0) / allResumes.length
    );
    await Job.findByIdAndUpdate(jobId, {
      $inc: { 'analytics.totalResumes': 1 },
      $set: { 'analytics.avgScore': avgScore },
    });

    // Emit: done
    if (req.io) {
      req.io.emit('resume-progress', { fileName: req.file.originalname, step: 'Done!', percent: 100 });
      req.io.emit('resume-uploaded',  { resumeId: resume._id, jobId, fileName: req.file.originalname, score: scores.overall });
    }

    res.status(201).json({
      success: true,
      data:    resume,
      message: `Resume processed — ${scores.overall}% match score`,
    });
  } catch (error) {
    next(error);
  }
};

// ── Upload batch ──────────────────────────────────────────────────────────────
export const uploadBatch = async (req, res, next) => {
  try {
    const { jobId } = req.body;
    if (!jobId)                          { res.status(400); throw new Error('jobId is required'); }
    if (!req.files || !req.files.length) { res.status(400); throw new Error('No files uploaded'); }

    const job = await Job.findOne({ _id: jobId, companyId: req.company._id });
    if (!job) { res.status(404); throw new Error('Job not found'); }

    const created = [];

    for (const file of req.files) {
      try {
        const rawText    = await extractTextFromBuffer(file.buffer, file.mimetype, file.originalname);
        const parsedData = await parseResumeWithGroq(rawText);
        parsedData.rawText = rawText.substring(0, 2000);
        const scores     = computeScores(parsedData, job);
        const aiAnalysis = await explainScore(parsedData, job, scores);

        const resume = await Resume.create({
          companyId: req.company._id,
          jobId,
          originalFile: { name: file.originalname, size: file.size, type: file.mimetype, url: '' },
          parsedData, scores, aiAnalysis,
          status: 'pending',
        });
        created.push(resume);

        if (req.io) req.io.emit('resume-uploaded', { resumeId: resume._id, jobId, fileName: file.originalname, score: scores.overall });
      } catch (fileErr) {
        console.error(`Failed to process ${file.originalname}:`, fileErr.message);
      }
    }

    // Update analytics
    const allResumes = await Resume.find({ jobId, companyId: req.company._id });
    const avgScore   = allResumes.length
      ? Math.round(allResumes.reduce((s, r) => s + (r.scores?.overall || 0), 0) / allResumes.length)
      : 0;
    await Job.findByIdAndUpdate(jobId, {
      $inc: { 'analytics.totalResumes': created.length },
      $set: { 'analytics.avgScore': avgScore },
    });

    res.status(201).json({ success: true, count: created.length, data: created });
  } catch (error) {
    next(error);
  }
};

// ── Get resumes by job ────────────────────────────────────────────────────────
export const getResumesByJob = async (req, res, next) => {
  try {
    const job = await Job.findOne({ _id: req.params.jobId, companyId: req.company._id });
    if (!job) { res.status(404); throw new Error('Job not found'); }

    const filter = { jobId: req.params.jobId, companyId: req.company._id };
    if (req.query.status) filter.status = req.query.status;

    const resumes = await Resume.find(filter).sort({ 'scores.overall': -1, createdAt: -1 });
    res.json({ success: true, count: resumes.length, data: resumes });
  } catch (error) {
    next(error);
  }
};

// ── Get single resume ─────────────────────────────────────────────────────────
export const getResume = async (req, res, next) => {
  try {
    const resume = await Resume.findOne({ _id: req.params.id, companyId: req.company._id });
    if (!resume) { res.status(404); throw new Error('Resume not found'); }
    res.json({ success: true, data: resume });
  } catch (error) {
    next(error);
  }
};

// ── Delete resume ─────────────────────────────────────────────────────────────
export const deleteResume = async (req, res, next) => {
  try {
    const resume = await Resume.findOne({ _id: req.params.id, companyId: req.company._id });
    if (!resume) { res.status(404); throw new Error('Resume not found'); }

    await resume.deleteOne();

    const allResumes = await Resume.find({ jobId: resume.jobId, companyId: req.company._id });
    const avgScore   = allResumes.length
      ? Math.round(allResumes.reduce((s, r) => s + (r.scores?.overall || 0), 0) / allResumes.length)
      : 0;
    await Job.findByIdAndUpdate(resume.jobId, {
      $inc: { 'analytics.totalResumes': -1 },
      $set: { 'analytics.avgScore': avgScore },
    });

    res.json({ success: true, message: 'Resume deleted' });
  } catch (error) {
    next(error);
  }
};

// ── Update status ─────────────────────────────────────────────────────────────
export const updateResumeStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const valid = ['pending', 'shortlisted', 'rejected', 'interviewing'];
    if (!valid.includes(status)) { res.status(400); throw new Error(`Status must be: ${valid.join(', ')}`); }

    const resume = await Resume.findOneAndUpdate(
      { _id: req.params.id, companyId: req.company._id },
      { status },
      { new: true }
    );
    if (!resume) { res.status(404); throw new Error('Resume not found'); }

    const shortlistedCount = await Resume.countDocuments({
      jobId: resume.jobId, companyId: req.company._id, status: 'shortlisted',
    });
    await Job.findByIdAndUpdate(resume.jobId, { $set: { 'analytics.shortlisted': shortlistedCount } });

    if (req.io) req.io.emit(`status-${resume._id}`, { resumeId: resume._id, status });

    res.json({ success: true, data: resume });
  } catch (error) {
    next(error);
  }
};