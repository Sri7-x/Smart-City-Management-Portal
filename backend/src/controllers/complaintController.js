import { PrismaClient } from '@prisma/client';
import { uploadFile } from '../services/uploadService.js';
import { AIService } from '../services/aiService.js';
import { NotificationService } from '../services/notificationService.js';
import { PDFService } from '../services/pdfService.js';

const prisma = new PrismaClient();

/**
 * Helper: Generate unique Complaint ID in format SCM-YYYY-000123
 */
async function generateComplaintId() {
  const year = new Date().getFullYear();
  const count = await prisma.complaint.count();
  const nextNumber = String(count + 1).padStart(6, '0');
  return `SCM-${year}-${nextNumber}`;
}

/**
 * Submit a new complaint
 */
export async function submitComplaint(req, res) {
  try {
    const {
      title,
      description,
      category,
      latitude,
      longitude,
      wardId,
      landmark,
      isEmergency,
      isAnonymous,
      contactMethod
    } = req.body;

    if (!title || !description || !category || !latitude || !longitude || !wardId) {
      return res.status(400).json({ error: 'Required fields are missing.' });
    }

    const latVal = parseFloat(latitude);
    const lngVal = parseFloat(longitude);
    const wardIdVal = parseInt(wardId);

    // 1. Process File Uploads (Images and Video)
    const images = [];
    let videoUrl = null;

    if (req.files) {
      if (req.files.images) {
        for (const file of req.files.images) {
          const url = await uploadFile(file);
          if (url) images.push(url);
        }
      }
      if (req.files.video && req.files.video[0]) {
        videoUrl = await uploadFile(req.files.video[0]);
      }
    }

    // 2. Determine Citizen Submitter
    let citizenId = null;
    let preferredContact = contactMethod || 'EMAIL';
    
    if (isAnonymous === 'true' || isAnonymous === true) {
      citizenId = null;
    } else if (req.user) {
      citizenId = req.user.id;
    }

    // 3. Generate Complaint ID
    const complaintId = await generateComplaintId();

    // 4. Create Complaint
    const complaint = await prisma.complaint.create({
      data: {
        id: complaintId,
        title,
        description,
        category,
        latitude: latVal,
        longitude: lngVal,
        wardId: wardIdVal,
        landmark,
        images,
        videoUrl,
        isEmergency: isEmergency === 'true' || isEmergency === true,
        isAnonymous: isAnonymous === 'true' || isAnonymous === true,
        contactMethod: preferredContact,
        citizenId,
        status: 'SUBMITTED',
        beforeImage: images[0] || null
      },
      include: {
        ward: true,
        citizen: {
          select: { name: true, phone: true, email: true }
        }
      }
    });

    // 5. Create Status History
    await prisma.statusHistory.create({
      data: {
        complaintId: complaint.id,
        status: 'SUBMITTED',
        remark: 'Complaint filed successfully.'
      }
    });

    // 6. Run AI Analysis synchronously to respond with prediction details
    let aiPred = null;
    try {
      const prediction = await AIService.analyzeComplaint(
        title,
        description,
        category,
        latVal,
        lngVal,
        images[0] || null
      );

      aiPred = await prisma.aIPrediction.create({
        data: {
          complaintId: complaint.id,
          severity: prediction.severity,
          priorityScore: prediction.priorityScore,
          suggestedDeptId: prediction.suggestedDeptId,
          fraudRisk: prediction.fraudRisk,
          duplicateDetected: prediction.duplicateDetected,
          confidence: prediction.confidence,
          analysisReason: prediction.analysisReason
        }
      });

      // Update status to AI_ANALYZED
      await prisma.complaint.update({
        where: { id: complaint.id },
        data: { status: 'AI_ANALYZED' }
      });

      await prisma.statusHistory.create({
        data: {
          complaintId: complaint.id,
          status: 'AI_ANALYZED',
          remark: `AI analysis complete: severity ${prediction.severity}, priority score ${prediction.priorityScore}`
        }
      });
    } catch (aiError) {
      console.error('AI Processing error during submission (continuing):', aiError);
    }

    // 7. Dispatch notifications to citizen
    if (citizenId && req.user) {
      await NotificationService.sendNotification({
        userId: citizenId,
        title: `Complaint Registered: ${complaint.id}`,
        message: `Your complaint "${title}" is successfully submitted. AI has queued it for review.`,
        complaintId: complaint.id,
        phone: req.user.phone,
        email: req.user.email
      });
    }

    // 8. Create system audit log
    await prisma.auditLog.create({
      data: {
        action: 'COMPLAINT_SUBMIT',
        details: `Complaint ${complaint.id} submitted. Category: ${category}. AI Severity: ${aiPred?.severity || 'PENDING'}`,
        actorId: req.user?.id || null
      }
    });

    // Retrieve fresh model with AI details
    const finalComplaint = await prisma.complaint.findUnique({
      where: { id: complaint.id },
      include: {
        ward: true,
        citizen: {
          select: { name: true, phone: true, email: true }
        },
        aiPrediction: {
          include: {
            complaint: {
              select: { title: true }
            }
          }
        }
      }
    });

    // Emit live Socket update to officers/admins
    if (global.io) {
      global.io.emit('newComplaint', finalComplaint);
    }

    return res.status(201).json({
      message: 'Complaint submitted and AI analysis finished.',
      complaint: finalComplaint
    });
  } catch (error) {
    console.error('Submit complaint error:', error);
    return res.status(500).json({ error: 'Internal server error during complaint submission.' });
  }
}

