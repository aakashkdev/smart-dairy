import express from 'express';
import { RateChart } from '../models/RateChart.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { getTodayDateStr, isValidDateStr } from '../utils/cycleUtils.js';
import {
  getActiveRateChartForDate,
  lookupRateFromChart,
  round1,
  round2,
} from '../utils/rateUtils.js';
import { recordAudit } from '../utils/audit.js';

const router = express.Router();

router.use(authenticate);

router.get(
  '/',
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const charts = await RateChart.find().sort({ effectiveFrom: -1, createdAt: -1 }).lean();
    res.json({ rateCharts: charts });
  })
);

router.get(
  '/active',
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const date = req.query.date || getTodayDateStr();
    if (!isValidDateStr(date)) {
      throw new AppError('Invalid date format.', 400);
    }
    const chart = await getActiveRateChartForDate(date);
    if (!chart) {
      throw new AppError('Is date ke liye koi active rate chart nahi mila.', 404);
    }
    res.json({ rateChart: chart });
  })
);

router.get(
  '/lookup',
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const date = req.query.date || getTodayDateStr();
    const fat = Number(req.query.fat);
    const snf = Number(req.query.snf);

    if (!isValidDateStr(date)) {
      throw new AppError('Date sahi nahi hai.', 400);
    }
    if (!Number.isFinite(fat) || !Number.isFinite(snf) || fat <= 0 || snf <= 0) {
      throw new AppError('Sahi Fat aur SNF value daalein.', 400);
    }

    const chart = await getActiveRateChartForDate(date);
    if (!chart) {
      throw new AppError('Koi rate chart configure nahi hai.', 404);
    }

    const rate = lookupRateFromChart(chart, fat, snf);
    if (rate === null) {
      throw new AppError(
        `Rate chart mein Fat ${round1(fat)}% aur SNF ${round1(snf)}% ka rate nahi mila. App andaaze se rate nahi lagayega.`,
        422,
        'RATE_SLAB_NOT_FOUND'
      );
    }

    res.json({
      rate,
      rateChartId: chart._id,
      rateChartName: chart.name,
      effectiveFrom: chart.effectiveFrom,
      fat: round1(fat),
      snf: round1(snf),
    });
  })
);

router.post(
  '/',
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const name = String(req.body.name || '').trim();
    const effectiveFrom = String(req.body.effectiveFrom || getTodayDateStr()).trim();
    const notes = String(req.body.notes || '').trim();
    const rawSlabs = req.body.slabs;

    if (!name) {
      throw new AppError('Rate chart ka naam daalna zaroori hai.', 400);
    }
    if (!isValidDateStr(effectiveFrom)) {
      throw new AppError('Effective-from date YYYY-MM-DD honi chahiye.', 400);
    }
    if (!Array.isArray(rawSlabs) || rawSlabs.length === 0) {
      throw new AppError('Kam se kam ek Fat/SNF rate slab hona chahiye.', 400);
    }

    const seen = new Set();
    const slabs = [];
    for (const row of rawSlabs) {
      const fat = round1(Number(row.fat));
      const snf = round1(Number(row.snf));
      const rate = round2(Number(row.rate));
      if (!Number.isFinite(fat) || !Number.isFinite(snf) || !Number.isFinite(rate) || fat <= 0 || snf <= 0 || rate <= 0) {
        throw new AppError('Har slab mein valid Fat, SNF aur Rate (> 0) hona chahiye.', 400);
      }
      const key = `${fat.toFixed(1)}_${snf.toFixed(1)}`;
      if (seen.has(key)) {
        throw new AppError(`Duplicate slab: Fat ${fat} / SNF ${snf}`, 400);
      }
      seen.add(key);
      slabs.push({ fat, snf, rate });
    }

    const chart = await RateChart.create({
      name,
      effectiveFrom,
      slabs,
      notes,
      createdBy: req.user._id,
    });

    await recordAudit({
      actor: req.user,
      action: 'RATE_CHART_CREATED',
      entityType: 'RateChart',
      entityId: chart._id,
      details: { name, effectiveFrom, slabCount: slabs.length },
    });

    res.status(201).json({
      message: `Naya rate chart "${name}" (${effectiveFrom} se laagu) save ho gaya. Purani entries change nahi hongi.`,
      rateChart: chart,
    });
  })
);

export default router;
