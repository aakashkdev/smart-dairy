import { Collection } from '../models/Collection.js';
import { env } from '../config/env.js';
import { round2 } from './rateUtils.js';

const MACHINE_FAT_MIN = 1.0;
const MACHINE_FAT_MAX = 15.0;
const MACHINE_SNF_MIN = 5.0;
const MACHINE_SNF_MAX = 12.0;
const MIN_HISTORY_ENTRIES = 10;

function subtractDays(dateStr, days) {
  const dt = new Date(`${dateStr}T00:00:00`);
  dt.setDate(dt.getDate() - days);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
    dt.getDate()
  ).padStart(2, '0')}`;
}

/**
 * Rule-based Milk Quality Anomaly Check (no AI API).
 * - Excludes cancelled entries from 30-day average.
 * - Requires at least 10 active entries for historical comparison.
 * - Flags out-of-range machine readings immediately.
 * - Suppresses repeat modal prompts on the same day for the same farmer.
 */
export async function evaluateMilkQualityAnomaly({ farmerId, date, fat, snf }) {
  const threshold = env.anomalyThresholdPercent || 15;
  const numFat = Number(fat);
  const numSnf = Number(snf);

  const isOutOfRange =
    numFat < MACHINE_FAT_MIN ||
    numFat > MACHINE_FAT_MAX ||
    numSnf < MACHINE_SNF_MIN ||
    numSnf > MACHINE_SNF_MAX;

  if (isOutOfRange) {
    return {
      hasAlert: true,
      suppressPrompt: false,
      type: 'out_of_range',
      message: `Dhyan dein: Machine reading (${numFat}% Fat, ${numSnf}% SNF) sambhav range se bahar hai. Kripya jaanch karein.`,
      avgFat: null,
      avgSnf: null,
      fatDiffPct: null,
      snfDiffPct: null,
      sampleCount: 0,
      thresholdPercent: threshold,
    };
  }

  const startDate = subtractDays(date, 30);
  const history = await Collection.find({
    farmer: farmerId,
    status: 'active',
    date: { $gte: startDate, $lte: date },
  })
    .select('fat snf date anomalyAlert')
    .lean();

  if (history.length < MIN_HISTORY_ENTRIES) {
    return {
      hasAlert: false,
      suppressPrompt: false,
      type: '',
      message: '',
      avgFat: null,
      avgSnf: null,
      fatDiffPct: null,
      snfDiffPct: null,
      sampleCount: history.length,
      thresholdPercent: threshold,
    };
  }

  const avgFat = round2(history.reduce((s, r) => s + Number(r.fat), 0) / history.length);
  const avgSnf = round2(history.reduce((s, r) => s + Number(r.snf), 0) / history.length);

  const fatDiffPct = avgFat > 0 ? round2(((numFat - avgFat) / avgFat) * 100) : 0;
  const snfDiffPct = avgSnf > 0 ? round2(((numSnf - avgSnf) / avgSnf) * 100) : 0;

  const fatAnomaly = Math.abs(fatDiffPct) > threshold;
  const snfAnomaly = Math.abs(snfDiffPct) > threshold;

  if (!fatAnomaly && !snfAnomaly) {
    return {
      hasAlert: false,
      suppressPrompt: false,
      type: '',
      message: '',
      avgFat,
      avgSnf,
      fatDiffPct,
      snfDiffPct,
      sampleCount: history.length,
      thresholdPercent: threshold,
    };
  }

  const parts = [];
  let type = '';

  if (fatAnomaly) {
    type = fatDiffPct < 0 ? 'fat_low' : 'fat_high';
    parts.push(
      fatDiffPct < 0
        ? `Fat aam se kam hai (${numFat}%, 30-din average ${avgFat}%)`
        : `Fat aam se zyada hai (${numFat}%, 30-din average ${avgFat}%)`
    );
  }
  if (snfAnomaly) {
    type = type ? 'multiple' : snfDiffPct < 0 ? 'snf_low' : 'snf_high';
    parts.push(
      snfDiffPct < 0
        ? `SNF aam se kam hai (${numSnf}%, 30-din average ${avgSnf}%)`
        : `SNF aam se zyada hai (${numSnf}%, 30-din average ${avgSnf}%)`
    );
  }

  const alreadyAlertedToday = history.some(
    (h) => h.date === date && h.anomalyAlert?.hasAlert
  );

  return {
    hasAlert: true,
    suppressPrompt: alreadyAlertedToday,
    type,
    message: `Dhyan dein: ${parts.join(' aur ')}. Jaanch karein.`,
    avgFat,
    avgSnf,
    fatDiffPct,
    snfDiffPct,
    sampleCount: history.length,
    thresholdPercent: threshold,
  };
}
