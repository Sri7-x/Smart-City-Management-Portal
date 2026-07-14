import express from 'express';
import {
  submitComplaint,
  getComplaints,
  getComplaintDetails,
  updateComplaintStatus,
  assignDepartment,
  rateComplaint,
  getReceipt
} from '../controllers/complaintController.js';
import { authenticateToken, requireRole } from '../middleware/authMiddleware.js';
import { upload } from '../services/uploadService.js';

const router = express.Router();

// Submit complaint (Authenticated Citizens, or Guests if handled differently)
// Allows anonymous but requires user object if logged in
router.post(
  '/',
  authenticateToken,
  upload.fields([
    { name: 'images', maxCount: 5 },
    { name: 'video', maxCount: 1 }
  ]),
  submitComplaint
);

// List complaints (Role specific logic internal to controller)
router.get('/', authenticateToken, getComplaints);

// Fetch details
router.get('/:id', authenticateToken, getComplaintDetails);

// Update status (Responders update progress, Officers update review, Citizen reopens)
router.patch(
  '/:id/status',
  authenticateToken,
  upload.fields([
    { name: 'afterImage', maxCount: 1 }
  ]),
  updateComplaintStatus
);

// Assign Department (Officers & Admins only)
router.post('/:id/assign', authenticateToken, requireRole(['OFFICER', 'ADMIN']), assignDepartment);

// Rate complaint (Citizens only)
router.post('/:id/rate', authenticateToken, requireRole(['CITIZEN']), rateComplaint);

// Download Receipt (Authenticate and stream PDF)
router.get('/:id/receipt', authenticateToken, getReceipt);

export default router;
