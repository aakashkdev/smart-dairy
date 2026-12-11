import express from 'express';
import multer from 'multer';
import { RateChart } from '../models/RateChart.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { getTodayDateStr, isValidDateStr } from '../utils/cycleUtils.js';
import {
  getActiveRateChartForDate,
  lookupRateFromChart,
  validateAndNormalizeSlabs,
  compareRateCharts,
  round1,
} from '../utils/rateUtils.js';
import { parseRateChartFile } from '../utils/rateImportParser.js';
import { recordAudit } from '../utils/audit.js';

const router = express.Router();

const ALLOWED_EXTENSIONS = new Set(['xlsx', 'xls', 'csv', 'pdf', 'jpg', 'jpeg', 'png']);
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB max
  fileFilter: (_req, file, cb) => {
    const ext = (file.originalname || '').split('.').pop().toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      return cb(new AppError('Sirf .xlsx, .csv, .pdf, .jpg, .png files hi upload ki ja sakti hain.', 400));
    }
    cb(null, true);
  },
});

router.use(authenticate);

router.get(
  '/',
  requireRole('admin'),
  asyncHandler(async (_req, res) => {
    const charts = await RateChart.find()
      .populate('approvedBy', 'name username')
      .sort({ effectiveFrom: -1, effectiveTime: -1, createdAt: -1 })
      .lean();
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

// Upload & Extract Preview (does NOT activate until Admin approves)
router.post(
  '/import/preview',
  requireRole('admin'),
  upload.single('file'),
  asyncHandler(async (req, res) => {
    if (!req.file) {
      throw new AppError('Kripya rate chart file (.xlsx, .csv, .pdf, .jpg, .png) upload karein.', 400);
    }

    const extracted = await parseRateChartFile({
      buffer: req.file.buffer,
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
    });

    const today = getTodayDateStr();
    const currentActive = await getActiveRateChartForDate(today);
    const comparison = compareRateCharts(extracted.slabs, currentActive);

    await recordAudit({
      actor: req.user,
      action: 'RATE_CHART_IMPORT_PREVIEWED',
      entityType: 'RateChart',
      details: {
        fileName: req.file.originalname,
        extractionMethod: extracted.extractionMethod,
        extractedCount: extracted.slabs.length,
        errorCount: extracted.errors.length,
      },
    });

    res.json({
      fileName: req.file.originalname,
      fileSize: req.file.size,
      extractionMethod: extracted.extractionMethod,
      layout: extracted.layout,
      uncertain: extracted.uncertain,
      slabs: extracted.slabs,
      errors: extracted.errors,
      warnings: extracted.warnings,
      rawTextSnippet: extracted.rawTextSnippet || '',
      comparison,
      uploadedAt: new Date().toISOString(),
    });
  })
);

// Approve & Activate Imported Rate Chart (re-validates all slabs on backend!)
router.post(
  '/import/approve',
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const name = String(req.body.name || '').trim();
    const effectiveFrom = String(req.body.effectiveFrom || getTodayDateStr()).trim();
    const effectiveTime = String(req.body.effectiveTime || '00:00').trim();
    const notes = String(req.body.notes || '').trim();
    const source = String(req.body.source || 'import').trim();
    const sourceFileName = String(req.body.sourceFileName || '').trim();
    const extractionMethod = String(req.body.extractionMethod || 'import').trim();
    const warnings = Array.isArray(req.body.warnings) ? req.body.warnings.map(String) : [];

    if (!name) {
      throw new AppError('Rate chart ka naam daalna zaroori hai.', 400);
    }
    if (!isValidDateStr(effectiveFrom)) {
      throw new AppError('Effective-from date YYYY-MM-DD honi chahiye.', 400);
    }
    if (!/^\d{2}:\d{2}$/.test(effectiveTime)) {
      throw new AppError('Effective time HH:MM format mein hona chahiye.', 400);
    }

    const slabs = validateAndNormalizeSlabs(req.body.slabs);
    const now = new Date();

    const chart = await RateChart.create({
      name,
      effectiveFrom,
      effectiveTime,
      status: 'approved',
      source,
      sourceFileName,
      uploadedAt: req.body.uploadedAt ? new Date(req.body.uploadedAt) : now,
      approvedAt: now,
      approvedBy: req.user._id,
      validationSummary: {
        slabCount: slabs.length,
        warnings,
        extractionMethod,
      },
      slabs,
      notes,
      createdBy: req.user._id,
    });

    await recordAudit({
      actor: req.user,
      action: 'RATE_CHART_APPROVED',
      entityType: 'RateChart',
      entityId: chart._id,
      details: {
        name,
        effectiveFrom,
        effectiveTime,
        source,
        sourceFileName,
        slabCount: slabs.length,
      },
    });

    res.status(201).json({
      message: `Rate chart "${name}" approve hokar ${effectiveFrom} (${effectiveTime}) se activate ho gaya. Purani milk entries aur payments nahi badlengi.`,
      rateChart: chart,
    });
  })
);

// Existing manual/builder rate chart creation (preserved 100%)
router.post(
  '/',
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const name = String(req.body.name || '').trim();
    const effectiveFrom = String(req.body.effectiveFrom || getTodayDateStr()).trim();
    const effectiveTime = String(req.body.effectiveTime || '00:00').trim();
    const notes = String(req.body.notes || '').trim();
    const slabs = validateAndNormalizeSlabs(req.body.slabs);

    if (!name) {
      throw new AppError('Rate chart ka naam daalna zaroori hai.', 400);
    }
    if (!isValidDateStr(effectiveFrom)) {
      throw new AppError('Effective-from date YYYY-MM-DD honi chahiye.', 400);
    }

    const chart = await RateChart.create({
      name,
      effectiveFrom,
      effectiveTime,
      status: 'approved',
      source: 'manual',
      approvedAt: new Date(),
      approvedBy: req.user._id,
      validationSummary: {
        slabCount: slabs.length,
        warnings: [],
        extractionMethod: 'manual',
      },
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
