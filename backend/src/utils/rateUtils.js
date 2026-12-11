import { RateChart } from '../models/RateChart.js';
import { sessionOpts } from '../config/db.js';
import { AppError } from '../middleware/errorHandler.js';

export function toPaise(rupees) {
  return Math.round((Number(rupees || 0) + Number.EPSILON) * 100);
}

export function fromPaise(paise) {
  return Math.round(Number(paise || 0)) / 100;
}

export function round2(val) {
  return fromPaise(toPaise(val));
}

export function round1(val) {
  return Math.round((Number(val) + Number.EPSILON) * 10) / 10;
}

export async function getActiveRateChartForDate(dateStr, session = null) {
  return RateChart.findOne(
    {
      effectiveFrom: { $lte: dateStr },
      status: { $ne: 'draft' },
    },
    null,
    sessionOpts(session)
  ).sort({ effectiveFrom: -1, effectiveTime: -1, createdAt: -1 });
}

/**
 * Exact Fat + SNF lookup from the active rate chart.
 * Never extrapolates or guesses missing Fat/SNF values.
 */
export function lookupRateFromChart(rateChart, fat, snf) {
  if (!rateChart || !Array.isArray(rateChart.slabs)) {
    return null;
  }
  const targetFat = round1(fat);
  const targetSnf = round1(snf);
  const slab = rateChart.slabs.find(
    (s) => round1(s.fat) === targetFat && round1(s.snf) === targetSnf
  );
  if (!slab) {
    return null;
  }
  return round2(slab.rate);
}

export function calculateMilkAmountPaise(litres, ratePaise) {
  return Math.round(Number(litres) * Number(ratePaise));
}

export function calculateMilkAmount(litres, rate) {
  return fromPaise(calculateMilkAmountPaise(litres, toPaise(rate)));
}

export function validateAndNormalizeSlabs(rawSlabs) {
  if (!Array.isArray(rawSlabs) || rawSlabs.length === 0) {
    throw new AppError('Kam se kam ek Fat/SNF rate slab hona chahiye.', 400);
  }

  const seen = new Set();
  const slabs = [];
  for (const row of rawSlabs) {
    const fat = round1(Number(row.fat));
    const snf = round1(Number(row.snf));
    const rate = round2(Number(row.rate));
    if (
      !Number.isFinite(fat) ||
      !Number.isFinite(snf) ||
      !Number.isFinite(rate) ||
      fat < 1 ||
      fat > 15 ||
      snf < 5 ||
      snf > 12 ||
      rate <= 0
    ) {
      throw new AppError(
        `Invalid slab value (Fat: ${row.fat}, SNF: ${row.snf}, Rate: ${row.rate}). Fat 1–15, SNF 5–12 aur Rate > 0 hona chahiye.`,
        400
      );
    }
    const key = `${fat.toFixed(1)}_${snf.toFixed(1)}`;
    if (seen.has(key)) {
      throw new AppError(`Duplicate slab: Fat ${fat} / SNF ${snf}`, 400);
    }
    seen.add(key);
    slabs.push({ fat, snf, rate });
  }
  return slabs;
}

export function compareRateCharts(newSlabs, currentChart) {
  if (!currentChart || !Array.isArray(currentChart.slabs)) {
    return {
      hasPreviousChart: false,
      previousChartName: null,
      matchedCount: 0,
      newSlabsCount: newSlabs.length,
      removedSlabsCount: 0,
      increasedCount: 0,
      decreasedCount: 0,
      unchangedCount: 0,
      sampleDiffs: [],
    };
  }

  const prevMap = new Map(
    currentChart.slabs.map((s) => [`${round1(s.fat).toFixed(1)}_${round1(s.snf).toFixed(1)}`, round2(s.rate)])
  );
  const newMap = new Map(
    newSlabs.map((s) => [`${round1(s.fat).toFixed(1)}_${round1(s.snf).toFixed(1)}`, round2(s.rate)])
  );

  let matchedCount = 0;
  let newSlabsCount = 0;
  let increasedCount = 0;
  let decreasedCount = 0;
  let unchangedCount = 0;
  const sampleDiffs = [];

  for (const s of newSlabs) {
    const key = `${round1(s.fat).toFixed(1)}_${round1(s.snf).toFixed(1)}`;
    const oldRate = prevMap.get(key);
    if (oldRate === undefined) {
      newSlabsCount += 1;
    } else {
      matchedCount += 1;
      const diff = round2(s.rate - oldRate);
      if (diff > 0) increasedCount += 1;
      else if (diff < 0) decreasedCount += 1;
      else unchangedCount += 1;

      if (diff !== 0 && sampleDiffs.length < 12) {
        sampleDiffs.push({
          fat: round1(s.fat),
          snf: round1(s.snf),
          oldRate,
          newRate: round2(s.rate),
          diff,
        });
      }
    }
  }

  let removedSlabsCount = 0;
  for (const key of prevMap.keys()) {
    if (!newMap.has(key)) removedSlabsCount += 1;
  }

  return {
    hasPreviousChart: true,
    previousChartName: currentChart.name,
    previousEffectiveFrom: currentChart.effectiveFrom,
    matchedCount,
    newSlabsCount,
    removedSlabsCount,
    increasedCount,
    decreasedCount,
    unchangedCount,
    sampleDiffs,
  };
}

/**
 * Generates a COMFED (Sudha Dairy Bihar) two-axis reference rate table:
 * - Calibrated to 3.5% Fat / 8.5% SNF => Rs 35.50/L and 6.0% Fat / 9.0% SNF => Rs 52.00/L
 * - Covers Fat 3.0%..8.5% and SNF 7.5%..9.5% in 0.1% steps.
 * Operators should verify/adjust against their local district union circular.
 */
export function buildSudhaReferenceSlabs() {
  const slabs = [];
  for (let f = 30; f <= 85; f += 1) {
    for (let s = 75; s <= 95; s += 1) {
      const fat = round1(f / 10);
      const snf = round1(s / 10);
      const rate = round2(35.5 + (f - 35) * 0.58 + (s - 85) * 0.4);
      slabs.push({ fat, snf, rate: Math.max(20, rate) });
    }
  }
  return slabs;
}
