// src/routes/analysis.routes.js
import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';
import {
  createAnalysis,
  listAnalyses,
  getAnalysis,
  deleteAnalysis,
} from '../controllers/analysis.controller.js';

const router = Router();

router.use(protect); // all analysis routes require login

router.post('/', upload.single('resume'), createAnalysis);
router.get('/', listAnalyses);
router.get('/:id', getAnalysis);
router.delete('/:id', deleteAnalysis);

export default router;