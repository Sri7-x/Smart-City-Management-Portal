import express from 'express';
import { getSummaryStats, getHeatmapData } from '../controllers/analyticsController.js';
import { authenticateToken } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/summary', authenticateToken, getSummaryStats);
router.get('/heatmap', authenticateToken, getHeatmapData);

export default router;
