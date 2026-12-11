import express from 'express';
import { Collection } from '../models/Collection.js';
import { Farmer } from '../models/Farmer.js';
import { Ledger } from '../models/Ledger.js';
import { nextSequentialSlipNumber } from '../models/Counter.js';
import { env } from '../config/env.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { withTransaction, sessionOpts } from '../config/db.js';
import { getTodayDateStr, isValidDateStr, getCycleInfo } from '../utils/cycleUtils.js';
import {
  getActiveRateChartForDate,
  lookupRateFromChart,
  toPaise,
  fromPaise,
  calculateMilkAmountPaise,
  round1,
  round2,
} from '../utils/rateUtils.js';
import { recordAudit } from '../utils/audit.js';
import { evaluateMilkQualityAnomaly } from '../utils/anomalyUtils.js';

const router = express.Router();

router.use(authenticate, requireRole('admin'));

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { date, startDate, endDate, session, farmerCode, status } = req.query;
    const filter = {};

    if (date) filter.date = date;
    if (startDate || endDate) {
      filter.date = {};
      if (startDate) filter.date.$gte = startDate;
      if (endDate) filter.date.$lte = endDate;
    }
    if (session && session !== 'all') filter.session = session;
    if (farmerCode) filter.farmerCode = String(farmerCode).trim().toUpperCase();
    if (status && status !== 'all') filter.status = status;

    const collections = await Collection.find(filter)
      .populate('farmer', 'name village mobile farmerCode')
      .sort({ date: -1, entryTime: -1 })
      .limit(500)
      .lean();

    res.json({ collections });
  })
);

