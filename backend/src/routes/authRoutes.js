import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { Farmer } from '../models/Farmer.js';
import { env } from '../config/env.js';
import { authenticate } from '../middleware/auth.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { recordAudit } from '../utils/audit.js';

const router = express.Router();

const MAX_FAILED_ATTEMPTS = 5;
const LOCK_MINUTES = 15;

function signToken(user) {
  return jwt.sign(
    {
      sub: String(user._id),
      role: user.role,
      farmerCode: user.farmerCode || null,
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

async function handleFailedAttempt(user) {
  user.failedLoginAttempts += 1;
  if (user.failedLoginAttempts >= MAX_FAILED_ATTEMPTS) {
    user.lockUntil = new Date(Date.now() + LOCK_MINUTES * 60 * 1000);
  }
  await user.save();
}

function checkLockout(user) {
  if (user.lockUntil && user.lockUntil > new Date()) {
    const minsLeft = Math.ceil((user.lockUntil.getTime() - Date.now()) / 60000);
    throw new AppError(
      `Bahut baar galat PIN/Password daala gaya. Kripya ${minsLeft} minute baad koshish karein.`,
      423,
      'ACCOUNT_LOCKED',
      { minsLeft }
    );
  }
  if (user.lockUntil && user.lockUntil <= new Date()) {
    user.lockUntil = null;
    user.failedLoginAttempts = 0;
  }
}

router.post(
  '/admin/login',
  asyncHandler(async (req, res) => {
    const username = String(req.body.username || '').trim().toUpperCase();
    const password = String(req.body.password || '');

    if (!username || !password) {
      throw new AppError('Username aur password dono daalna zaroori hai.', 400);
    }

    const user = await User.findOne({ username, role: 'admin' });
    if (!user) {
      throw new AppError('Admin username ya password galat hai.', 401);
    }
    if (!user.isActive) {
      throw new AppError('Yeh admin account inactive hai.', 403);
    }

    checkLockout(user);

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      await handleFailedAttempt(user);
      throw new AppError('Admin username ya password galat hai.', 401);
    }

    user.failedLoginAttempts = 0;
    user.lockUntil = null;
    await user.save();

    const token = signToken(user);
    await recordAudit({
      actor: user,
      action: 'ADMIN_LOGIN',
      entityType: 'User',
      entityId: user._id,
    });

    res.json({
      token,
      user: {
        id: user._id,
        username: user.username,
        role: user.role,
        name: user.name,
        mustChangePin: false,
      },
    });
  })
);

router.post(
  '/farmer/login',
  asyncHandler(async (req, res) => {
    const farmerCode = String(req.body.farmerCode || '').trim().toUpperCase();
    const pin = String(req.body.pin || '').trim();

    if (!farmerCode) {
      throw new AppError('Farmer Code daalna zaroori hai.', 400);
    }
    if (!pin) {
      throw new AppError('PIN daalna zaroori hai. Sirf Farmer Code se login nahi hoga.', 400);
    }

    const farmer = await Farmer.findOne({ farmerCode });
    if (!farmer) {
      throw new AppError('Farmer code nahi mila.', 404);
    }
    if (!farmer.isActive) {
      throw new AppError('Yeh farmer account inactive hai. Dairy owner se sampark karein.', 403);
    }

    const user = await User.findOne({ farmerCode, role: 'farmer' });
    if (!user || !user.isActive) {
      throw new AppError(
        'Aapka login PIN abhi set nahi hai. Kripya Dairy Owner se temporary PIN banwayein.',
        403
      );
    }

    checkLockout(user);

    const isMatch = await bcrypt.compare(pin, user.passwordHash);
    if (!isMatch) {
      await handleFailedAttempt(user);
      const remaining = Math.max(0, MAX_FAILED_ATTEMPTS - user.failedLoginAttempts);
      throw new AppError(
        remaining > 0
          ? `PIN galat hai. (${remaining} koshish baaki)`
          : `PIN galat hai. Account ${LOCK_MINUTES} minute ke liye lock ho gaya hai.`,
        401
      );
    }

    user.failedLoginAttempts = 0;
    user.lockUntil = null;
    await user.save();

    const token = signToken(user);
    await recordAudit({
      actor: user,
      action: 'FARMER_LOGIN',
      entityType: 'User',
      entityId: user._id,
      details: { farmerCode },
    });

    res.json({
      token,
      user: {
        id: user._id,
        username: user.username,
        role: user.role,
        name: farmer.name,
        farmerId: farmer._id,
        farmerCode: farmer.farmerCode,
        village: farmer.village,
        mobile: farmer.mobile,
        mustChangePin: Boolean(user.mustChangePin),
      },
    });
  })
);

router.post(
  '/change-pin',
  authenticate,
  asyncHandler(async (req, res) => {
    const currentSecret = String(req.body.currentPin || req.body.currentPassword || '').trim();
    const newSecret = String(req.body.newPin || req.body.newPassword || '').trim();

    if (!currentSecret || !newSecret) {
      throw new AppError('Purana aur naya PIN/Password dono daalna zaroori hai.', 400);
    }

    if (req.user.role === 'farmer') {
      if (!/^\d{4,6}$/.test(newSecret)) {
        throw new AppError('Naya PIN 4 se 6 ankon (digits) ka hona chahiye.', 400);
      }
      if (currentSecret === newSecret) {
        throw new AppError('Naya PIN purane temporary PIN se alag hona chahiye.', 400);
      }
    } else if (newSecret.length < 6) {
      throw new AppError('Naya password kam se kam 6 characters ka hona chahiye.', 400);
    }

    const user = await User.findById(req.user._id);
    const matches = await bcrypt.compare(currentSecret, user.passwordHash);
    if (!matches) {
      throw new AppError(
        req.user.role === 'farmer' ? 'Purana PIN galat hai.' : 'Purana password galat hai.',
        401
      );
    }

    user.passwordHash = await bcrypt.hash(newSecret, 10);
    user.mustChangePin = false;
    await user.save();

    await recordAudit({
      actor: user,
      action: req.user.role === 'farmer' ? 'FARMER_PIN_CHANGED' : 'ADMIN_PASSWORD_CHANGED',
      entityType: 'User',
      entityId: user._id,
    });

    res.json({
      message: req.user.role === 'farmer' ? 'Aapka naya PIN safalta se set ho gaya.' : 'Password update ho gaya.',
      mustChangePin: false,
    });
  })
);

router.get(
  '/me',
  authenticate,
  asyncHandler(async (req, res) => {
    if (req.user.role === 'farmer') {
      const farmer = await Farmer.findById(req.user.farmerId).lean();
      return res.json({
        user: {
          id: req.user._id,
          username: req.user.username,
          role: req.user.role,
          name: farmer?.name || req.user.name,
          farmerId: req.user.farmerId,
          farmerCode: req.user.farmerCode,
          village: farmer?.village || '',
          mobile: farmer?.mobile || '',
          mustChangePin: Boolean(req.user.mustChangePin),
        },
      });
    }

    res.json({
      user: {
        id: req.user._id,
        username: req.user.username,
        role: req.user.role,
        name: req.user.name,
        mustChangePin: false,
      },
    });
  })
);

export default router;
