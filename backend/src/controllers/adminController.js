import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

/**
 * Register a new municipal staff user (Officer, Responder, Admin)
 */
export async function createUser(req, res) {
  const { email, password, name, phone, role, wardId, departmentId, city, state } = req.body;

  if (!email || !password || !name || !role) {
    return res.status(400).json({ error: 'Name, email, password, and role are required fields.' });
  }

  try {
    // Check constraints
    const existingEmail = await prisma.user.findUnique({ where: { email } });
    if (existingEmail) {
      return res.status(400).json({ error: 'User with this email already exists.' });
    }

    if (phone) {
      const existingPhone = await prisma.user.findUnique({ where: { phone } });
      if (existingPhone) {
        return res.status(400).json({ error: 'User with this phone number already exists.' });
      }
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create user
    const newUser = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        name,
        phone,
        role,
        wardId: wardId ? parseInt(wardId) : null,
        departmentId: departmentId ? parseInt(departmentId) : null,
        city: city || 'Chennai',
        state: state || 'Tamil Nadu'
      }
    });

    // Write audit log
    await prisma.auditLog.create({
      data: {
        action: 'CREATE_STAFF_USER',
        details: `Created user ${name} with role ${role}.`,
        actorId: req.user.id
      }
    });

    // Exclude password from response
    const { password: _, ...safeUser } = newUser;
    return res.status(201).json({
      message: 'Staff user created successfully.',
      user: safeUser
    });
  } catch (error) {
    console.error('Create user error:', error);
    return res.status(500).json({ error: 'Internal server error creating user.' });
  }
}

/**
 * Retrieve list of users (Admin only)
 */
export async function getUsers(req, res) {
  const { role } = req.query;
  const where = {};
  
  if (role) where.role = role;

  try {
    const users = await prisma.user.findMany({
      where,
      include: {
        ward: true,
        department: true
      },
      orderBy: { createdAt: 'desc' }
    });

    // Remove passwords
    const safeUsers = users.map(({ password, ...u }) => u);
    return res.json({ users: safeUsers });
  } catch (error) {
    console.error('List users error:', error);
    return res.status(500).json({ error: 'Internal server error fetching users.' });
  }
}

/**
 * Retrieve system-wide activity logs
 */
export async function getAuditLogs(req, res) {
  try {
    const logs = await prisma.auditLog.findMany({
      include: {
        actor: {
          select: { name: true, role: true, email: true }
        }
      },
      orderBy: { createdAt: 'desc' },
      take: 100 // cap at 100 recent entries
    });

    return res.json({ logs });
  } catch (error) {
    console.error('Audit logs error:', error);
    return res.status(500).json({ error: 'Internal server error fetching audit logs.' });
  }
}

/**
 * Get wards list
 */
export async function getWards(req, res) {
  try {
    const wards = await prisma.ward.findMany({
      orderBy: { name: 'asc' }
    });
    return res.json({ wards });
  } catch (error) {
    console.error('Get wards error:', error);
    return res.status(500).json({ error: 'Internal server error fetching wards.' });
  }
}

/**
 * Get departments list
 */
export async function getDepartments(req, res) {
  try {
    const departments = await prisma.department.findMany({
      orderBy: { name: 'asc' }
    });
    return res.json({ departments });
  } catch (error) {
    console.error('Get departments error:', error);
    return res.status(500).json({ error: 'Internal server error fetching departments.' });
  }
}
