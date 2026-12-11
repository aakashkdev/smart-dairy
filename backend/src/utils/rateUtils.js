import { RateChart } from '../models/RateChart.js';
import { sessionOpts } from '../config/db.js';

export function round2(val) {
  return Math.round((Number(val) + Number.EPSILON) * 100) / 100;
}

export function round1(val) {
  return Math.round((Number(val) + Number.EPSILON) * 10) / 10;
}

export async function getActiveRateChartForDate(dateStr, session = null) {
  return RateChart.findOne({ effectiveFrom: { $lte: dateStr } }, null, sessionOpts(session))
    .sort({ effectiveFrom: -1, createdAt: -1 });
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

export function calculateMilkAmount(litres, rate) {
  return round2(Number(litres) * Number(rate));
}
