import express from 'express';
import { Farmer } from '../models/Farmer.js';
import { Collection } from '../models/Collection.js';
import { Ledger } from '../models/Ledger.js';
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

async function getFarmerAllTimeStats(farmerId) {
  const [colAgg, payAgg] = await Promise.all([
    Collection.aggregate([
      { $match: { farmer: farmerId, status: 'active' } },
      {
        $group: {
          _id: null,
          totalLitres: { $sum: '$litres' },
          totalAmount: { $sum: '$amount' },
          totalEntries: { $sum: 1 },
        },
      },
    ]),
    Ledger.aggregate([
      { $match: { farmer: farmerId, type: 'payment' } },
      {
        $group: {
          _id: null,
          totalPaidAllTime: { $sum: { $abs: '$amount' } },
        },
      },
    ]),
  ]);

  return {
    totalLitres: round2(colAgg[0]?.totalLitres || 0),
    totalAmount: round2(colAgg[0]?.totalAmount || 0),
    totalEntries: colAgg[0]?.totalEntries || 0,
    totalPaidAllTime: round2(payAgg[0]?.totalPaidAllTime || 0),
  };
}

function formatRupeesHindi(val) {
  const n = Math.abs(round2(val));
  return Number.isInteger(n) ? `${n} रुपये` : `${n.toFixed(2)} रुपये`;
}

function resolveHindiVoiceIntent(rawText, stats) {
  const q = String(rawText || '').toLowerCase().trim();

  const hasAny = (words) => words.some((w) => q.includes(w));

  // 1. Today's milk
  if (hasAny(['आज', 'aaj', 'today', 'todays'])) {
    return {
      intent: 'today_milk',
      answerText: `आज आपका कुल ${stats.today.litres} लीटर दूध जमा हुआ है, जिसकी राशि ${formatRupeesHindi(stats.today.amount)} है।`,
    };
  }

  // 2. Advance balance
  if (hasAny(['एडवांस', 'advance', 'अग्रिम', 'udhar', 'उधार'])) {
    const adv = stats.overallBalance < 0 ? Math.abs(stats.overallBalance) : 0;
    return {
      intent: 'advance_balance',
      answerText:
        adv > 0
          ? `आपके खाते में ${formatRupeesHindi(adv)} एडवांस दर्ज है, जो आगे के दूध के हिसाब में अपने आप समायोजित होगा।`
          : `आपके खाते में अभी कोई एडवांस नहीं है।`,
    };
  }

  // 3. Remaining dues
  if (hasAny(['बाकी', 'baki', 'baaki', 'due', 'बकाया', 'bakaya', 'lena', 'लेना'])) {
    const due = stats.overallBalance > 0 ? stats.overallBalance : 0;
    const adv = stats.overallBalance < 0 ? Math.abs(stats.overallBalance) : 0;
    return {
      intent: 'remaining_dues',
      answerText:
        due > 0
          ? `आपका कुल बाकी पैसा ${formatRupeesHindi(due)} है जो डेयरी से मिलना है।`
          : adv > 0
          ? `आपका कोई बाकी पैसा नहीं है, बल्कि ${formatRupeesHindi(adv)} एडवांस में है।`
          : `आपका हिसाब बिल्कुल साफ है, कोई पैसा बाकी नहीं है।`,
    };
  }

  // 4. Total amount paid
  if (hasAny(['मिला', 'mila', 'paid', 'payment', 'पेमेंट', 'भुगतान', 'bhugtan', 'दिया', 'diya'])) {
    return {
      intent: 'total_paid',
      answerText: `इस 10-दिन के साइकिल में आपको ${formatRupeesHindi(stats.currentCycle.cyclePaid)} मिले हैं, और अब तक कुल ${formatRupeesHindi(stats.allTime.totalPaidAllTime)} का भुगतान हो चुका है।`,
    };
  }

  // 5. Current 10-day cycle milk
  if (hasAny(['साइकिल', 'cycle', '10 दिन', 'das din', 'is cycle', 'इस साइकिल'])) {
    return {
      intent: 'cycle_milk',
      answerText: `इस 10-दिन के साइकिल (${stats.currentCycle.label}) में आपका ${stats.currentCycle.totalLitres} लीटर दूध जमा हुआ है, जिसकी राशि ${formatRupeesHindi(stats.currentCycle.grossPayable)} बनती है।`,
    };
  }

  // 6. Total payable amount
  if (hasAny(['payable', 'बनता', 'banta', 'राशि', 'rashi', 'पैसा', 'paisa', 'paise', 'पैसे', 'hisab', 'हिसाब'])) {
    return {
      intent: 'total_payable',
      answerText: `इस साइकिल में आपका कुल देय (Payable) ${formatRupeesHindi(stats.currentCycle.grossPayable)} बनता है। अभी आपका नेट बैलेंस ${
        stats.overallBalance > 0
          ? `${formatRupeesHindi(stats.overallBalance)} बाकी है`
          : stats.overallBalance < 0
          ? `${formatRupeesHindi(Math.abs(stats.overallBalance))} एडवांस है`
          : `शून्य (क्लियर) है`
      }।`,
    };
  }

  // 7. Total milk collected (all time + cycle)
  if (hasAny(['दूध', 'doodh', 'milk', 'total', 'कुल', 'kul', 'लीटर', 'litre', 'liter'])) {
    return {
      intent: 'total_milk',
      answerText: `अब तक आपका कुल ${stats.allTime.totalLitres} लीटर दूध जमा हुआ है। इस साइकिल में ${stats.currentCycle.totalLitres} लीटर और आज ${stats.today.litres} लीटर दूध जमा हुआ है।`,
    };
  }

  return {
    intent: 'summary_fallback',
    answerText: `नमस्ते ${stats.farmer.name} जी। आज का दूध ${stats.today.litres} लीटर, इस साइकिल का दूध ${stats.currentCycle.totalLitres} लीटर (राशि ${formatRupeesHindi(stats.currentCycle.grossPayable)}), और ${
      stats.overallBalance > 0
        ? `बाकी पैसा ${formatRupeesHindi(stats.overallBalance)}`
        : stats.overallBalance < 0
        ? `एडवांस ${formatRupeesHindi(Math.abs(stats.overallBalance))}`
        : `हिसाब बिल्कुल क्लियर`
    } है।`,
  };
}

