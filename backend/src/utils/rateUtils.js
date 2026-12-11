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
