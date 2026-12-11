import express from 'express';
import { Farmer } from '../models/Farmer.js';
import { Ledger } from '../models/Ledger.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { withTransaction, sessionOpts } from '../config/db.js';
import {
  getTodayDateStr,
  isValidDateStr,
  getCycleInfo,
  listRecentCycles,
} from '../utils/cycleUtils.js';
import {
  computeCycleSummary,
  buildFarmerRunningLedger,
  computeFarmerBalance,
} from '../utils/ledgerUtils.js';
import { round2 } from '../utils/rateUtils.js';
import { recordAudit } from '../utils/audit.js';

const router = express.Router();

router.use(authenticate, requireRole('admin'));

router.get(
  '/farmer-summary',
  asyncHandler(async (req, res) => {
    const farmerCode = String(req.query.farmerCode || '').trim().toUpperCase();
    if (!farmerCode) {
      throw new AppError('Farmer Code daalna zaroori hai.', 400);
    }

    const farmer = await Farmer.findOne({ farmerCode }).lean();
    if (!farmer) {
      throw new AppError('Farmer code nahi mila.', 404);
    }

    const today = getTodayDateStr();
    const cycleKey = req.query.cycleKey || getCycleInfo(today).cycleKey;
    const [summary, recentCycles] = await Promise.all([
      computeCycleSummary(farmer._id, cycleKey),
      Promise.resolve(listRecentCycles(6, today)),
    ]);

    res.json({
      farmer,
      summary,
      recentCycles,
    });
  })
);

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const farmerCode = String(req.body.farmerCode || '').trim().toUpperCase();
    const date = String(req.body.date || getTodayDateStr()).trim();
    const amount = round2(Number(req.body.amount));
    const paymentMode = req.body.paymentMode;
    const remarks = String(req.body.remarks || '').trim();
    const idempotencyKey = req.body.idempotencyKey ? String(req.body.idempotencyKey).trim() : undefined;

    if (!farmerCode) {
      throw new AppError('Farmer Code daalna zaroori hai.', 400);
    }
    if (!isValidDateStr(date)) {
      throw new AppError('Date sahi format (YYYY-MM-DD) mein honi chahiye.', 400);
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new AppError('Payment amount 0 se zyada hona chahiye.', 400);
    }
    if (!['Cash', 'UPI', 'Bank'].includes(paymentMode)) {
      throw new AppError('Payment mode Cash, UPI ya Bank chunein.', 400);
    }

    if (idempotencyKey) {
      const existing = await Ledger.findOne({ idempotencyKey }).lean();
      if (existing) {
        const balanceAfter = await computeFarmerBalance(existing.farmer);
        return res.status(200).json({
          message: 'Payment pehle hi record ho chuka hai.',
          duplicateRequest: true,
          payment: existing,
          currentBalance: balanceAfter,
        });
      }
    }

    const farmer = await Farmer.findOne({ farmerCode });
    if (!farmer) {
      throw new AppError('Farmer code nahi mila.', 404);
    }

    const cycle = getCycleInfo(date);

    const { entry, balanceBefore, balanceAfter } = await withTransaction(async (dbSession) => {
      const before = await computeFarmerBalance(farmer._id, dbSession);
      const [created] = await Ledger.create(
        [
          {
            farmer: farmer._id,
            farmerCode: farmer.farmerCode,
            date,
            entryTime: new Date(),
            type: 'payment',
            amount: -amount,
            paymentMode,
            remarks: remarks || `Payment via ${paymentMode}`,
            cycleKey: cycle.cycleKey,
            idempotencyKey,
            createdBy: req.user._id,
          },
        ],
        sessionOpts(dbSession)
      );

      const after = round2(before - amount);

      await recordAudit({
        actor: req.user,
        action: 'PAYMENT_RECORDED',
        entityType: 'Ledger',
        entityId: created._id,
        details: {
          farmerCode: farmer.farmerCode,
          date,
          amount,
          paymentMode,
          balanceBefore: before,
          balanceAfter: after,
          remarks,
        },
        session: dbSession,
      });

      return { entry: created, balanceBefore: before, balanceAfter: after };
    });

    res.status(201).json({
      message:
        balanceAfter < 0
          ? `₹${amount} payment record ho gaya. ₹${Math.abs(balanceAfter)} advance mein darj hai.`
          : balanceAfter === 0
          ? `₹${amount} payment record ho gaya. Hisaab clear (₹0) ho gaya.`
          : `₹${amount} payment record ho gaya. Baaki rashi ₹${balanceAfter}.`,
      payment: entry,
      balanceBefore,
      currentBalance: balanceAfter,
    });
  })
);

router.get(
  '/ledger/:farmerCode',
  asyncHandler(async (req, res) => {
    const farmerCode = String(req.params.farmerCode || '').trim().toUpperCase();
    const farmer = await Farmer.findOne({ farmerCode }).lean();
    if (!farmer) {
      throw new AppError('Farmer code nahi mila.', 404);
    }

    const { startDate, endDate, type } = req.query;
    const ledger = await buildFarmerRunningLedger(farmer._id, { startDate, endDate, type });

    res.json({
      farmer,
      currentBalance: ledger.currentBalance,
      entries: ledger.entries,
    });
  })
);

router.post(
  '/adjustment',
  asyncHandler(async (req, res) => {
    const farmerCode = String(req.body.farmerCode || '').trim().toUpperCase();
    const date = String(req.body.date || getTodayDateStr()).trim();
    const direction = req.body.direction; // 'credit' (increases dairy payable) | 'debit' (decreases payable)
    const amount = round2(Number(req.body.amount));
    const remarks = String(req.body.remarks || '').trim();

    if (!farmerCode) {
      throw new AppError('Farmer Code daalna zaroori hai.', 400);
    }
    if (!isValidDateStr(date)) {
      throw new AppError('Date sahi format (YYYY-MM-DD) mein honi chahiye.', 400);
    }
    if (!['credit', 'debit'].includes(direction)) {
      throw new AppError('Adjustment type credit ya debit chunein.', 400);
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new AppError('Amount 0 se zyada hona chahiye.', 400);
    }
    if (!remarks || remarks.length < 3) {
      throw new AppError('Adjustment ke liye reason/remark likhna zaroori hai.', 400);
    }

    const farmer = await Farmer.findOne({ farmerCode });
    if (!farmer) {
      throw new AppError('Farmer code nahi mila.', 404);
    }

    const signedAmount = direction === 'credit' ? amount : -amount;
    const cycle = getCycleInfo(date);

    const entry = await Ledger.create({
      farmer: farmer._id,
      farmerCode: farmer.farmerCode,
      date,
      entryTime: new Date(),
      type: 'adjustment',
      amount: signedAmount,
      remarks: `Adjustment (${direction === 'credit' ? '+' : '-'}): ${remarks}`,
      cycleKey: cycle.cycleKey,
      createdBy: req.user._id,
    });

    const currentBalance = await computeFarmerBalance(farmer._id);

    await recordAudit({
      actor: req.user,
      action: 'LEDGER_ADJUSTMENT',
      entityType: 'Ledger',
      entityId: entry._id,
      details: { farmerCode: farmer.farmerCode, date, direction, amount, remarks, currentBalance },
    });

    res.status(201).json({
      message: 'Adjustment entry ledger mein save ho gayi.',
      entry,
      currentBalance,
    });
  })
);

export default router;
