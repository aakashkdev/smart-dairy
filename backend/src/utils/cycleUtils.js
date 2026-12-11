const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function getTodayDateStr(now = new Date()) {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isValidDateStr(dateStr) {
  if (typeof dateStr !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return false;
  }
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

export function getDaysInMonth(year, month1to12) {
  return new Date(year, month1to12, 0).getDate();
}

export function getCycleInfo(dateStr) {
  if (!isValidDateStr(dateStr)) {
    throw new Error(`Invalid date string: ${dateStr}`);
  }
  const [year, month, day] = dateStr.split('-').map(Number);
  let cycleNumber = 1;
  let startDay = 1;
  let endDay = 10;

  if (day >= 11 && day <= 20) {
    cycleNumber = 2;
    startDay = 11;
    endDay = 20;
  } else if (day >= 21) {
    cycleNumber = 3;
    startDay = 21;
    endDay = getDaysInMonth(year, month);
  }

  const mm = String(month).padStart(2, '0');
  const startDate = `${year}-${mm}-${String(startDay).padStart(2, '0')}`;
  const endDate = `${year}-${mm}-${String(endDay).padStart(2, '0')}`;
  const cycleKey = `${year}-${mm}-C${cycleNumber}`;
  const label = `${startDay}–${endDay} ${MONTH_NAMES[month - 1]} ${year}`;

  return {
    cycleKey,
    cycleNumber,
    year,
    month,
    startDay,
    endDay,
    startDate,
    endDate,
    label,
  };
}

export function getCycleBounds(cycleKey) {
  const match = /^(\d{4})-(\d{2})-C([123])$/.exec(String(cycleKey || ''));
  if (!match) {
    throw new Error(`Invalid cycleKey: ${cycleKey}`);
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const cycleNumber = Number(match[3]);
  const startDay = cycleNumber === 1 ? 1 : cycleNumber === 2 ? 11 : 21;
  const endDay = cycleNumber === 1 ? 10 : cycleNumber === 2 ? 20 : getDaysInMonth(year, month);
  const mm = String(month).padStart(2, '0');

  return {
    cycleKey,
    cycleNumber,
    year,
    month,
    startDay,
    endDay,
    startDate: `${year}-${mm}-${String(startDay).padStart(2, '0')}`,
    endDate: `${year}-${mm}-${String(endDay).padStart(2, '0')}`,
    label: `${startDay}–${endDay} ${MONTH_NAMES[month - 1]} ${year}`,
  };
}

export function listRecentCycles(count = 6, refDateStr = getTodayDateStr()) {
  const current = getCycleInfo(refDateStr);
  const cycles = [];
  let { year, month, cycleNumber } = current;

  for (let i = 0; i < count; i += 1) {
    const mm = String(month).padStart(2, '0');
    cycles.push(getCycleBounds(`${year}-${mm}-C${cycleNumber}`));
    cycleNumber -= 1;
    if (cycleNumber < 1) {
      cycleNumber = 3;
      month -= 1;
      if (month < 1) {
        month = 12;
        year -= 1;
      }
    }
  }
  return cycles;
}
