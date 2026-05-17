import ChatHistory from '../models/ChatHistory.js';
import Resume from '../models/Resume.js';
import Job from '../models/Job.js';
import { chatWithCandidates } from '../services/aiService.js';
import crypto from 'crypto';

// POST /api/v1/chat/session/start
export const startSession = async (req, res, next) => {
  try {
    const { jobId } = req.body;
    if (!jobId) { res.status(400); throw new Error('jobId is required'); }

    const sessionId = crypto.randomUUID();

    const session = await ChatHistory.create({
      companyId: req.company._id,
      jobId,
      userId:    req.company._id,
      sessionId,
      messages:  [],
    });

    res.status(201).json({ success: true, sessionId, data: session });
  } catch (error) {
    next(error);
  }
};

// POST /api/v1/chat/query
export const sendQuery = async (req, res, next) => {
  try {
    const { message, jobId, sessionId } = req.body;

    if (!message || !sessionId || !jobId) {
      res.status(400);
      throw new Error('message, jobId and sessionId are required');
    }

    // Get session
    const session = await ChatHistory.findOne({
      sessionId,
      companyId: req.company._id,
    });
    if (!session) { res.status(404); throw new Error('Session not found — start a new session'); }

    // Get job
    const job = await Job.findOne({ _id: jobId, companyId: req.company._id });
    if (!job) { res.status(404); throw new Error('Job not found'); }

    // Get candidates for this job
    const candidates = await Resume.find({
      jobId,
      companyId: req.company._id,
    }).sort({ 'scores.overall': -1 }).limit(15);

    // Save user message
    session.messages.push({ role: 'user', content: message, timestamp: new Date() });

    // Get AI response
    const answer = await chatWithCandidates(message, candidates, job.title);

    // Save assistant response
    session.messages.push({ role: 'assistant', content: answer, timestamp: new Date() });
    await session.save();

    res.json({
      success:   true,
      answer,
      citations: candidates.slice(0, 3).map(c => c._id),
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/v1/chat/history/:jobId
export const getHistory = async (req, res, next) => {
  try {
    const { sessionId } = req.query;
    const filter = { jobId: req.params.jobId, companyId: req.company._id };
    if (sessionId) filter.sessionId = sessionId;

    const session = await ChatHistory.findOne(filter).sort({ createdAt: -1 });
    res.json({ success: true, data: session?.messages || [] });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/v1/chat/clear/:sessionId
export const clearSession = async (req, res, next) => {
  try {
    await ChatHistory.findOneAndDelete({
      sessionId:  req.params.sessionId,
      companyId: req.company._id,
    });
    res.json({ success: true, message: 'Session cleared' });
  } catch (error) {
    next(error);
  }
};