import express from 'express';
import { startSession, sendQuery, getHistory, clearSession } from '../../controllers/chatController.js';
import protect from '../../middleware/auth.js';
import { chatLimiter } from '../../middleware/rateLimiter.js';

const router = express.Router();
router.use(protect);

router.post('/session/start',      startSession);
router.post('/query',   chatLimiter, sendQuery);   // 30/min
router.get('/history/:jobId',      getHistory);
router.delete('/clear/:sessionId', clearSession);

export default router;