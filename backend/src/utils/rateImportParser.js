import * as XLSX from 'xlsx';
import { PDFParse } from 'pdf-parse';
import Tesseract from 'tesseract.js';
import { round1, round2 } from './rateUtils.js';

function parseNum(cell) {
  if (cell === null || cell === undefined) return NaN;
  const cleaned = String(cell)
    .replace(/[₹,%]/g, '')
    .replace(/rs\.?/gi, '')
    .trim();
  if (!cleaned) return NaN;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : NaN;
}

function isReasonableFat(v) {
  return Number.isFinite(v) && v >= 1.0 && v <= 15.0;
}

function isReasonableSnf(v) {
  return Number.isFinite(v) && v >= 5.0 && v <= 12.0;
}

function isReasonableRate(v) {
  return Number.isFinite(v) && v > 0 && v <= 500;
}

/**
 * Extracts structured { fat, snf, rate } slabs from a 2D array of cells.
 * Automatically detects:
 *  - Layout A: Row-per-slab (Fat, SNF, Rate columns)
 *  - Layout B: 2D Matrix (First header row = SNF values, First column = Fat values, cells = Rate)
 */
export function extractSlabsFromRows(rows) {
  const errors = [];
  const warnings = [];
  const slabs = [];
  const seen = new Set();

  const nonEmptyRows = (rows || [])
    .map((r) => (Array.isArray(r) ? r.map((c) => (c === null || c === undefined ? '' : String(c).trim())) : []))
    .filter((r) => r.some((c) => c !== ''));

  if (nonEmptyRows.length === 0) {
    return {
      slabs: [],
      errors: ['File mein koi data rows nahi mili.'],
      warnings: [],
      layout: 'unknown',
      uncertain: true,
    };
  }

  // 1. Try detecting Row-per-slab header (Fat, SNF, Rate)
  let headerIdx = -1;
  let fatCol = -1;
  let snfCol = -1;
  let rateCol = -1;

  for (let i = 0; i < Math.min(5, nonEmptyRows.length); i += 1) {
    const row = nonEmptyRows[i].map((c) => c.toLowerCase());
    const fIdx = row.findIndex((c) => c === 'fat' || c.includes('fat%') || c.includes('fat %'));
    const sIdx = row.findIndex((c) => c === 'snf' || c.includes('snf%') || c.includes('snf %'));
    const rIdx = row.findIndex((c) => c.includes('rate') || c.includes('price') || c === 'rs');
    if (fIdx !== -1 && sIdx !== -1 && rIdx !== -1) {
      headerIdx = i;
      fatCol = fIdx;
      snfCol = sIdx;
      rateCol = rIdx;
      break;
    }
  }

  if (headerIdx !== -1) {
    for (let i = headerIdx + 1; i < nonEmptyRows.length; i += 1) {
      const row = nonEmptyRows[i];
      const fat = round1(parseNum(row[fatCol]));
      const snf = round1(parseNum(row[snfCol]));
      const rate = round2(parseNum(row[rateCol]));

      if (!isReasonableFat(fat) || !isReasonableSnf(snf) || !isReasonableRate(rate)) {
        errors.push(`Row ${i + 1}: Invalid or missing value (Fat="${row[fatCol] || ''}", SNF="${row[snfCol] || ''}", Rate="${row[rateCol] || ''}")`);
        continue;
      }

      const key = `${fat.toFixed(1)}_${snf.toFixed(1)}`;
      if (seen.has(key)) {
        warnings.push(`Row ${i + 1}: Duplicate Fat ${fat} / SNF ${snf} ignored.`);
        continue;
      }
      seen.add(key);
      slabs.push({ fat, snf, rate });
    }

    return {
      slabs,
      errors,
      warnings,
      layout: 'row_table',
      uncertain: errors.length > 0 || slabs.length === 0,
    };
  }

  // 2. Try detecting 2D Matrix: find first row with >= 2 valid SNF header numbers
  let matrixHeaderRowIdx = -1;
  let snfColumns = []; // { colIdx, snf }

  for (let i = 0; i < Math.min(6, nonEmptyRows.length); i += 1) {
    const row = nonEmptyRows[i];
    const candidates = [];
    for (let c = 1; c < row.length; c += 1) {
      const v = round1(parseNum(row[c]));
      if (isReasonableSnf(v)) {
        candidates.push({ colIdx: c, snf: v });
      }
    }
    if (candidates.length >= 2) {
      matrixHeaderRowIdx = i;
      snfColumns = candidates;
      break;
    }
  }

  if (matrixHeaderRowIdx !== -1) {
    for (let i = matrixHeaderRowIdx + 1; i < nonEmptyRows.length; i += 1) {
      const row = nonEmptyRows[i];
      const fat = round1(parseNum(row[0]));
      if (!isReasonableFat(fat)) {
        // Skip non-data footer/notes rows if any, but warn
        if (row.some((cell) => Number.isFinite(parseNum(cell)))) {
          warnings.push(`Row ${i + 1}: Fat value "${row[0] || ''}" invalid/missing.`);
        }
        continue;
      }

      for (const { colIdx, snf } of snfColumns) {
        const rawCell = row[colIdx];
        if (!rawCell) {
          warnings.push(`Missing rate at Fat ${fat} / SNF ${snf}.`);
          continue;
        }
        const rate = round2(parseNum(rawCell));
        if (!isReasonableRate(rate)) {
          errors.push(`Invalid rate "${rawCell}" at Fat ${fat} / SNF ${snf}.`);
          continue;
        }
        const key = `${fat.toFixed(1)}_${snf.toFixed(1)}`;
        if (seen.has(key)) {
          warnings.push(`Duplicate Fat ${fat} / SNF ${snf} ignored.`);
          continue;
        }
        seen.add(key);
        slabs.push({ fat, snf, rate });
      }
    }

    return {
      slabs,
      errors,
      warnings,
      layout: 'matrix',
      uncertain: errors.length > 0 || slabs.length === 0,
    };
  }

  // 3. Fallback: try parsing 3-number rows (Fat SNF Rate) without explicit header
  for (let i = 0; i < nonEmptyRows.length; i += 1) {
    const nums = nonEmptyRows[i].map(parseNum).filter((n) => Number.isFinite(n));
    if (nums.length >= 3 && isReasonableFat(nums[0]) && isReasonableSnf(nums[1]) && isReasonableRate(nums[2])) {
      const fat = round1(nums[0]);
      const snf = round1(nums[1]);
      const rate = round2(nums[2]);
      const key = `${fat.toFixed(1)}_${snf.toFixed(1)}`;
      if (!seen.has(key)) {
        seen.add(key);
        slabs.push({ fat, snf, rate });
      }
    }
  }

  if (slabs.length === 0) {
    errors.push(
      'Rate chart format samajh nahi aaya. Kripya Fat, SNF aur Rate columns ya 2D Matrix format upload karein, ya neeche values manually edit karein.'
    );
  } else {
    warnings.push('Header detect nahi hua — kripya preview table mein Fat, SNF aur Rate zaroor verify karein.');
  }

  return {
    slabs,
    errors,
    warnings,
    layout: 'heuristic',
    uncertain: true,
  };
}

