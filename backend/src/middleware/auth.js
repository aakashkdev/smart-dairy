import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';

export async function authenticate(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    if (!header.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Login zaroori hai (Authentication required).' });
    }
    const token = header.slice(7).trim();
    const payload = jwt.verify(token, env.jwtSecret);
    const user = await User.findById(payload.sub).select('-passwordHash');
    if (!user || !user.isActive) {
      return res.status(401).json({ message: 'Account active nahi hai ya session expire ho gaya hai.' });
    }
    req.user = user;
    next();
  } catch {
    return res.status(401).json({ message: 'Session expire ya invalid hai. Dobara login karein.' });
  }
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Aapko is kaam ki permission nahi hai (Access denied).' });
    }
    next();
  };
}

export function requirePinChanged(req, res, next) {
  if (req.user?.role === 'farmer' && req.user.mustChangePin) {
    return res.status(403).json({
      code: 'PIN_CHANGE_REQUIRED',
      message: 'Pehle login par apna naya PIN set karna zaroori hai.',
    });
  }
  next();
}
