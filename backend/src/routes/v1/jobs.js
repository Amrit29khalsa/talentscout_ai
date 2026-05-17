import express from 'express';
import {
  createJob,
  getJobs,
  getJob,
  updateJob,
  deleteJob,
  duplicateJob,
} from '../../controllers/jobController.js';
import protect from '../../middleware/auth.js';

const router = express.Router();

router.use(protect); // All job routes require auth

router.route('/').post(createJob).get(getJobs);
router.route('/:id').get(getJob).put(updateJob).delete(deleteJob);
router.post('/:id/duplicate', duplicateJob);

export default router;