function textToRows(text) {
  return String(text || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => line.split(/[\t,;|]+|\s{1,}/).filter(Boolean));
}

export async function parseRateChartFile({ buffer, originalName, mimeType }) {
  const ext = (originalName || '').split('.').pop().toLowerCase();

  // Excel (.xlsx) or CSV (.csv)
  if (ext === 'xlsx' || ext === 'xls' || ext === 'csv' || mimeType === 'text/csv') {
    const workbook = XLSX.read(buffer, { type: 'buffer' });
    const firstSheetName = workbook.SheetNames[0];
    if (!firstSheetName) {
      return {
        slabs: [],
        errors: ['Excel/CSV file khali hai.'],
        warnings: [],
        extractionMethod: ext === 'csv' ? 'csv-parser' : 'xlsx-parser',
        uncertain: true,
      };
    }
    const sheet = workbook.Sheets[firstSheetName];
    const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
    const result = extractSlabsFromRows(rows);
    return {
      ...result,
      extractionMethod: ext === 'csv' ? 'csv-parser' : 'xlsx-parser',
    };
  }

  // PDF (.pdf)
  if (ext === 'pdf' || mimeType === 'application/pdf') {
    const parser = new PDFParse({ data: buffer });
    let extractedText = '';
    try {
      const parsed = await parser.getText();
      extractedText = parsed?.text || '';
    } finally {
      await parser.destroy().catch(() => {});
    }
    const rows = textToRows(extractedText);
    const result = extractSlabsFromRows(rows);
    if (result.slabs.length === 0 && extractedText.trim().length < 10) {
      result.errors.push(
        'Is PDF mein selectable text nahi mila (yeh scanned image PDF ho sakti hai). Kripya JPG/PNG image ya Excel/CSV upload karein.'
      );
    }
    return {
      ...result,
      rawTextSnippet: extractedText.slice(0, 600),
      extractionMethod: 'pdf-text-extract',
    };
  }

  // Image (.jpg, .jpeg, .png) via free Tesseract.js OCR
  if (['jpg', 'jpeg', 'png'].includes(ext) || (mimeType || '').startsWith('image/')) {
    const { data } = await Tesseract.recognize(buffer, 'eng');
    const rows = textToRows(data?.text || '');
    const result = extractSlabsFromRows(rows);
    result.warnings.push(
      'Image OCR se values nikali gayi hain — approve karne se pehle har Fat/SNF/Rate ko dhyan se verify ya edit karein.'
    );
    return {
      ...result,
      rawTextSnippet: (data?.text || '').slice(0, 600),
      extractionMethod: 'tesseract-ocr',
      uncertain: true,
    };
  }

  throw new Error('Unsupported file format. Sirf .xlsx, .csv, .pdf, .jpg, .png allowed hain.');
}
