import express from 'express';
import {
  uploadSingle, uploadBatch, getResumesByJob,
  getResume, deleteResume, updateResumeStatus,
} from '../../controllers/resumeController.js';
import protect from '../../middleware/auth.js';
import upload from '../../config/multer.js';
import { uploadLimiter } from '../../middleware/rateLimiter.js';

const router = express.Router();
router.use(protect);

// Rate limited upload routes
router.post('/upload-single', uploadLimiter, upload.single('resume'),     uploadSingle);
router.post('/upload-batch',  uploadLimiter, upload.array('resumes', 50), uploadBatch);

router.get('/job/:jobId',      getResumesByJob);
router.get('/:id',             getResume);
router.delete('/:id',          deleteResume);
router.patch('/:id/status',    updateResumeStatus);

export default router;