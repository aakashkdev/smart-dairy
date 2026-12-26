import crypto from 'crypto';
import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { Farmer } from '../models/Farmer.js';
import { OtpChallenge } from '../models/OtpChallenge.js';
import { env } from '../config/env.js';
import { authenticate } from '../middleware/auth.js';
import { createRateLimiter } from '../middleware/rateLimit.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { recordAudit } from '../utils/audit.js';
import { sendOtpSms } from '../utils/smsService.js';

const router = express.Router();

const MAX_FAILED_ATTEMPTS = 5;
const LOCK_MINUTES = 15;

const OTP_EXPIRY_MS = 5 * 60 * 1000; // 5 minutes
const OTP_RESEND_COOLDOWN_MS = 30 * 1000; // 30 seconds
const OTP_MAX_RESENDS = 3;
const OTP_MAX_VERIFY_ATTEMPTS = 5;

const otpRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 25,
  keyPrefix: 'farmer-otp',
});

function normalizeMobile(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  return digits.length > 10 ? digits.slice(-10) : digits;
}

function maskMobile(mobile) {
  if (!mobile || mobile.length < 4) return '******';
  return `******${mobile.slice(-4)}`;
}

function hashOtp(otp) {
  return crypto.createHash('sha256').update(`${otp}:${env.jwtSecret}`).digest('hex');
}

function generateSixDigitOtp() {
  return String(crypto.randomInt(100000, 1000000));
}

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