router.get(
  '/dashboard',
  asyncHandler(async (req, res) => {
    const farmerId = req.user.farmerId;
    const today = getTodayDateStr();
    const currentCycle = getCycleInfo(today);

    const [farmer, todayEntries, cycleSummary, recentEntries, overallBalance, allTime] =
      await Promise.all([
        Farmer.findById(farmerId).lean(),
        Collection.find({ farmer: farmerId, date: today, status: 'active' }).sort({ entryTime: -1 }).lean(),
        computeCycleSummary(farmerId, currentCycle.cycleKey),
        Collection.find({ farmer: farmerId, status: 'active' })
          .sort({ date: -1, entryTime: -1 })
          .limit(6)
          .lean(),
        computeFarmerBalance(farmerId),
        getFarmerAllTimeStats(farmerId),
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
      allTime,
      overallBalance,
      recentEntries,
      recentCycles: listRecentCycles(6, today),
    });
  })
);

router.post(
  '/voice-query',
  asyncHandler(async (req, res) => {
    const farmerId = req.user.farmerId;
    const question = String(req.body.question || '').trim();
    if (!question) {
      throw new AppError('Kripya apna sawal bolein ya chunein.', 400);
    }

    const today = getTodayDateStr();
    const currentCycle = getCycleInfo(today);

    const [farmer, todayEntries, cycleSummary, overallBalance, allTime] = await Promise.all([
      Farmer.findById(farmerId).lean(),
      Collection.find({ farmer: farmerId, date: today, status: 'active' }).lean(),
      computeCycleSummary(farmerId, currentCycle.cycleKey),
      computeFarmerBalance(farmerId),
      getFarmerAllTimeStats(farmerId),
    ]);

    if (!farmer) {
      throw new AppError('Farmer profile nahi mila.', 404);
    }

    const stats = {
      farmer,
      today: {
        litres: round2(todayEntries.reduce((s, e) => s + Number(e.litres), 0)),
        amount: round2(todayEntries.reduce((s, e) => s + Number(e.amount), 0)),
      },
      currentCycle: {
        ...currentCycle,
        totalLitres: cycleSummary.totalLitres,
        grossPayable: cycleSummary.grossPayable,
        cyclePaid: cycleSummary.cyclePaid,
      },
      allTime,
      overallBalance,
    };

    const resolved = resolveHindiVoiceIntent(question, stats);

    res.json({
      question,
      intent: resolved.intent,
      answerText: resolved.answerText,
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
