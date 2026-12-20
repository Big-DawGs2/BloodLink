import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';

function getJwtSecret() {
  return process.env.JWT_SECRET || 'bloodlink_fallback_dev_secret_2026';
}

export function signToken(user) {
  return jwt.sign(
    {
      sub: user._id ? user._id.toString() : user.id,
      email: user.email,
      role: user.role,
      name: user.name,
    },
    getJwtSecret(),
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

/**
 * Attaches req.user if a valid Bearer JWT is provided; otherwise sets req.user = null.
 */
export async function attachOptionalUser(req, _res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      req.user = null;
      return next();
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      req.user = null;
      return next();
    }

    const payload = jwt.verify(token, getJwtSecret());
    const user = await User.findById(payload.sub);
    req.user = user ? user.toPublicJSON() : null;
    return next();
  } catch {
    req.user = null;
    return next();
  }
}

/**
 * Rejects unauthenticated requests with 401 Unauthorized.
 */
export function requireAuth(req, res, next) {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required. Please sign in to continue.',
    });
  }
  return next();
}

/**
 * Restricts access to users holding one of the allowed roles (403 Forbidden otherwise).
 */
export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.',
      });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Access denied. Required role: ${allowedRoles.join(' or ')}.`,
      });
    }
    return next();
  };
}