router.get(
  '/today-summary',
  asyncHandler(async (req, res) => {
    const date = req.query.date || getTodayDateStr();
    const active = await Collection.find({ date, status: 'active' }).lean();

    const summary = {
      date,
      totalLitres: 0,
      totalAmount: 0,
      totalEntries: active.length,
      morning: { litres: 0, amount: 0, entries: 0 },
      evening: { litres: 0, amount: 0, entries: 0 },
    };

    for (const c of active) {
      const l = Number(c.litres);
      const a = Number(c.amount);
      summary.totalLitres += l;
      summary.totalAmount += a;
      if (c.session === 'Morning') {
        summary.morning.litres += l;
        summary.morning.amount += a;
        summary.morning.entries += 1;
      } else {
        summary.evening.litres += l;
        summary.evening.amount += a;
        summary.evening.entries += 1;
      }
    }

    summary.totalLitres = round2(summary.totalLitres);
    summary.totalAmount = round2(summary.totalAmount);
    summary.morning.litres = round2(summary.morning.litres);
    summary.morning.amount = round2(summary.morning.amount);
    summary.evening.litres = round2(summary.evening.litres);
    summary.evening.amount = round2(summary.evening.amount);

    res.json({ summary });
  })
);

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const farmerCode = String(req.body.farmerCode || '').trim().toUpperCase();
    const date = String(req.body.date || getTodayDateStr()).trim();
    const sessionType = req.body.session;
    const litres = round2(Number(req.body.litres));
    const fat = round1(Number(req.body.fat));
    const snf = round1(Number(req.body.snf));
    const idempotencyKey = req.body.idempotencyKey ? String(req.body.idempotencyKey).trim() : undefined;
    const confirmDuplicate = Boolean(req.body.confirmDuplicate);
    const confirmAnomaly = Boolean(req.body.confirmAnomaly);

    if (!farmerCode) {
      throw new AppError('Farmer Code daalna zaroori hai.', 400);
    }
    if (!isValidDateStr(date)) {
      throw new AppError('Date sahi format (YYYY-MM-DD) mein honi chahiye.', 400);
    }
    if (!['Morning', 'Evening'].includes(sessionType)) {
      throw new AppError('Session Morning ya Evening chunein.', 400);
    }
    const { minLitres, maxLitres, minFat, maxFat, minSnf, maxSnf } = env.collectionRanges;
    if (!Number.isFinite(litres) || litres < minLitres || litres > maxLitres) {
      throw new AppError(
        `Milk quantity (Litres) ${minLitres} se ${maxLitres} Ltr ke beech honi chahiye.`,
        400
      );
    }
    if (!Number.isFinite(fat) || fat < minFat || fat > maxFat) {
      throw new AppError(`Fat % ${minFat} se ${maxFat} ke beech hona chahiye.`, 400);
    }
    if (!Number.isFinite(snf) || snf < minSnf || snf > maxSnf) {
      throw new AppError(`SNF % ${minSnf} se ${maxSnf} ke beech hona chahiye.`, 400);
    }
    const machineAmount =
      req.body.machineAmount !== undefined && req.body.machineAmount !== null && req.body.machineAmount !== ''
        ? round2(Number(req.body.machineAmount))
        : null;

    // Prevent double-click duplicate submission via idempotency key
    if (idempotencyKey) {
      const existingByKey = await Collection.findOne({ idempotencyKey })
        .populate('farmer', 'name village mobile farmerCode')
        .lean();
      if (existingByKey) {
        return res.status(200).json({
          message: 'Entry pehle hi save ho chuki hai.',
          duplicateRequest: true,
          collection: existingByKey,
        });
      }
    }

    const farmer = await Farmer.findOne({ farmerCode });
    if (!farmer) {
      throw new AppError('Farmer code nahi mila.', 404);
    }
    if (!farmer.isActive) {
      throw new AppError(`Farmer ${farmerCode} abhi inactive hai.`, 400);
    }

    // Check same farmer + date + session duplicate warning
    const existingSameSessionCount = await Collection.countDocuments({
      farmer: farmer._id,
      date,
      session: sessionType,
      status: 'active',
    });

    if (existingSameSessionCount > 0 && !confirmDuplicate) {
      return res.status(409).json({
        code: 'DUPLICATE_SESSION_CONFIRM_REQUIRED',
        message: `${farmer.name} (${farmerCode}) ki ${date} (${sessionType}) ki entry pehle se maujood hai. Kya aap doosri entry save karna chahte hain?`,
        existingCount: existingSameSessionCount,
      });
    }

    const rateChart = await getActiveRateChartForDate(date);
    if (!rateChart) {
      throw new AppError('Is date ke liye koi active rate chart nahi mila.', 400);
    }

    const rate = lookupRateFromChart(rateChart, fat, snf);
    if (rate === null) {
      throw new AppError(
        `Rate chart mein Fat ${fat}% aur SNF ${snf}% ka rate nahi mila. Andaaze se rate nahi lagaya jayega.`,
        422,
        'RATE_SLAB_NOT_FOUND'
      );
    }

    const ratePaise = toPaise(rate);
    const amountPaise = calculateMilkAmountPaise(litres, ratePaise);
    const amount = fromPaise(amountPaise);
    const cycle = getCycleInfo(date);

    // Rule-based Milk Quality Anomaly check (30-day active average, >= 10 entries, or out-of-range)
    const anomaly = await evaluateMilkQualityAnomaly({
      farmerId: farmer._id,
      date,
      fat,
      snf,
    });

    if (anomaly.hasAlert && !anomaly.suppressPrompt && !confirmAnomaly) {
      return res.status(409).json({
        code: 'QUALITY_ANOMALY_CONFIRM_REQUIRED',
        message: anomaly.message,
        anomaly,
      });
    }

    const slipNumber = await nextSequentialSlipNumber(date);

    const anomalyAlertDoc = anomaly.hasAlert
      ? {
          hasAlert: true,
          type: anomaly.type,
          message: anomaly.message,
          avgFat: anomaly.avgFat,
          avgSnf: anomaly.avgSnf,
          fatDiffPct: anomaly.fatDiffPct,
          snfDiffPct: anomaly.snfDiffPct,
          sampleCount: anomaly.sampleCount,
          acknowledged: confirmAnomaly || anomaly.suppressPrompt,
        }
      : {
          hasAlert: false,
          type: '',
          message: '',
          avgFat: anomaly.avgFat,
          avgSnf: anomaly.avgSnf,
          fatDiffPct: anomaly.fatDiffPct,
          snfDiffPct: anomaly.snfDiffPct,
          sampleCount: anomaly.sampleCount,
          acknowledged: false,
        };

    const created = await withTransaction(async (dbSession) => {
      const [col] = await Collection.create(
        [
          {
            date,
            entryTime: new Date(),
            session: sessionType,
            farmer: farmer._id,
            farmerCode: farmer.farmerCode,
            litres,
            fat,
            snf,
            rate,
            ratePaise,
            amount,
            amountPaise,
            machineAmount,
            rateChartId: rateChart._id,
            rateChartVersion: rateChart.name,
            cycleKey: cycle.cycleKey,
            status: 'active',
            idempotencyKey,
            slipNumber,
            anomalyAlert: anomalyAlertDoc,
            createdBy: req.user._id,
          },
        ],
        sessionOpts(dbSession)
      );

      await Ledger.create(
        [
          {
            farmer: farmer._id,
            farmerCode: farmer.farmerCode,
            date,
            entryTime: col.entryTime,
            type: 'milk_credit',
            amount,
            remarks: `${sessionType} Milk: ${litres} Ltr @ ₹${rate}/L (Fat ${fat}%, SNF ${snf}%)`,
            cycleKey: cycle.cycleKey,
            referenceModel: 'Collection',
            referenceId: col._id,
            idempotencyKey: idempotencyKey ? `col-${idempotencyKey}` : undefined,
            createdBy: req.user._id,
          },
        ],
        sessionOpts(dbSession)
      );

      await recordAudit({
        actor: req.user,
        action: 'COLLECTION_CREATED',
        entityType: 'Collection',
        entityId: col._id,
        details: {
          slipNumber,
          farmerCode: farmer.farmerCode,
          date,
          session: sessionType,
          litres,
          fat,
          snf,
          rate,
          amount,
          amountPaise,
          machineAmount,
          rateChartVersion: rateChart.name,
          duplicateConfirmed: confirmDuplicate,
        },
        session: dbSession,
      });

      return col;
    });

    const populated = await Collection.findById(created._id)
      .populate('farmer', 'name village mobile farmerCode')
      .lean();

    res.status(201).json({
      message: 'Milk collection entry save ho gayi.',
      collection: populated,
    });
  })
);