/**
 * List complaints based on user roles and filters
 */
export async function getComplaints(req, res) {
  const { role, id, departmentId, wardId } = req.user;
  const { search, category, status, priority, ward, department, dateRange } = req.query;

  const where = {};

  // 1. Role boundaries
  if (role === 'CITIZEN') {
    where.citizenId = id;
    // Citizens shouldn't see anonymous complaints of others, but they should see their own
  } else if (role === 'RESPONDER') {
    if (departmentId) {
      where.assignedDeptId = departmentId;
      // Responders see complaints that are assigned, accepted, in progress, etc.
      where.status = {
        notIn: ['SUBMITTED', 'AI_ANALYZED']
      };
    } else {
      return res.status(400).json({ error: 'Responder user does not belong to any department.' });
    }
  }

  // 2. Query Filters
  if (category) where.category = category;
  if (status) where.status = status;
  if (ward) where.wardId = parseInt(ward);
  if (department) where.assignedDeptId = parseInt(department);

  // Search filter
  if (search) {
    where.OR = [
      { id: { contains: search, mode: 'insensitive' } },
      { title: { contains: search, mode: 'insensitive' } },
      { description: { contains: search, mode: 'insensitive' } },
      { landmark: { contains: search, mode: 'insensitive' } }
    ];
  }

  try {
    const complaints = await prisma.complaint.findMany({
      where,
      include: {
        ward: true,
        department: true,
        aiPrediction: true,
        citizen: {
          select: { name: true, phone: true, email: true }
        }
      },
      orderBy: [
        { isEmergency: 'desc' },
        { aiPrediction: { priorityScore: 'desc' } },
        { createdAt: 'desc' }
      ]
    });

    return res.json({ complaints });
  } catch (error) {
    console.error('List complaints error:', error);
    return res.status(500).json({ error: 'Internal server error fetching complaints.' });
  }
}

/**
 * Fetch complaint details by ID
 */
export async function getComplaintDetails(req, res) {
  const { id } = req.params;

  try {
    const complaint = await prisma.complaint.findUnique({
      where: { id },
      include: {
        ward: true,
        department: true,
        aiPrediction: true,
        rating: true,
        citizen: {
          select: { id: true, name: true, phone: true, email: true }
        },
        history: {
          include: {
            actor: {
              select: { name: true, role: true }
            }
          },
          orderBy: { createdAt: 'desc' }
        }
      }
    });

    if (!complaint) {
      return res.status(404).json({ error: 'Complaint not found.' });
    }

    // Role safety checks
    if (req.user.role === 'CITIZEN' && complaint.citizenId !== req.user.id && !complaint.isAnonymous) {
      return res.status(403).json({ error: 'You are not authorized to view this complaint.' });
    }

    return res.json({ complaint });
  } catch (error) {
    console.error('Get complaint details error:', error);
    return res.status(500).json({ error: 'Internal server error fetching complaint details.' });
  }
}

/**
 * Update complaint status (Flow progressions)
 */
export async function updateComplaintStatus(req, res) {
  const { id } = req.params;
  const { status, remarks, workReport } = req.body;

  if (!status) {
    return res.status(400).json({ error: 'New status must be provided.' });
  }

  try {
    const complaint = await prisma.complaint.findUnique({
      where: { id },
      include: { citizen: true }
    });

    if (!complaint) {
      return res.status(404).json({ error: 'Complaint not found.' });
    }

    const updateData = { status };
    if (remarks) updateData.remarks = remarks;
    if (workReport) updateData.workReport = workReport;

    // Process file uploading for completion/work proof images
    if (req.files && req.files.afterImage && req.files.afterImage[0]) {
      const url = await uploadFile(req.files.afterImage[0]);
      if (url) updateData.afterImage = url;
    }

    // Update Complaint
    const updatedComplaint = await prisma.complaint.update({
      where: { id },
      data: updateData
    });

    // Create History
    await prisma.statusHistory.create({
      data: {
        complaintId: id,
        status,
        remark: remarks || `Status updated to ${status}.`,
        actorId: req.user.id
      }
    });

    // Send notifications to citizen
    await NotificationService.notifyStatusChange(updatedComplaint, status, remarks);

    // Emit live Socket update to clients
    if (global.io) {
      global.io.emit('complaintUpdated', { id, status, complaint: updatedComplaint });
    }

    return res.json({
      message: 'Status updated successfully.',
      complaint: updatedComplaint
    });
  } catch (error) {
    console.error('Update status error:', error);
    return res.status(500).json({ error: 'Internal server error updating status.' });
  }
}

