import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-smart-city-jwt-key-2026';

/**
 * Verify JWT token and attach user to req.user
 */
export async function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer <token>

  if (!token) {
    return res.status(401).json({ error: 'Access token is missing. Please log in.' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        phone: true,
        wardId: true,
        departmentId: true
      }
    });

    if (!user) {
      return res.status(401).json({ error: 'User session expired or user not found.' });
    }

    req.user = user;
    next();
  } catch (error) {
    console.error('JWT Verification Error:', error.message);
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Session expired. Please log in again.' });
    }
    return res.status(403).json({ error: 'Invalid or corrupted access token.' });
  }
}

/**
 * Enforce minimum role requirements
 * @param {Array<string>} roles - Array of permitted roles (e.g., ['ADMIN', 'OFFICER'])
 */
export function requireRole(roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized. Authenticate token first.' });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        error: `Access Denied. Required roles: [${roles.join(', ')}]. Current role: ${req.user.role}`
      });
    }

    next();
  };
}