function signOtpActionToken({ challengeId, farmerId, farmerCode, purpose }) {
  return jwt.sign(
    {
      purpose,
      challengeId: String(challengeId),
      farmerId: String(farmerId),
      farmerCode,
    },
    env.jwtSecret,
    { expiresIn: '10m' }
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

/**
 * Verifies Farmer Code + Mobile against existing Farmer record,
 * enforces one-account-per-farmer and never sends OTP to unverified/arbitrary numbers.
 */
async function initiateOtpChallenge({ farmerCode, enteredMobile, purpose }) {
  const code = String(farmerCode || '').trim().toUpperCase();
  const mobile = normalizeMobile(enteredMobile);

  if (!code) {
    throw new AppError('Farmer Code daalna zaroori hai.', 400);
  }
  if (!/^\d{10}$/.test(mobile)) {
    throw new AppError('Sahi 10-digit mobile number daalein.', 400);
  }

  const farmer = await Farmer.findOne({ farmerCode: code });
  if (!farmer) {
    throw new AppError('Farmer code nahi mila.', 404, 'FARMER_NOT_FOUND');
  }
  if (!farmer.isActive) {
    throw new AppError('Yeh farmer account inactive hai. Dairy owner se sampark karein.', 403);
  }

  const existingUser = await User.findOne({ farmerId: farmer._id, role: 'farmer' });

  if (purpose === 'register' && existingUser) {
    throw new AppError(
      'Is Farmer Code ka account pehle se register aur link ho chuka hai. Kripya Farmer Login use karein.',
      409,
      'ACCOUNT_ALREADY_LINKED'
    );
  }
  if (purpose === 'forgot_pin' && !existingUser) {
    throw new AppError(
      'Is Farmer Code ka account abhi register nahi hua hai. Pehle Farmer Register karein.',
      404,
      'ACCOUNT_NOT_LINKED'
    );
  }

  const storedMobile = normalizeMobile(farmer.mobile);
  if (!storedMobile) {
    throw new AppError(
      'Is Farmer Code ke saath koi mobile number register nahi hai. Kripya Dairy Owner (Admin) se apna identity verify karwa kar mobile number register karwayein.',
      400,
      'ADMIN_ASSISTANCE_REQUIRED'
    );
  }

  if (mobile !== storedMobile) {
    throw new AppError(
      'Entered mobile number is Farmer Code ke registered mobile number se match nahi karta.',
      403,
      'MOBILE_MISMATCH'
    );
  }

  // Enforce resend/window limits across recent challenges for this farmer & purpose
  const recentWindowStart = new Date(Date.now() - 15 * 60 * 1000);
  const recentChallenge = await OtpChallenge.findOne({
    farmerId: farmer._id,
    purpose,
    createdAt: { $gte: recentWindowStart },
  }).sort({ createdAt: -1 });

  if (recentChallenge) {
    const msSinceLast = Date.now() - new Date(recentChallenge.lastSentAt).getTime();
    if (msSinceLast < OTP_RESEND_COOLDOWN_MS && !recentChallenge.consumed) {
      const waitSec = Math.ceil((OTP_RESEND_COOLDOWN_MS - msSinceLast) / 1000);
      throw new AppError(
        `Naya OTP bhejne ke liye ${waitSec} second intezaar karein.`,
        429,
        'OTP_RESEND_COOLDOWN',
        { waitSec }
      );
    }
    if (recentChallenge.sendCount >= OTP_MAX_RESENDS && !recentChallenge.consumed) {
      throw new AppError(
        'OTP bhejne ki limit poori ho gayi hai. Kripya 15 minute baad koshish karein.',
        429,
        'OTP_RESEND_LIMIT'
      );
    }
  }

  const otp = generateSixDigitOtp();
  const masked = maskMobile(storedMobile);
  const expiresAt = new Date(Date.now() + OTP_EXPIRY_MS);

  const smsResult = await sendOtpSms({
    mobile: storedMobile,
    otp,
    farmerCode: farmer.farmerCode,
  });

  const challenge = await OtpChallenge.create({
    farmerId: farmer._id,
    farmerCode: farmer.farmerCode,
    purpose,
    maskedMobile: masked,
    otpHash: hashOtp(otp),
    expiresAt,
    attempts: 0,
    sendCount: recentChallenge && !recentChallenge.consumed ? recentChallenge.sendCount + 1 : 1,
    lastSentAt: new Date(),
  });

  await recordAudit({
    actor: { role: 'farmer', name: farmer.name },
    action: purpose === 'register' ? 'FARMER_REG_OTP_SENT' : 'FARMER_FORGOT_PIN_OTP_SENT',
    entityType: 'OtpChallenge',
    entityId: challenge._id,
    details: { farmerCode: farmer.farmerCode, maskedMobile: masked, provider: smsResult.provider },
  });

  const payload = {
    message: smsResult.delivered
      ? `OTP aapke registered mobile number ${masked} par SMS se bheja gaya hai.`
      : `Demo Mode (SMS gateway configure nahi hai): OTP ${masked} ke liye screen par dikhaya gaya hai.`,
    challengeId: challenge._id,
    farmerCode: farmer.farmerCode,
    farmerName: farmer.name,
    maskedMobile: masked,
    smsDelivered: smsResult.delivered,
    expiresInSeconds: Math.floor(OTP_EXPIRY_MS / 1000),
    resendAfterSeconds: Math.floor(OTP_RESEND_COOLDOWN_MS / 1000),
  };

  if (!smsResult.delivered && process.env.ALLOW_DEMO_OTP !== 'false') {
    payload.demoOtp = otp;
  }

  return payload;
}

async function resendOtpChallenge({ challengeId, expectedPurpose }) {
  const challenge = await OtpChallenge.findById(challengeId);
  if (!challenge || challenge.purpose !== expectedPurpose || challenge.consumed) {
    throw new AppError('OTP session invalid ya expire ho gaya hai.', 400, 'INVALID_CHALLENGE');
  }

  const msSinceLast = Date.now() - new Date(challenge.lastSentAt).getTime();
  if (msSinceLast < OTP_RESEND_COOLDOWN_MS) {
    const waitSec = Math.ceil((OTP_RESEND_COOLDOWN_MS - msSinceLast) / 1000);
    throw new AppError(
      `OTP dobara bhejne ke liye ${waitSec} second intezaar karein.`,
      429,
      'OTP_RESEND_COOLDOWN',
      { waitSec }
    );
  }

  if (challenge.sendCount >= OTP_MAX_RESENDS) {
    throw new AppError(
      'Maximum OTP resend limit poori ho chuki hai. Kripya kuch der baad koshish karein.',
      429,
      'OTP_RESEND_LIMIT'
    );
  }

  const farmer = await Farmer.findById(challenge.farmerId);
  const storedMobile = normalizeMobile(farmer?.mobile);
  if (!storedMobile) {
    throw new AppError('Registered mobile number nahi mila.', 400, 'ADMIN_ASSISTANCE_REQUIRED');
  }

  const otp = generateSixDigitOtp();
  const smsResult = await sendOtpSms({
    mobile: storedMobile,
    otp,
    farmerCode: challenge.farmerCode,
  });

  challenge.otpHash = hashOtp(otp);
  challenge.expiresAt = new Date(Date.now() + OTP_EXPIRY_MS);
  challenge.attempts = 0;
  challenge.sendCount += 1;
  challenge.lastSentAt = new Date();
  challenge.verified = false;
  await challenge.save();

  const payload = {
    message: smsResult.delivered
      ? `Naya OTP aapke registered number ${challenge.maskedMobile} par SMS se bheja gaya hai.`
      : `Demo Mode (SMS gateway configure nahi hai): Naya OTP screen par dikhaya gaya hai.`,
    challengeId: challenge._id,
    maskedMobile: challenge.maskedMobile,
    smsDelivered: smsResult.delivered,
    expiresInSeconds: Math.floor(OTP_EXPIRY_MS / 1000),
    resendAfterSeconds: Math.floor(OTP_RESEND_COOLDOWN_MS / 1000),
  };

  if (!smsResult.delivered && process.env.ALLOW_DEMO_OTP !== 'false') {
    payload.demoOtp = otp;
  }
  return payload;
}

async function verifyOtpChallenge({ challengeId, otp, expectedPurpose }) {
  const otpStr = String(otp || '').trim();
  if (!/^\d{6}$/.test(otpStr)) {
    throw new AppError('6-digit OTP daalna zaroori hai.', 400);
  }

  const challenge = await OtpChallenge.findById(challengeId);
  if (!challenge || challenge.purpose !== expectedPurpose || challenge.consumed) {
    throw new AppError('OTP session invalid hai. Dobara OTP request karein.', 400, 'INVALID_CHALLENGE');
  }

  if (challenge.expiresAt <= new Date()) {
    throw new AppError('OTP expire ho gaya hai. Kripya naya OTP mangwayein.', 400, 'OTP_EXPIRED');
  }

  if (challenge.attempts >= OTP_MAX_VERIFY_ATTEMPTS) {
    throw new AppError(
      'Bahut baar galat OTP daala gaya. Kripya naya OTP request karein.',
      429,
      'OTP_ATTEMPTS_EXCEEDED'
    );
  }

  if (hashOtp(otpStr) !== challenge.otpHash) {
    challenge.attempts += 1;
    await challenge.save();
    const remaining = Math.max(0, OTP_MAX_VERIFY_ATTEMPTS - challenge.attempts);
    if (remaining === 0) {
      throw new AppError(
        'Bahut baar galat OTP daala gaya. Kripya naya OTP request karein.',
        429,
        'OTP_ATTEMPTS_EXCEEDED'
      );
    }
    throw new AppError(`OTP galat hai. (${remaining} koshish baaki)`, 401, 'OTP_INVALID');
  }

  challenge.verified = true;
  await challenge.save();

  const actionToken = signOtpActionToken({
    challengeId: challenge._id,
    farmerId: challenge.farmerId,
    farmerCode: challenge.farmerCode,
    purpose: expectedPurpose,
  });

  return {
    message: 'OTP verify ho gaya! Ab apna PIN set karein.',
    token: actionToken,
    farmerCode: challenge.farmerCode,
  };
}

// ---------------- ADMIN LOGIN (LOGIN ONLY - NO SELF REGISTRATION) ----------------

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

// ---------------- FARMER LOGIN ----------------

router.post(
  '/farmer/login',
  asyncHandler(async (req, res) => {
    const rawIdentifier = String(req.body.farmerCode || '').trim().toUpperCase();
    const pin = String(req.body.pin || '').trim();

    if (!rawIdentifier) {
      throw new AppError('Farmer Code daalna zaroori hai.', 400);
    }
    if (!pin) {
      throw new AppError('PIN daalna zaroori hai. Sirf Farmer Code se login nahi hoga.', 400);
    }

    let farmer = await Farmer.findOne({ farmerCode: rawIdentifier });
    // Unless DEMO_MODE=false, also allow logging in with the demo farmer mobile (9999999991)
    if (!farmer && process.env.DEMO_MODE !== 'false' && rawIdentifier === '9999999991') {
      farmer = await Farmer.findOne({ mobile: '9999999991' });
    }
    if (!farmer) {
      throw new AppError('Farmer code nahi mila.', 404);
    }
    if (!farmer.isActive) {
      throw new AppError('Yeh farmer account inactive hai. Dairy owner se sampark karein.', 403);
    }

    const user = await User.findOne({ farmerId: farmer._id, role: 'farmer' });
    if (!user || !user.isActive) {
      throw new AppError(
        'Aapka account abhi link/register nahi hai. Kripya "Farmer Register" par click karke OTP se account link karein ya Dairy Owner se sampark karein.',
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
      details: { farmerCode: farmer.farmerCode },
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

// ---------------- FARMER REGISTRATION & ACCOUNT LINKING ----------------

router.post(
  '/farmer/register/request-otp',
  otpRateLimiter,
  asyncHandler(async (req, res) => {
    const result = await initiateOtpChallenge({
      farmerCode: req.body.farmerCode,
      enteredMobile: req.body.mobile,
      purpose: 'register',
    });
    res.json(result);
  })
);

router.post(
  '/farmer/register/resend-otp',
  otpRateLimiter,
  asyncHandler(async (req, res) => {
    const result = await resendOtpChallenge({
      challengeId: req.body.challengeId,
      expectedPurpose: 'register',
    });
    res.json(result);
  })
);

router.post(
  '/farmer/register/verify-otp',
  otpRateLimiter,
  asyncHandler(async (req, res) => {
    const result = await verifyOtpChallenge({
      challengeId: req.body.challengeId,
      otp: req.body.otp,
      expectedPurpose: 'register',
    });
    res.json({
      message: result.message,
      verificationToken: result.token,
      farmerCode: result.farmerCode,
    });
  })
);

router.post(
  '/farmer/register/complete',
  otpRateLimiter,
  asyncHandler(async (req, res) => {
    const verificationToken = String(req.body.verificationToken || '').trim();
    const pin = String(req.body.pin || '').trim();

    if (!verificationToken) {
      throw new AppError('OTP verification zaroori hai.', 400);
    }
    if (!/^\d{4,6}$/.test(pin)) {
      throw new AppError('PIN 4 se 6 ankon (digits) ka hona chahiye.', 400);
    }

    let payload;
    try {
      payload = jwt.verify(verificationToken, env.jwtSecret);
    } catch {
      throw new AppError('Verification session expire ho gaya hai. Dobara OTP verify karein.', 401);
    }

    if (payload.purpose !== 'register') {
      throw new AppError('Invalid verification token.', 400);
    }

    const challenge = await OtpChallenge.findById(payload.challengeId);
    if (!challenge || !challenge.verified || challenge.consumed) {
      throw new AppError('OTP challenge valid nahi hai ya pehle hi use ho chuka hai.', 400);
    }

    const farmer = await Farmer.findById(payload.farmerId);
    if (!farmer || !farmer.isActive) {
      throw new AppError('Farmer record nahi mila ya inactive hai.', 404);
    }

    // Strict one-account-per-farmer check
    const existingUser = await User.findOne({
      $or: [{ farmerId: farmer._id }, { farmerCode: farmer.farmerCode }],
      role: 'farmer',
    });
    if (existingUser) {
      throw new AppError(
        'Is Farmer Code ka account pehle se link ho chuka hai.',
        409,
        'ACCOUNT_ALREADY_LINKED'
      );
    }

    const passwordHash = await bcrypt.hash(pin, 10);
    const user = await User.create({
      username: farmer.farmerCode,
      role: 'farmer',
      name: farmer.name,
      farmerId: farmer._id,
      farmerCode: farmer.farmerCode,
      passwordHash,
      mustChangePin: false,
      isActive: true,
    });

    challenge.consumed = true;
    await challenge.save();

    await recordAudit({
      actor: user,
      action: 'FARMER_ACCOUNT_LINKED',
      entityType: 'User',
      entityId: user._id,
      details: { farmerCode: farmer.farmerCode, maskedMobile: challenge.maskedMobile },
    });

    const authToken = signToken(user);
    res.status(201).json({
      message: `Swagat hai ${farmer.name}! Aapka account (${farmer.farmerCode}) safalta se link ho gaya.`,
      token: authToken,
      user: {
        id: user._id,
        username: user.username,
        role: user.role,
        name: farmer.name,
        farmerId: farmer._id,
        farmerCode: farmer.farmerCode,
        village: farmer.village,
        mobile: farmer.mobile,
        mustChangePin: false,
      },
    });
  })
);

// ---------------- FARMER FORGOT PIN WITH OTP ----------------

router.post(
  '/farmer/forgot-pin/request-otp',
  otpRateLimiter,
  asyncHandler(async (req, res) => {
    const result = await initiateOtpChallenge({
      farmerCode: req.body.farmerCode,
      enteredMobile: req.body.mobile,
      purpose: 'forgot_pin',
    });
    res.json(result);
  })
);

router.post(
  '/farmer/forgot-pin/resend-otp',
  otpRateLimiter,
  asyncHandler(async (req, res) => {
    const result = await resendOtpChallenge({
      challengeId: req.body.challengeId,
      expectedPurpose: 'forgot_pin',
    });
    res.json(result);
  })
);

router.post(
  '/farmer/forgot-pin/verify-otp',
  otpRateLimiter,
  asyncHandler(async (req, res) => {
    const result = await verifyOtpChallenge({
      challengeId: req.body.challengeId,
      otp: req.body.otp,
      expectedPurpose: 'forgot_pin',
    });
    res.json({
      message: result.message,
      resetToken: result.token,
      farmerCode: result.farmerCode,
    });
  })
);

router.post(
  '/farmer/forgot-pin/reset',
  otpRateLimiter,
  asyncHandler(async (req, res) => {
    const resetToken = String(req.body.resetToken || '').trim();
    const newPin = String(req.body.newPin || '').trim();

    if (!resetToken) {
      throw new AppError('OTP verification zaroori hai.', 400);
    }
    if (!/^\d{4,6}$/.test(newPin)) {
      throw new AppError('Naya PIN 4 se 6 ankon (digits) ka hona chahiye.', 400);
    }

    let payload;
    try {
      payload = jwt.verify(resetToken, env.jwtSecret);
    } catch {
      throw new AppError('Reset session expire ho gaya hai. Dobara OTP verify karein.', 401);
    }

    if (payload.purpose !== 'forgot_pin') {
      throw new AppError('Invalid reset token.', 400);
    }

    const challenge = await OtpChallenge.findById(payload.challengeId);
    if (!challenge || !challenge.verified || challenge.consumed) {
      throw new AppError('OTP challenge valid nahi hai ya pehle hi use ho chuka hai.', 400);
    }

    const user = await User.findOne({ farmerId: payload.farmerId, role: 'farmer' });
    if (!user) {
      throw new AppError('Linked farmer account nahi mila.', 404);
    }

    user.passwordHash = await bcrypt.hash(newPin, 10);
    user.mustChangePin = false;
    user.failedLoginAttempts = 0;
    user.lockUntil = null;
    await user.save();

    challenge.consumed = true;
    await challenge.save();

    await recordAudit({
      actor: user,
      action: 'FARMER_PIN_RESET_OTP',
      entityType: 'User',
      entityId: user._id,
      details: { farmerCode: user.farmerCode },
    });

    res.json({
      message: 'Aapka naya PIN safalta se set ho gaya. Ab aap naye PIN se login kar sakte hain.',
    });
  })
);

// ---------------- AUTHENTICATED PIN / PASSWORD CHANGE & SESSION ----------------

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