/**
 * Assign complaint to department & review priority
 */
export async function assignDepartment(req, res) {
  const { id } = req.params;
  const { departmentId, priorityScore, severity, remarks } = req.body;

  if (!departmentId) {
    return res.status(400).json({ error: 'Department ID is required for assignment.' });
  }

  try {
    const complaint = await prisma.complaint.findUnique({
      where: { id },
      include: { aiPrediction: true }
    });

    if (!complaint) {
      return res.status(404).json({ error: 'Complaint not found.' });
    }

    const deptIdVal = parseInt(departmentId);

    // Update Complaint
    const updatedComplaint = await prisma.complaint.update({
      where: { id },
      data: {
        assignedDeptId: deptIdVal,
        status: 'ASSIGNED',
        remarks: remarks || null
      }
    });

    // If officer modifies priority/severity, update AI predictions to override
    if (priorityScore || severity) {
      await prisma.aIPrediction.update({
        where: { complaintId: id },
        data: {
          priorityScore: priorityScore ? parseInt(priorityScore) : undefined,
          severity: severity || undefined,
          analysisReason: remarks ? `Overridden by Officer: ${remarks}` : undefined
        }
      });
    }

    // Save status history
    await prisma.statusHistory.create({
      data: {
        complaintId: id,
        status: 'ASSIGNED',
        remark: remarks || 'Assigned to department by officer.',
        actorId: req.user.id
      }
    });

    // Notify citizen
    await NotificationService.notifyStatusChange(updatedComplaint, 'ASSIGNED', remarks);

    // Audit Log
    await prisma.auditLog.create({
      data: {
        action: 'COMPLAINT_ASSIGN',
        details: `Complaint ${id} assigned to Dept ${departmentId} by ${req.user.name}`,
        actorId: req.user.id
      }
    });

    // Emit live Socket update
    if (global.io) {
      global.io.emit('complaintUpdated', { id, status: 'ASSIGNED', complaint: updatedComplaint });
    }

    return res.json({
      message: 'Complaint assigned to department successfully.',
      complaint: updatedComplaint
    });
  } catch (error) {
    console.error('Assign department error:', error);
    return res.status(500).json({ error: 'Internal server error during assignment.' });
  }
}

/**
 * Submit citizen rating and close complaint loop
 */
export async function rateComplaint(req, res) {
  const { id } = req.params;
  const { score, comment } = req.body;

  if (!score || score < 1 || score > 5) {
    return res.status(400).json({ error: 'A rating score between 1 and 5 is required.' });
  }

  try {
    const complaint = await prisma.complaint.findUnique({
      where: { id }
    });

    if (!complaint) {
      return res.status(404).json({ error: 'Complaint not found.' });
    }

    // Rate and mark as RESOLVED
    const rating = await prisma.rating.create({
      data: {
        complaintId: id,
        score: parseInt(score),
        comment
      }
    });

    const updatedComplaint = await prisma.complaint.update({
      where: { id },
      data: {
        status: 'RESOLVED'
      }
    });

    await prisma.statusHistory.create({
      data: {
        complaintId: id,
        status: 'RESOLVED',
        remark: comment ? `Citizen confirmed resolution with rating ${score}/5. Comment: ${comment}` : `Citizen confirmed resolution with rating ${score}/5.`
      }
    });

    if (global.io) {
      global.io.emit('complaintUpdated', { id, status: 'RESOLVED', complaint: updatedComplaint });
    }

    return res.json({
      message: 'Thank you for your rating. Complaint marked as resolved.',
      rating,
      complaint: updatedComplaint
    });
  } catch (error) {
    console.error('Rate complaint error:', error);
    return res.status(500).json({ error: 'Internal server error submitting rating.' });
  }
}

/**
 * Stream generated PDF Receipt
 */
export async function getReceipt(req, res) {
  const { id } = req.params;

  try {
    const complaint = await prisma.complaint.findUnique({
      where: { id },
      include: {
        ward: true,
        citizen: {
          select: { name: true }
        }
      }
    });

    if (!complaint) {
      return res.status(404).json({ error: 'Complaint not found.' });
    }

    // Access safety check
    if (req.user.role === 'CITIZEN' && complaint.citizenId !== req.user.id && !complaint.isAnonymous) {
      return res.status(403).json({ error: 'Unauthorized receipt download.' });
    }

    const pdfBuffer = await PDFService.generateReceipt(complaint);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=Receipt_${complaint.id}.pdf`);
    res.setHeader('Content-Length', pdfBuffer.length);
    return res.send(pdfBuffer);
  } catch (error) {
    console.error('PDF Receipt generate error:', error);
    return res.status(500).json({ error: 'Internal server error generating PDF receipt.' });
  }
}
