import jwt from 'jsonwebtoken';
import { query } from '../db/client.js';

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret';

export function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null;

  if (!token) {
    return res.status(401).json({ error: 'Unauthorized', message: 'Token required' });
  }

  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.userId = payload.userId;
    req.role = payload.role;
    next();
  } catch (e) {
    return res.status(401).json({ error: 'Unauthorized', message: 'Invalid or expired token' });
  }
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.role)) {
      return res.status(403).json({ error: 'Forbidden', message: 'Insufficient role' });
    }
    next();
  };
}

export async function loadUser(req, res, next) {
  const { rows } = await query('SELECT id, login, role FROM users WHERE id = $1', [req.userId]);
  if (!rows.length) {
    return res.status(401).json({ error: 'Unauthorized', message: 'User not found' });
  }
  req.user = rows[0];
  next();
}
