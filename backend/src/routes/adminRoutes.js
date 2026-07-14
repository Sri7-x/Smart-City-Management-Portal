import express from 'express';
import {
  createUser,
  getUsers,
  getAuditLogs,
  getWards,
  getDepartments
} from '../controllers/adminController.js';
import { authenticateToken, requireRole } from '../middleware/authMiddleware.js';

const router = express.Router();

// Wards & Departments are accessible to logged-in users (e.g. registration dropdowns, forms)
router.get('/wards', getWards);
router.get('/departments', getDepartments);

// Admin-only staff provisioning and logs
router.post('/users', authenticateToken, requireRole(['ADMIN']), createUser);
router.get('/users', authenticateToken, requireRole(['ADMIN']), getUsers);
router.get('/logs', authenticateToken, requireRole(['ADMIN']), getAuditLogs);

export default router;
