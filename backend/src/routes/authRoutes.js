import express from 'express';
import { registerCitizen, login, getProfile } from '../controllers/authController.js';
import { authenticateToken } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/register', registerCitizen);
router.post('/login', login);
router.get('/profile', authenticateToken, getProfile);

export default router;