router.post(
  '/:id/cancel',
  asyncHandler(async (req, res) => {
    const reason = String(req.body.reason || '').trim();
    if (!reason || reason.length < 3) {
      throw new AppError('Entry cancel karne ke liye sahi reason likhna zaroori hai.', 400);
    }

    const col = await Collection.findById(req.params.id);
    if (!col) {
      throw new AppError('Collection entry nahi mili.', 404);
    }
    if (col.status === 'cancelled') {
      throw new AppError('Yeh entry pehle hi cancel ho chuki hai.', 400);
    }

    await withTransaction(async (dbSession) => {
      col.status = 'cancelled';
      col.cancelReason = reason;
      col.cancelledAt = new Date();
      col.cancelledBy = req.user._id;
      await col.save(sessionOpts(dbSession));

      await Ledger.create(
        [
          {
            farmer: col.farmer,
            farmerCode: col.farmerCode,
            date: col.date,
            entryTime: new Date(),
            type: 'cancellation_reversal',
            amount: -round2(col.amount),
            remarks: `Cancelled ${col.session} Milk (${col.litres} Ltr) - Reason: ${reason}`,
            cycleKey: col.cycleKey,
            referenceModel: 'Collection',
            referenceId: col._id,
            createdBy: req.user._id,
          },
        ],
        sessionOpts(dbSession)
      );

      await recordAudit({
        actor: req.user,
        action: 'COLLECTION_CANCELLED',
        entityType: 'Collection',
        entityId: col._id,
        details: {
          farmerCode: col.farmerCode,
          date: col.date,
          session: col.session,
          amountReversed: col.amount,
          reason,
        },
        session: dbSession,
      });
    });

    res.json({
      message: 'Entry cancel kar di gayi aur ledger mein reversal entry jud gayi. Ab aap nayi sahi entry bana sakte hain.',
      collection: col,
    });
  })
);

export default router;
