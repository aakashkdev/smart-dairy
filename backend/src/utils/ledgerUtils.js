import mongoose from 'mongoose';
import { Ledger } from '../models/Ledger.js';
import { Collection } from '../models/Collection.js';
import { sessionOpts } from '../config/db.js';
import { round2 } from './rateUtils.js';
import { getCycleBounds } from './cycleUtils.js';

export async function computeFarmerBalance(farmerId, session = null) {
  const oid = typeof farmerId === 'string' ? new mongoose.Types.ObjectId(farmerId) : farmerId;
  const rows = await Ledger.find({ farmer: oid }, { amount: 1 }, sessionOpts(session)).lean();
  const total = rows.reduce((acc, r) => acc + Number(r.amount || 0), 0);
  return round2(total);
}

export async function getAllFarmersBalancesMap() {
  const agg = await Ledger.aggregate([
    {
      $group: {
        _id: '$farmer',
        balance: { $sum: '$amount' },
      },
    },
  ]);
  const map = new Map();
  for (const row of agg) {
    map.set(String(row._id), round2(row.balance));
  }
  return map;
}

export async function buildFarmerRunningLedger(farmerId, { startDate, endDate, type } = {}) {
  const entries = await Ledger.find({ farmer: farmerId })
    .sort({ date: 1, entryTime: 1, createdAt: 1, _id: 1 })
    .lean();

  let runningBalance = 0;
  const enriched = entries.map((entry) => {
    runningBalance = round2(runningBalance + Number(entry.amount || 0));
    return {
      ...entry,
      balanceAfter: runningBalance,
    };
  });

  const filtered = enriched.filter((e) => {
    if (startDate && e.date < startDate) return false;
    if (endDate && e.date > endDate) return false;
    if (type && type !== 'all' && e.type !== type) return false;
    return true;
  });

  // Return newest first for UI display while keeping accurate chronological balanceAfter
  return {
    currentBalance: runningBalance,
    entries: filtered.reverse(),
  };
}

export async function computeCycleSummary(farmerId, cycleKey) {
  const bounds = getCycleBounds(cycleKey);

  const [collections, allLedger] = await Promise.all([
    Collection.find({
      farmer: farmerId,
      date: { $gte: bounds.startDate, $lte: bounds.endDate },
      status: 'active',
    })
      .sort({ date: 1, session: 1, entryTime: 1 })
      .lean(),
    Ledger.find({ farmer: farmerId })
      .sort({ date: 1, entryTime: 1, createdAt: 1, _id: 1 })
      .lean(),
  ]);

  let totalLitres = 0;
  let fatWeightedSum = 0;
  let snfWeightedSum = 0;
  let grossPayable = 0;

  for (const col of collections) {
    const l = Number(col.litres);
    totalLitres += l;
    fatWeightedSum += l * Number(col.fat);
    snfWeightedSum += l * Number(col.snf);
    grossPayable += Number(col.amount);
  }

  totalLitres = round2(totalLitres);
  grossPayable = round2(grossPayable);
  const weightedAvgFat = totalLitres > 0 ? round2(fatWeightedSum / totalLitres) : 0;
  const weightedAvgSnf = totalLitres > 0 ? round2(snfWeightedSum / totalLitres) : 0;

  let previousBalance = 0;
  let cycleCredits = 0;
  let cyclePaid = 0;
  let cycleAdjustments = 0;
  let currentOverallBalance = 0;
  const cyclePayments = [];

  for (const item of allLedger) {
    const amt = Number(item.amount || 0);
    currentOverallBalance = round2(currentOverallBalance + amt);

    if (item.date < bounds.startDate) {
      previousBalance = round2(previousBalance + amt);
    } else if (item.date >= bounds.startDate && item.date <= bounds.endDate) {
      if (item.type === 'payment') {
        cyclePaid = round2(cyclePaid + Math.abs(amt));
        cyclePayments.push(item);
      } else if (item.type === 'adjustment') {
        cycleAdjustments = round2(cycleAdjustments + amt);
      } else {
        // opening_balance inside cycle, milk_credit, cancellation_reversal
        cycleCredits = round2(cycleCredits + amt);
      }
    }
  }

  const netCycleBalance = round2(previousBalance + cycleCredits + cycleAdjustments - cyclePaid);

  return {
    cycle: bounds,
    collections,
    totalEntries: collections.length,
    totalLitres,
    weightedAvgFat,
    weightedAvgSnf,
    grossPayable,
    previousBalance, // >0 = previous due, <0 = previous advance
    cycleCredits,
    cycleAdjustments,
    cyclePaid,
    netCycleBalance, // >0 = remaining due, 0 = clear, <0 = advance
    currentOverallBalance,
    cyclePayments: cyclePayments.reverse(),
  };
}
