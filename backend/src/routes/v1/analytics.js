import express from 'express';
import { exportCSV, getShortlistMetrics } from '../../controllers/analyticsController.js';
import protect from '../../middleware/auth.js';

const router = express.Router();
router.use(protect);

router.get('/export-csv/:jobId',           exportCSV);
router.get('/shortlist-metrics/:companyId', getShortlistMetrics);

export default router;