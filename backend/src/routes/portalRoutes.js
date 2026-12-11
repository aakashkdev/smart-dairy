import express from 'express';
import { Farmer } from '../models/Farmer.js';
import { Collection } from '../models/Collection.js';
import { authenticate, requireRole, requirePinChanged } from '../middleware/auth.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import {
  getTodayDateStr,
  getCycleInfo,
  getCycleBounds,
  listRecentCycles,
} from '../utils/cycleUtils.js';
import {
  computeCycleSummary,
  buildFarmerRunningLedger,
  computeFarmerBalance,
} from '../utils/ledgerUtils.js';
import { round2 } from '../utils/rateUtils.js';

const router = express.Router();

// Strict farmer isolation: ALL routes use req.user.farmerId from verified JWT ONLY.
router.use(authenticate, requireRole('farmer'), requirePinChanged);

router.get(
  '/dashboard',
  asyncHandler(async (req, res) => {
    const farmerId = req.user.farmerId;
    const today = getTodayDateStr();
    const currentCycle = getCycleInfo(today);

    const [farmer, todayEntries, cycleSummary, recentEntries, overallBalance] = await Promise.all([
      Farmer.findById(farmerId).lean(),
      Collection.find({ farmer: farmerId, date: today, status: 'active' }).sort({ entryTime: -1 }).lean(),
      computeCycleSummary(farmerId, currentCycle.cycleKey),
      Collection.find({ farmer: farmerId, status: 'active' })
        .sort({ date: -1, entryTime: -1 })
        .limit(6)
        .lean(),
      computeFarmerBalance(farmerId),
    ]);

    if (!farmer) {
      throw new AppError('Farmer profile nahi mila.', 404);
    }

    const todayLitres = round2(todayEntries.reduce((s, e) => s + Number(e.litres), 0));
    const todayAmount = round2(todayEntries.reduce((s, e) => s + Number(e.amount), 0));

    res.json({
      farmer: {
        farmerCode: farmer.farmerCode,
        name: farmer.name,
        village: farmer.village,
        mobile: farmer.mobile,
        joinedOn: farmer.joinedOn,
      },
      today: {
        date: today,
        litres: todayLitres,
        amount: todayAmount,
        entries: todayEntries,
      },
      currentCycle: {
        ...currentCycle,
        totalLitres: cycleSummary.totalLitres,
        grossPayable: cycleSummary.grossPayable,
        cyclePaid: cycleSummary.cyclePaid,
        netCycleBalance: cycleSummary.netCycleBalance,
        previousBalance: cycleSummary.previousBalance,
      },
      overallBalance,
      recentEntries,
      recentCycles: listRecentCycles(6, today),
    });
  })
);

router.get(
  '/collections',
  asyncHandler(async (req, res) => {
    const farmerId = req.user.farmerId;
    const { cycleKey, startDate, endDate, session } = req.query;

    const filter = { farmer: farmerId, status: 'active' };
    if (cycleKey) {
      const bounds = getCycleBounds(cycleKey);
      filter.date = { $gte: bounds.startDate, $lte: bounds.endDate };
    } else if (startDate || endDate) {
      filter.date = {};
      if (startDate) filter.date.$gte = startDate;
      if (endDate) filter.date.$lte = endDate;
    }

    if (session && session !== 'all') {
      filter.session = session;
    }

    const collections = await Collection.find(filter)
      .sort({ date: -1, entryTime: -1 })
      .limit(200)
      .lean();

    let totalLitres = 0;
    let totalAmount = 0;
    let fatW = 0;
    let snfW = 0;
    for (const c of collections) {
      const l = Number(c.litres);
      totalLitres += l;
      totalAmount += Number(c.amount);
      fatW += l * Number(c.fat);
      snfW += l * Number(c.snf);
    }
    totalLitres = round2(totalLitres);

    res.json({
      collections,
      summary: {
        totalLitres,
        totalAmount: round2(totalAmount),
        weightedAvgFat: totalLitres > 0 ? round2(fatW / totalLitres) : 0,
        weightedAvgSnf: totalLitres > 0 ? round2(snfW / totalLitres) : 0,
      },
      recentCycles: listRecentCycles(6, getTodayDateStr()),
    });
  })
);

router.get(
  '/ledger',
  asyncHandler(async (req, res) => {
    const farmerId = req.user.farmerId;
    const today = getTodayDateStr();
    const cycleKey = req.query.cycleKey || getCycleInfo(today).cycleKey;
    const type = req.query.type || 'all';

    const [ledger, cycleSummary] = await Promise.all([
      buildFarmerRunningLedger(farmerId, { type }),
      computeCycleSummary(farmerId, cycleKey),
    ]);

    res.json({
      currentBalance: ledger.currentBalance,
      entries: ledger.entries,
      cycleSummary,
      recentCycles: listRecentCycles(6, today),
    });
  })
);

router.get(
  '/profile',
  asyncHandler(async (req, res) => {
    const farmer = await Farmer.findById(req.user.farmerId).lean();
    if (!farmer) {
      throw new AppError('Farmer profile nahi mila.', 404);
    }
    res.json({
      profile: {
        farmerCode: farmer.farmerCode,
        name: farmer.name,
        mobile: farmer.mobile,
        village: farmer.village,
        joinedOn: farmer.joinedOn,
        isActive: farmer.isActive,
      },
    });
  })
);

export default router;
