import express from 'express';
import { Farmer } from '../models/Farmer.js';
import { Collection } from '../models/Collection.js';
import { Ledger } from '../models/Ledger.js';
import { Dispatch } from '../models/Dispatch.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { asyncHandler, AppError } from '../middleware/errorHandler.js';
import {
  getTodayDateStr,
  getCycleInfo,
  getCycleBounds,
  listRecentCycles,
  isValidDateStr,
} from '../utils/cycleUtils.js';
import { getAllFarmersBalancesMap } from '../utils/ledgerUtils.js';
import { round2 } from '../utils/rateUtils.js';

const router = express.Router();

router.use(authenticate, requireRole('admin'));

router.get(
  '/dashboard',
  asyncHandler(async (req, res) => {
    const today = req.query.date && isValidDateStr(req.query.date) ? req.query.date : getTodayDateStr();

    // Last 10 days range for chart trend
    const endDt = new Date(`${today}T00:00:00`);
    const startDt = new Date(endDt);
    startDt.setDate(startDt.getDate() - 9);
    const start10Str = `${startDt.getFullYear()}-${String(startDt.getMonth() + 1).padStart(2, '0')}-${String(
      startDt.getDate()
    ).padStart(2, '0')}`;

    const currentCycle = getCycleInfo(today);

    // Previous 7 days range (today - 7 to today - 1)
    const prev7StartDt = new Date(endDt);
    prev7StartDt.setDate(prev7StartDt.getDate() - 7);
    const prev7EndDt = new Date(endDt);
    prev7EndDt.setDate(prev7EndDt.getDate() - 1);
    const fmtDate = (d) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const prev7StartStr = fmtDate(prev7StartDt);
    const prev7EndStr = fmtDate(prev7EndDt);

    const [
      todayCollections,
      activeFarmers,
      balancesMap,
      todayDispatches,
      trendCollections,
      cycleTopAgg,
      prev7Collections,
    ] = await Promise.all([
      Collection.find({ date: today, status: 'active' }).lean(),
      Farmer.find({ isActive: true }).select('farmerCode name village mobile').sort({ farmerCode: 1 }).lean(),
      getAllFarmersBalancesMap(),
      Dispatch.find({ date: today }).sort({ dispatchTime: -1 }).lean(),
      Collection.find({ date: { $gte: start10Str, $lte: today }, status: 'active' }).lean(),
      Collection.aggregate([
        {
          $match: {
            date: { $gte: currentCycle.startDate, $lte: currentCycle.endDate },
            status: 'active',
          },
        },
        {
          $group: {
            _id: '$farmer',
            farmerCode: { $first: '$farmerCode' },
            totalLitres: { $sum: '$litres' },
            totalAmount: { $sum: '$amount' },
          },
        },
        { $sort: { totalLitres: -1 } },
        { $limit: 5 },
      ]),
      Collection.find({ date: { $gte: prev7StartStr, $lte: prev7EndStr }, status: 'active' })
        .select('litres date')
        .lean(),
    ]);

    const activeFarmersCount = activeFarmers.length;

    let todayLitres = 0;
    let todayAmount = 0;
    let morningLitres = 0;
    let morningAmount = 0;
    let eveningLitres = 0;
    let eveningAmount = 0;

    for (const c of todayCollections) {
      todayLitres += Number(c.litres);
      todayAmount += Number(c.amount);
      if (c.session === 'Morning') {
        morningLitres += Number(c.litres);
        morningAmount += Number(c.amount);
      } else {
        eveningLitres += Number(c.litres);
        eveningAmount += Number(c.amount);
      }
    }

    let pendingDuesPaise = 0;
    let totalAdvancePaise = 0;
    const dueEntriesPaise = [];
    for (const [fId, bal] of balancesMap.entries()) {
      const paise = Math.round(Number(bal || 0) * 100);
      if (paise > 0) {
        pendingDuesPaise += paise;
        dueEntriesPaise.push({ farmerId: fId, balancePaise: paise });
      }
      if (paise < 0) totalAdvancePaise += Math.abs(paise);
    }
    const pendingDuesTotal = pendingDuesPaise / 100;
    const totalAdvanceGiven = totalAdvancePaise / 100;

    // Insight 1: Today vs previous 7-day average
    const prev7TotalLitres = round2(prev7Collections.reduce((s, c) => s + Number(c.litres || 0), 0));
    const has7DayData = prev7Collections.length > 0 && prev7TotalLitres > 0;
    const prev7AvgLitres = has7DayData ? round2(prev7TotalLitres / 7) : 0;
    const milkDiffPct =
      has7DayData && prev7AvgLitres > 0
        ? round2(((todayLitres - prev7AvgLitres) / prev7AvgLitres) * 100)
        : null;

    // Insight 2: Active farmers who didn't come today
    const todayFarmerIds = new Set(todayCollections.map((c) => String(c.farmer)));
    const absentFarmers = activeFarmers.filter((f) => !todayFarmerIds.has(String(f._id)));

    // Insight 3: Top 5 farmers with highest pending dues (integer paise)
    const activeMap = new Map(activeFarmers.map((f) => [String(f._id), f]));
    dueEntriesPaise.sort((a, b) => b.balancePaise - a.balancePaise);
    const topDueIds = dueEntriesPaise.slice(0, 5);
    const missingDueIds = topDueIds
      .filter((d) => !activeMap.has(d.farmerId))
      .map((d) => d.farmerId);
    const extraDueDocs = missingDueIds.length
      ? await Farmer.find({ _id: { $in: missingDueIds } }).select('farmerCode name village').lean()
      : [];
    for (const doc of extraDueDocs) {
      activeMap.set(String(doc._id), doc);
    }
    const topDueFarmers = topDueIds.map((d) => {
      const f = activeMap.get(d.farmerId);
      return {
        farmerCode: f?.farmerCode || '',
        name: f?.name || '',
        village: f?.village || '',
        balancePaise: d.balancePaise,
        balanceRupees: d.balancePaise / 100,
      };
    });

    // Insight 4: Today's dispatch difference
    const totalDispatchedToday = round2(
      todayDispatches.reduce((s, d) => s + Number(d.dispatchedLitres || 0), 0)
    );
    const totalCollectedSnapshotToday = round2(
      todayDispatches.reduce((s, d) => s + Number(d.collectedLitresSnapshot || 0), 0)
    );
    const dispatchDiffToday = round2(totalDispatchedToday - totalCollectedSnapshotToday);
    const flaggedDispatchesToday = todayDispatches.filter((d) => d.status === 'flagged');

    // Insight 5: Today's quality anomaly alerts
    const todayAnomalies = todayCollections
      .filter((c) => c.anomalyAlert?.hasAlert)
      .map((c) => ({
        _id: c._id,
        farmerCode: c.farmerCode,
        session: c.session,
        fat: c.fat,
        snf: c.snf,
        type: c.anomalyAlert.type,
        message: c.anomalyAlert.message,
        avgFat: c.anomalyAlert.avgFat,
        avgSnf: c.anomalyAlert.avgSnf,
      }));

    // Build 10-day chart points
    const trendMap = new Map();
    for (let i = 0; i < 10; i += 1) {
      const d = new Date(startDt);
      d.setDate(startDt.getDate() + i);
      const ds = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate()
      ).padStart(2, '0')}`;
      trendMap.set(ds, { date: ds, label: ds.slice(5), Morning: 0, Evening: 0, total: 0 });
    }
    for (const c of trendCollections) {
      const pt = trendMap.get(c.date);
      if (pt) {
        pt[c.session] = round2(pt[c.session] + Number(c.litres));
        pt.total = round2(pt.total + Number(c.litres));
      }
    }

    // Enrich top farmers with names
    const topFarmerIds = cycleTopAgg.map((t) => t._id);
    const topFarmerDocs = await Farmer.find({ _id: { $in: topFarmerIds } })
      .select('name village farmerCode')
      .lean();
    const farmerNameMap = new Map(topFarmerDocs.map((f) => [String(f._id), f]));
    const topFarmers = cycleTopAgg.map((t) => {
      const info = farmerNameMap.get(String(t._id));
      return {
        farmerCode: t.farmerCode,
        name: info?.name || t.farmerCode,
        village: info?.village || '',
        totalLitres: round2(t.totalLitres),
        totalAmount: round2(t.totalAmount),
      };
    });

    res.json({
      date: today,
      currentCycle,
      stats: {
        todayLitres: round2(todayLitres),
        todayAmount: round2(todayAmount),
        morningLitres: round2(morningLitres),
        morningAmount: round2(morningAmount),
        eveningLitres: round2(eveningLitres),
        eveningAmount: round2(eveningAmount),
        activeFarmersCount,
        pendingDuesTotal: round2(pendingDuesTotal),
        totalAdvanceGiven: round2(totalAdvanceGiven),
        todayDispatchCount: todayDispatches.length,
        todayDispatchedLitres: round2(
          todayDispatches.reduce((s, d) => s + Number(d.dispatchedLitres || 0), 0)
        ),
      },
      todayDispatches,
      trend: Array.from(trendMap.values()),
      topFarmers,
      insights: {
        date: today,
        milkVs7DayAvg: {
          hasEnoughData: has7DayData,
          todayLitres: round2(todayLitres),
          prev7AvgLitres,
          diffPercent: milkDiffPct,
          periodStart: prev7StartStr,
          periodEnd: prev7EndStr,
        },
        absentFarmers: {
          date: today,
          count: absentFarmers.length,
          totalActive: activeFarmersCount,
          farmers: absentFarmers,
        },
        topDueFarmers: {
          asOfDate: today,
          totalPendingPaise: pendingDuesPaise,
          farmers: topDueFarmers,
        },
        dispatchDiff: {
          date: today,
          dispatchCount: todayDispatches.length,
          collectedLitres: totalCollectedSnapshotToday,
          dispatchedLitres: totalDispatchedToday,
          differenceLitres: dispatchDiffToday,
          flaggedCount: flaggedDispatchesToday.length,
        },
        anomalyAlerts: {
          date: today,
          count: todayAnomalies.length,
          items: todayAnomalies,
        },
      },
    });
  })
);

router.get(
  '/daily-collection',
  asyncHandler(async (req, res) => {
    const date = req.query.date || getTodayDateStr();
    if (!isValidDateStr(date)) {
      throw new AppError('Invalid date format.', 400);
    }

    const sessionFilter = req.query.session;
    const filter = { date, status: 'active' };
    if (sessionFilter && sessionFilter !== 'all') {
      filter.session = sessionFilter;
    }

    const entries = await Collection.find(filter)
      .populate('farmer', 'name village mobile farmerCode')
      .sort({ session: 1, farmerCode: 1, entryTime: 1 })
      .lean();

    let totalLitres = 0;
    let totalAmount = 0;
    let fatWeighted = 0;
    let snfWeighted = 0;
    let morningLitres = 0;
    let eveningLitres = 0;

    for (const e of entries) {
      const l = Number(e.litres);
      totalLitres += l;
      totalAmount += Number(e.amount);
      fatWeighted += l * Number(e.fat);
      snfWeighted += l * Number(e.snf);
      if (e.session === 'Morning') morningLitres += l;
      else eveningLitres += l;
    }

    totalLitres = round2(totalLitres);

    res.json({
      date,
      entries,
      totals: {
        totalEntries: entries.length,
        totalLitres,
        totalAmount: round2(totalAmount),
        morningLitres: round2(morningLitres),
        eveningLitres: round2(eveningLitres),
        weightedAvgFat: totalLitres > 0 ? round2(fatWeighted / totalLitres) : 0,
        weightedAvgSnf: totalLitres > 0 ? round2(snfWeighted / totalLitres) : 0,
      },
    });
  })
);

router.get(
  '/cycle-settlement',
  asyncHandler(async (req, res) => {
    const today = getTodayDateStr();
    const cycleKey = req.query.cycleKey || getCycleInfo(today).cycleKey;
    const bounds = getCycleBounds(cycleKey);

    const [farmers, collections, allLedger] = await Promise.all([
      Farmer.find().sort({ farmerCode: 1 }).lean(),
      Collection.find({
        date: { $gte: bounds.startDate, $lte: bounds.endDate },
        status: 'active',
      }).lean(),
      Ledger.find({ date: { $lte: bounds.endDate } }).lean(),
    ]);

    const colByFarmer = new Map();
    for (const c of collections) {
      const key = String(c.farmer);
      if (!colByFarmer.has(key)) {
        colByFarmer.set(key, { litres: 0, amount: 0, fatWeighted: 0, snfWeighted: 0, entries: 0 });
      }
      const agg = colByFarmer.get(key);
      const l = Number(c.litres);
      agg.litres += l;
      agg.amount += Number(c.amount);
      agg.fatWeighted += l * Number(c.fat);
      agg.snfWeighted += l * Number(c.snf);
      agg.entries += 1;
    }

    const ledgerByFarmer = new Map();
    for (const item of allLedger) {
      const key = String(item.farmer);
      if (!ledgerByFarmer.has(key)) {
        ledgerByFarmer.set(key, { prevBalance: 0, cycleCredits: 0, cyclePaid: 0, cycleAdjustments: 0 });
      }
      const row = ledgerByFarmer.get(key);
      const amt = Number(item.amount || 0);
      if (item.date < bounds.startDate) {
        row.prevBalance += amt;
      } else {
        if (item.type === 'payment') {
          row.cyclePaid += Math.abs(amt);
        } else if (item.type === 'adjustment') {
          row.cycleAdjustments += amt;
        } else {
          row.cycleCredits += amt;
        }
      }
    }

    const rows = [];
    for (const f of farmers) {
      const k = String(f._id);
      const cAgg = colByFarmer.get(k) || { litres: 0, amount: 0, fatWeighted: 0, snfWeighted: 0, entries: 0 };
      const lAgg = ledgerByFarmer.get(k) || {
        prevBalance: 0,
        cycleCredits: 0,
        cyclePaid: 0,
        cycleAdjustments: 0,
      };
      const netBalance = round2(lAgg.prevBalance + lAgg.cycleCredits + lAgg.cycleAdjustments - lAgg.cyclePaid);
      if (cAgg.entries === 0 && Math.abs(lAgg.prevBalance) < 0.01 && lAgg.cyclePaid === 0 && Math.abs(netBalance) < 0.01) {
        continue;
      }
      const litres = round2(cAgg.litres);
      rows.push({
        farmerId: f._id,
        farmerCode: f.farmerCode,
        name: f.name,
        village: f.village,
        entries: cAgg.entries,
        totalLitres: litres,
        weightedAvgFat: litres > 0 ? round2(cAgg.fatWeighted / litres) : 0,
        weightedAvgSnf: litres > 0 ? round2(cAgg.snfWeighted / litres) : 0,
        grossPayable: round2(cAgg.amount),
        previousBalance: round2(lAgg.prevBalance),
        cyclePaid: round2(lAgg.cyclePaid),
        netBalance,
      });
    }

    const grandTotals = rows.reduce(
      (acc, r) => {
        acc.totalLitres = round2(acc.totalLitres + r.totalLitres);
        acc.grossPayable = round2(acc.grossPayable + r.grossPayable);
        acc.cyclePaid = round2(acc.cyclePaid + r.cyclePaid);
        if (r.netBalance > 0) acc.totalDue = round2(acc.totalDue + r.netBalance);
        if (r.netBalance < 0) acc.totalAdvance = round2(acc.totalAdvance + Math.abs(r.netBalance));
        return acc;
      },
      { totalLitres: 0, grossPayable: 0, cyclePaid: 0, totalDue: 0, totalAdvance: 0 }
    );

    res.json({
      cycle: bounds,
      recentCycles: listRecentCycles(9, today),
      rows,
      grandTotals,
    });
  })
);

router.get(
  '/farmer-balances',
  asyncHandler(async (req, res) => {
    const [farmers, balancesMap, paymentAgg] = await Promise.all([
      Farmer.find().sort({ farmerCode: 1 }).lean(),
      getAllFarmersBalancesMap(),
      Ledger.aggregate([
        { $match: { type: 'payment' } },
        {
          $group: {
            _id: '$farmer',
            totalPaid: { $sum: { $abs: '$amount' } },
            lastPaymentDate: { $max: '$date' },
          },
        },
      ]),
    ]);

    const payMap = new Map(paymentAgg.map((p) => [String(p._id), p]));

    const rows = farmers.map((f) => {
      const bal = balancesMap.get(String(f._id)) ?? 0;
      const pInfo = payMap.get(String(f._id));
      return {
        farmerId: f._id,
        farmerCode: f.farmerCode,
        name: f.name,
        village: f.village,
        mobile: f.mobile,
        isActive: f.isActive,
        totalPaidAllTime: round2(pInfo?.totalPaid || 0),
        lastPaymentDate: pInfo?.lastPaymentDate || '',
        balance: bal,
        status: bal > 0 ? 'due' : bal < 0 ? 'advance' : 'clear',
      };
    });

    const summary = rows.reduce(
      (acc, r) => {
        if (r.balance > 0) acc.totalDue = round2(acc.totalDue + r.balance);
        if (r.balance < 0) acc.totalAdvance = round2(acc.totalAdvance + Math.abs(r.balance));
        acc.totalPaid = round2(acc.totalPaid + r.totalPaidAllTime);
        return acc;
      },
      { totalDue: 0, totalAdvance: 0, totalPaid: 0 }
    );

    res.json({ rows, summary });
  })
);

router.get(
  '/dispatch',
  asyncHandler(async (req, res) => {
    const { startDate, endDate } = req.query;
    const filter = {};
    if (startDate || endDate) {
      filter.date = {};
      if (startDate) filter.date.$gte = startDate;
      if (endDate) filter.date.$lte = endDate;
    }

    const dispatches = await Dispatch.find(filter).sort({ date: -1, session: 1 }).lean();
    const totals = dispatches.reduce(
      (acc, d) => {
        acc.collected = round2(acc.collected + Number(d.collectedLitresSnapshot || 0));
        acc.dispatched = round2(acc.dispatched + Number(d.dispatchedLitres || 0));
        acc.received = round2(
          acc.received + Number(d.receivedLitres != null ? d.receivedLitres : d.dispatchedLitres)
        );
        if (d.status === 'flagged') acc.flaggedCount += 1;
        return acc;
      },
      { collected: 0, dispatched: 0, received: 0, flaggedCount: 0 }
    );

    res.json({ dispatches, totals });
  })
);

export default router;
