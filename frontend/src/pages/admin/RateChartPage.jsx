import React, { useEffect, useState } from 'react';
import {
  SlidersHorizontal,
  Plus,
  Upload,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  FileSpreadsheet,
  FileText,
  Image as ImageIcon,
  History,
  Trash2,
  ShieldCheck,
} from 'lucide-react';
import { apiRequest } from '../../api/client';
import { formatDateIN, formatINR, todayStr } from '../../utils/format';
import ConfirmModal from '../../components/ConfirmModal';

export default function RateChartPage() {
  const [charts, setCharts] = useState([]);
  const [activeChart, setActiveChart] = useState(null);
  const [selectedChart, setSelectedChart] = useState(null);
  const [loading, setLoading] = useState(true);

  const [mode, setMode] = useState('none'); // 'none' | 'upload' | 'builder'
  const [msg, setMsg] = useState({ type: '', text: '' });

  // Upload & Import Preview State
  const [selectedFile, setSelectedFile] = useState(null);
  const [filePreviewUrl, setFilePreviewUrl] = useState('');
  const [extracting, setExtracting] = useState(false);
  const [previewData, setPreviewData] = useState(null);
  const [editedSlabs, setEditedSlabs] = useState([]);
  const [importName, setImportName] = useState('');
  const [importDate, setImportDate] = useState(todayStr());
  const [importTime, setImportTime] = useState('06:00');
  const [importNotes, setImportNotes] = useState('');
  const [approveConfirmOpen, setApproveConfirmOpen] = useState(false);
  const [approving, setApproving] = useState(false);

  // Manual Builder State (preserved)
  const [name, setName] = useState('');
  const [effectiveFrom, setEffectiveFrom] = useState(todayStr());
  const [notes, setNotes] = useState('');
  const [fatStart, setFatStart] = useState('3.5');
  const [fatEnd, setFatEnd] = useState('7.0');
  const [snfStart, setSnfStart] = useState('8.0');
  const [snfEnd, setSnfEnd] = useState('9.2');
  const [baseRateAt4285, setBaseRateAt4285] = useState('50');
  const [fatStepRate, setFatStepRate] = useState('0.75');
  const [snfStepRate, setSnfStepRate] = useState('0.35');
  const [previewSlabs, setPreviewSlabs] = useState([]);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadCharts = async () => {
    setLoading(true);
    try {
      const [allRes, activeRes] = await Promise.all([
        apiRequest('/rate-charts'),
        apiRequest(`/rate-charts/active?date=${todayStr()}`).catch(() => ({ rateChart: null })),
      ]);
      setCharts(allRes.rateCharts || []);
      setActiveChart(activeRes.rateChart || null);
      if ((allRes.rateCharts || []).length > 0 && !selectedChart) {
        setSelectedChart(activeRes.rateChart || allRes.rateCharts[0]);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCharts();
  }, []);

  useEffect(() => {
    return () => {
      if (filePreviewUrl) URL.revokeObjectURL(filePreviewUrl);
    };
  }, [filePreviewUrl]);

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (filePreviewUrl) URL.revokeObjectURL(filePreviewUrl);

    setSelectedFile(file);
    setFilePreviewUrl(file.type.startsWith('image/') ? URL.createObjectURL(file) : '');
    setMsg({ type: '', text: '' });
    setPreviewData(null);
    setEditedSlabs([]);
    setExtracting(true);

    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await apiRequest('/rate-charts/import/preview', {
        method: 'POST',
        body: fd,
      });
      setPreviewData(res);
      setEditedSlabs(res.slabs || []);
      const baseName = file.name.replace(/\.[^.]+$/, '');
      setImportName(baseName || `Imported Rate Chart ${todayStr()}`);
      setImportNotes(`Imported from ${file.name} (${res.extractionMethod})`);
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setExtracting(false);
    }
  };

  const updateSlabCell = (idx, field, val) => {
    setEditedSlabs((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, [field]: val } : row))
    );
  };

  const removeSlabRow = (idx) => {
    setEditedSlabs((prev) => prev.filter((_, i) => i !== idx));
  };

  const addEmptySlabRow = () => {
    setEditedSlabs((prev) => [{ fat: 4.0, snf: 8.5, rate: 40 }, ...prev]);
  };

  const handleApproveImport = async () => {
    setApproving(true);
    setMsg({ type: '', text: '' });
    try {
      const ext = (selectedFile?.name || '').split('.').pop().toLowerCase();
      const sourceType = ['jpg', 'jpeg', 'png'].includes(ext) ? 'image' : ext || 'import';
      const res = await apiRequest('/rate-charts/import/approve', {
        method: 'POST',
        body: {
          name: importName,
          effectiveFrom: importDate,
          effectiveTime: importTime,
          notes: importNotes,
          source: sourceType,
          sourceFileName: previewData?.fileName || selectedFile?.name || '',
          extractionMethod: previewData?.extractionMethod || 'import',
          warnings: previewData?.warnings || [],
          uploadedAt: previewData?.uploadedAt,
          slabs: editedSlabs.map((s) => ({
            fat: Number(s.fat),
            snf: Number(s.snf),
            rate: Number(s.rate),
          })),
        },
      });
      setMsg({ type: 'success', text: res.message });
      setApproveConfirmOpen(false);
      setMode('none');
      setPreviewData(null);
      setSelectedFile(null);
      setSelectedChart(res.rateChart);
      loadCharts();
    } catch (err) {
      setApproveConfirmOpen(false);
      setMsg({ type: 'error', text: err.message });
    } finally {
      setApproving(false);
    }
  };

  const generateGrid = () => {
    const fMin = Math.round(Number(fatStart) * 10);
    const fMax = Math.round(Number(fatEnd) * 10);
    const sMin = Math.round(Number(snfStart) * 10);
    const sMax = Math.round(Number(snfEnd) * 10);
    const base = Number(baseRateAt4285);
    const fStep = Number(fatStepRate);
    const sStep = Number(snfStepRate);

    const slabs = [];
    for (let f = fMin; f <= fMax; f += 1) {
      for (let s = sMin; s <= sMax; s += 1) {
        const fat = f / 10;
        const snf = s / 10;
        const rate = Math.max(
          10,
          Math.round((base + (f - 42) * fStep + (s - 85) * sStep + Number.EPSILON) * 100) / 100
        );
        slabs.push({ fat, snf, rate });
      }
    }
    setPreviewSlabs(slabs);
  };

  const handleConfirmSave = async () => {
    setSaving(true);
    setMsg({ type: '', text: '' });
    try {
      const res = await apiRequest('/rate-charts', {
        method: 'POST',
        body: { name, effectiveFrom, notes, slabs: previewSlabs },
      });
      setMsg({ type: 'success', text: res.message });
      setConfirmOpen(false);
      setMode('none');
      setSelectedChart(res.rateChart);
      loadCharts();
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
      setConfirmOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const today = todayStr();
  const uniqueFats = Array.from(new Set((selectedChart?.slabs || []).map((s) => s.fat))).sort((a, b) => a - b);
  const uniqueSnfs = Array.from(new Set((selectedChart?.slabs || []).map((s) => s.snf))).sort((a, b) => a - b);
  const slabLookup = new Map(
    (selectedChart?.slabs || []).map((s) => [`${Number(s.fat).toFixed(1)}_${Number(s.snf).toFixed(1)}`, s.rate])
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Fat + SNF Rate Chart &amp; Auto-Import</h1>
          <p className="text-sm text-slate-500">
            Excel, CSV, PDF ya printed image upload karke rate chart extract, preview aur approve karein.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setMode(mode === 'upload' ? 'none' : 'upload')}
            className="btn-emerald inline-flex items-center gap-2 px-5 py-3 text-sm"
          >
            <Upload className="h-4 w-4" />
            {mode === 'upload' ? 'Close Upload' : 'Upload New Rate Chart'}
          </button>

          <button
            type="button"
            onClick={() => {
              const next = mode === 'builder' ? 'none' : 'builder';
              setMode(next);
              if (next === 'builder') generateGrid();
            }}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50"
          >
            <Plus className="h-4 w-4" /> {mode === 'builder' ? 'Close Builder' : 'Manual / Sudha Builder'}
          </button>
        </div>
      </div>

      {msg.text && (
        <div
          className={`flex items-center gap-2 rounded-xl border p-3.5 text-sm font-semibold ${
            msg.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-red-200 bg-red-50 text-red-700'
          }`}
        >
          {msg.type === 'success' ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
          {msg.text}
        </div>
      )}

      {/* Current Active Rate Chart Banner */}
      {activeChart && (
        <div className="rounded-2xl bg-gradient-to-r from-[#0B3126] to-[#0F4C3A] p-5 text-white shadow-card">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400/20 px-3 py-0.5 text-[11px] font-bold text-emerald-200 border border-emerald-300/25">
                <ShieldCheck className="h-3.5 w-3.5" /> CURRENT ACTIVE RATE CHART
              </span>
              <h2 className="mt-2 text-lg font-extrabold">{activeChart.name}</h2>
              <p className="text-xs text-emerald-100/80">
                Effective: <strong>{formatDateIN(activeChart.effectiveFrom)}</strong> ({activeChart.effectiveTime || '00:00'}) •{' '}
                {activeChart.slabs?.length || 0} Fat/SNF slabs • Source: {activeChart.source || 'manual'}
                {activeChart.sourceFileName ? ` (${activeChart.sourceFileName})` : ''}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedChart(activeChart)}
              className="rounded-xl bg-white px-4 py-2 text-xs font-extrabold text-[#0B3126] hover:bg-emerald-50"
            >
              View Active Matrix
            </button>
          </div>
        </div>
      )}

      {/* UPLOAD & AUTOMATIC EXTRACTION PANEL */}
      {mode === 'upload' && (
        <div className="premium-card p-6 space-y-5 border-2 border-emerald-200">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">
                Upload Rate Chart (Excel, CSV, PDF, JPG/PNG)
              </h2>
              <p className="text-xs text-slate-500">
                Free open-source parser &amp; OCR automatically extracts Fat, SNF &amp; Rate for your review before activation.
              </p>
            </div>
          </div>

          <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-emerald-300 bg-emerald-50/40 p-6 text-center transition hover:bg-emerald-50">
            <Upload className="h-8 w-8 text-emerald-700 mb-2" />
            <span className="text-sm font-extrabold text-slate-900">
              {selectedFile ? selectedFile.name : 'Click karke Excel (.xlsx), CSV, PDF ya Image (.jpg/.png) chunein'}
            </span>
            <span className="mt-1 text-xs text-slate-500">
              Supports Row Table (Fat, SNF, Rate) or 2D Matrix (Fat rows × SNF columns) • Max 10 MB
            </span>
            <input
              type="file"
              accept=".xlsx,.xls,.csv,.pdf,.jpg,.jpeg,.png"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>

          {extracting && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-sm font-bold text-amber-800">
              File padhi ja rahi hai aur Fat/SNF rates extract ho rahe hain (Image OCR mein 5–10 second lag sakte hain)...
            </div>
          )}

          {/* File Preview + Validation + Comparison */}
          {previewData && (
            <div className="space-y-5">
              <div className="grid gap-4 lg:grid-cols-12">
                {/* File Preview */}
                <div className="rounded-xl bg-slate-50 p-4 border border-slate-200 lg:col-span-4 space-y-2">
                  <div className="text-xs font-extrabold uppercase text-slate-500">File Preview</div>
                  {filePreviewUrl ? (
                    <img
                      src={filePreviewUrl}
                      alt="Uploaded chart"
                      className="max-h-48 w-full rounded-lg object-contain border border-slate-200 bg-white"
                    />
                  ) : (
                    <div className="flex items-center gap-3 rounded-xl bg-white p-3 border border-slate-200">
                      {previewData.fileName.endsWith('.pdf') ? (
                        <FileText className="h-8 w-8 text-red-600" />
                      ) : previewData.fileName.match(/\.(jpg|jpeg|png)$/i) ? (
                        <ImageIcon className="h-8 w-8 text-blue-600" />
                      ) : (
                        <FileSpreadsheet className="h-8 w-8 text-emerald-700" />
                      )}
                      <div className="min-w-0">
                        <div className="truncate text-sm font-bold text-slate-900">{previewData.fileName}</div>
                        <div className="text-xs text-slate-500">
                          Method: {previewData.extractionMethod} • {Math.round((previewData.fileSize || 0) / 1024)} KB
                        </div>
                      </div>
                    </div>
                  )}

                  {previewData.rawTextSnippet && (
                    <pre className="max-h-28 overflow-auto rounded-lg bg-slate-900 p-2 text-[10px] text-emerald-200">
                      {previewData.rawTextSnippet}
                    </pre>
                  )}
                </div>

                {/* Validation Status & Comparison */}
                <div className="space-y-3 lg:col-span-8">
                  <div className="rounded-xl bg-slate-50 p-4 border border-slate-200">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-extrabold uppercase text-slate-600">
                        Validation Status
                      </span>
                      <span
                        className={`rounded-full px-3 py-0.5 text-xs font-bold ${
                          previewData.errors?.length > 0 || editedSlabs.length === 0
                            ? 'bg-red-100 text-red-700'
                            : previewData.warnings?.length > 0 || previewData.uncertain
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-emerald-100 text-emerald-700'
                        }`}
                      >
                        {editedSlabs.length} Slabs Extracted
                      </span>
                    </div>

                    {previewData.errors?.length > 0 && (
                      <div className="mt-2 space-y-1 text-xs font-semibold text-red-700">
                        {previewData.errors.slice(0, 5).map((e, i) => (
                          <div key={i} className="flex items-start gap-1.5">
                            <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" /> {e}
                          </div>
                        ))}
                      </div>
                    )}

                    {previewData.warnings?.length > 0 && (
                      <div className="mt-2 space-y-1 text-xs font-semibold text-amber-800">
                        {previewData.warnings.slice(0, 5).map((w, i) => (
                          <div key={i} className="flex items-start gap-1.5">
                            <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" /> {w}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Comparison with currently active chart */}
                  {previewData.comparison?.hasPreviousChart && (
                    <div className="rounded-xl bg-blue-50/70 p-4 border border-blue-200 space-y-2">
                      <div className="text-xs font-extrabold uppercase text-blue-900">
                        Comparison vs Active Chart ({previewData.comparison.previousChartName})
                      </div>
                      <div className="flex flex-wrap gap-3 text-xs font-bold">
                        <span className="text-emerald-700">↑ Increased: {previewData.comparison.increasedCount}</span>
                        <span className="text-red-600">↓ Decreased: {previewData.comparison.decreasedCount}</span>
                        <span className="text-slate-600">= Unchanged: {previewData.comparison.unchangedCount}</span>
                        <span className="text-blue-700">+ New Slabs: {previewData.comparison.newSlabsCount}</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Effective Date, Time, Remarks */}
              <div className="grid gap-3 sm:grid-cols-4 rounded-xl bg-slate-50 p-4 border border-slate-200">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-bold text-slate-600">Chart Name *</label>
                  <input
                    type="text"
                    value={importName}
                    onChange={(e) => setImportName(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-bold"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600">Effective Date *</label>
                  <input
                    type="date"
                    value={importDate}
                    onChange={(e) => setImportDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-bold"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600">Effective Time</label>
                  <input
                    type="time"
                    value={importTime}
                    onChange={(e) => setImportTime(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-bold"
                  />
                </div>
                <div className="sm:col-span-4">
                  <label className="mb-1 block text-xs font-bold text-slate-600">Remarks / Source</label>
                  <input
                    type="text"
                    value={importNotes}
                    onChange={(e) => setImportNotes(e.target.value)}
                    placeholder="e.g. Sudha Union Nalanda Circular Dec 2026"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                  />
                </div>
              </div>

              {/* Editable Extracted Rate Table */}
              <div className="rounded-xl border border-slate-200 overflow-hidden">
                <div className="flex items-center justify-between bg-slate-50 px-4 py-2.5 border-b border-slate-200">
                  <span className="text-xs font-extrabold uppercase text-slate-700">
                    Extracted Rate Table (Review &amp; Edit if needed — {editedSlabs.length} rows)
                  </span>
                  <button
                    type="button"
                    onClick={addEmptySlabRow}
                    className="rounded-lg bg-white border border-slate-300 px-2.5 py-1 text-xs font-bold text-slate-700 hover:bg-slate-100"
                  >
                    + Add Row
                  </button>
                </div>
                <div className="max-h-64 overflow-y-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 sticky top-0 font-bold text-slate-500">
                      <tr>
                        <th className="px-3 py-2">Fat %</th>
                        <th className="px-3 py-2">SNF %</th>
                        <th className="px-3 py-2">Rate (₹/L)</th>
                        <th className="px-3 py-2 text-right">Remove</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {editedSlabs.slice(0, 200).map((row, idx) => (
                        <tr key={idx}>
                          <td className="px-3 py-1.5">
                            <input
                              type="number"
                              step="0.1"
                              value={row.fat}
                              onChange={(e) => updateSlabCell(idx, 'fat', e.target.value)}
                              className="w-20 rounded border border-slate-200 px-2 py-1 font-bold"
                            />
                          </td>
                          <td className="px-3 py-1.5">
                            <input
                              type="number"
                              step="0.1"
                              value={row.snf}
                              onChange={(e) => updateSlabCell(idx, 'snf', e.target.value)}
                              className="w-20 rounded border border-slate-200 px-2 py-1 font-bold"
                            />
                          </td>
                          <td className="px-3 py-1.5">
                            <input
                              type="number"
                              step="0.01"
                              value={row.rate}
                              onChange={(e) => updateSlabCell(idx, 'rate', e.target.value)}
                              className="w-24 rounded border border-slate-200 px-2 py-1 font-bold text-emerald-700"
                            />
                          </td>
                          <td className="px-3 py-1.5 text-right">
                            <button
                              type="button"
                              onClick={() => removeSlabRow(idx)}
                              className="rounded p-1 text-red-500 hover:bg-red-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {editedSlabs.length > 200 && (
                    <div className="p-2 text-center text-[11px] text-slate-500 bg-slate-50">
                      Showing first 200 rows in editor ({editedSlabs.length} total slabs will be saved).
                    </div>
                  )}
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={!importName.trim() || editedSlabs.length === 0}
                  onClick={() => setApproveConfirmOpen(true)}
                  className="btn-emerald inline-flex items-center gap-2 px-6 py-3 text-sm"
                >
                  <CheckCircle2 className="h-4 w-4" /> Approve and Activate
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* MANUAL / SUDHA REFERENCE BUILDER */}
      {mode === 'builder' && (
        <div className="premium-card p-6 border-2 border-emerald-200 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-base font-extrabold text-slate-900">
              <SlidersHorizontal className="h-5 w-5 text-emerald-700" />
              New Effective Rate Chart Builder
            </div>
            <button
              type="button"
              onClick={() => {
                setName('Sudha / COMFED Bihar Reference Chart (2026)');
                setNotes('Calibrated to 3.5/8.5 => Rs 35.50 & 6.0/9.0 => Rs 52.00. Verify with local Sudha union.');
                setFatStart('3.0');
                setFatEnd('8.5');
                setSnfStart('7.5');
                setSnfEnd('9.5');
                setBaseRateAt4285('39.56');
                setFatStepRate('0.58');
                setSnfStepRate('0.40');
                const slabs = [];
                for (let f = 30; f <= 85; f += 1) {
                  for (let s = 75; s <= 95; s += 1) {
                    const rate = Math.max(
                      20,
                      Math.round((35.5 + (f - 35) * 0.58 + (s - 85) * 0.4 + Number.EPSILON) * 100) / 100
                    );
                    slabs.push({ fat: f / 10, snf: s / 10, rate });
                  }
                }
                setPreviewSlabs(slabs);
              }}
              className="rounded-xl border border-emerald-600 bg-emerald-50 px-3.5 py-2 text-xs font-extrabold text-emerald-800 hover:bg-emerald-100"
            >
              Load Sudha (COMFED Bihar) Reference
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">Chart Name *</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Winter Rate Chart Dec 2026"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">Effective From Date *</label>
              <input
                type="date"
                value={effectiveFrom}
                onChange={(e) => setEffectiveFrom(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">Notes</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Optional note"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-3 grid-cols-2 sm:grid-cols-7 rounded-xl bg-slate-50 p-4 border border-slate-200">
            <div>
              <label className="block text-[11px] font-bold text-slate-500">Fat Min</label>
              <input type="number" step="0.1" value={fatStart} onChange={(e) => setFatStart(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm" />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-500">Fat Max</label>
              <input type="number" step="0.1" value={fatEnd} onChange={(e) => setFatEnd(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm" />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-500">SNF Min</label>
              <input type="number" step="0.1" value={snfStart} onChange={(e) => setSnfStart(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm" />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-500">SNF Max</label>
              <input type="number" step="0.1" value={snfEnd} onChange={(e) => setSnfEnd(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm" />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-500">Rate @ 4.2/8.5</label>
              <input type="number" step="0.5" value={baseRateAt4285} onChange={(e) => setBaseRateAt4285(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm font-bold" />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-500">+₹ / 0.1 Fat</label>
              <input type="number" step="0.05" value={fatStepRate} onChange={(e) => setFatStepRate(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm" />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-500">+₹ / 0.1 SNF</label>
              <input type="number" step="0.05" value={snfStepRate} onChange={(e) => setSnfStepRate(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm" />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={generateGrid}
              className="rounded-xl border border-emerald-700 px-4 py-2 text-sm font-bold text-emerald-700 hover:bg-emerald-50"
            >
              Generate Preview ({previewSlabs.length} slabs)
            </button>

            <button
              type="button"
              disabled={!name.trim() || previewSlabs.length === 0}
              onClick={() => setConfirmOpen(true)}
              className="btn-emerald px-5 py-2.5 text-sm"
            >
              Save New Rate Chart
            </button>
          </div>
        </div>
      )}

      {/* RATE HISTORY & VERSION CONTROL */}
      <div className="premium-card overflow-hidden">
        <div className="flex items-center gap-2 border-b border-slate-100 px-5 py-4 font-extrabold text-slate-900">
          <History className="h-5 w-5 text-emerald-700" />
          Rate Chart Versions &amp; History ({charts.length})
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-slate-50 text-xs font-bold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Chart Name &amp; Source</th>
                <th className="px-4 py-3">Effective From</th>
                <th className="px-4 py-3">Approved By &amp; Date</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Matrix</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {charts.map((ch) => {
                const isCurrent = activeChart && String(activeChart._id) === String(ch._id);
                const isScheduled = ch.effectiveFrom > today;
                return (
                  <tr
                    key={ch._id}
                    className={selectedChart?._id === ch._id ? 'bg-emerald-50/50' : 'hover:bg-slate-50'}
                  >
                    <td className="px-4 py-3">
                      <div className="font-bold text-slate-900">{ch.name}</div>
                      <div className="text-xs text-slate-500">
                        {ch.slabs.length} slabs • Source: {ch.source || 'manual'}
                        {ch.sourceFileName ? ` (${ch.sourceFileName})` : ''}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-semibold">
                      {formatDateIN(ch.effectiveFrom)} ({ch.effectiveTime || '00:00'})
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      <div>{ch.approvedBy?.name || 'System / Owner'}</div>
                      <div>{ch.approvedAt ? new Date(ch.approvedAt).toLocaleDateString('en-IN') : '—'}</div>
                    </td>
                    <td className="px-4 py-3">
                      {isCurrent ? (
                        <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                          ACTIVE
                        </span>
                      ) : isScheduled ? (
                        <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800">
                          SCHEDULED
                        </span>
                      ) : (
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                          PREVIOUS
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedChart(ch)}
                        className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-emerald-400 hover:text-emerald-700"
                      >
                        View Table
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Selected Matrix Table */}
      {loading ? (
        <div className="py-8 text-center text-sm text-slate-500">Loading rate chart...</div>
      ) : selectedChart ? (
        <div className="premium-card overflow-hidden">
          <div className="border-b border-slate-100 px-5 py-3 flex flex-wrap justify-between items-center gap-2">
            <div className="font-extrabold text-slate-900">
              {selectedChart.name} (Effective {formatDateIN(selectedChart.effectiveFrom)})
            </div>
            <span className="text-xs text-slate-500">Rows: Fat % | Columns: SNF % (₹ / Ltr)</span>
          </div>
          <div className="overflow-x-auto max-h-[520px]">
            <table className="w-full text-center text-xs">
              <thead className="bg-slate-50 sticky top-0 z-10 font-bold text-slate-600">
                <tr>
                  <th className="px-3 py-2.5 text-left bg-slate-100 sticky left-0 z-20">Fat \ SNF</th>
                  {uniqueSnfs.map((s) => (
                    <th key={s} className="px-2.5 py-2.5 border-l border-slate-200">
                      {Number(s).toFixed(1)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {uniqueFats.map((f) => (
                  <tr key={f} className="hover:bg-emerald-50/40">
                    <td className="px-3 py-2 text-left font-extrabold text-emerald-800 bg-slate-50 sticky left-0 border-r border-slate-200">
                      {Number(f).toFixed(1)}%
                    </td>
                    {uniqueSnfs.map((s) => {
                      const r = slabLookup.get(`${Number(f).toFixed(1)}_${Number(s).toFixed(1)}`);
                      return (
                        <td key={s} className="px-2.5 py-2 border-l border-slate-100 font-medium text-slate-700 num-tabular">
                          {r !== undefined ? Number(r).toFixed(2) : '—'}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      <ConfirmModal
        open={approveConfirmOpen}
        variant="primary"
        title="Approve & Activate Rate Chart"
        message="Kya aap is rate chart ko approve aur activate karna chahte hain? Purani milk collection entries, payments aur farmer ledgers bilkul change nahi honge."
        details={[
          { label: 'Chart Name', value: importName },
          { label: 'Effective Date & Time', value: `${formatDateIN(importDate)} (${importTime})` },
          { label: 'Total Slabs', value: `${editedSlabs.length} Fat/SNF entries` },
          { label: 'Source File', value: previewData?.fileName || '—' },
        ]}
        confirmLabel="Approve & Activate"
        loading={approving}
        onConfirm={handleApproveImport}
        onCancel={() => setApproveConfirmOpen(false)}
      />

      <ConfirmModal
        open={confirmOpen}
        variant="warning"
        title="Confirm Rate Chart Update"
        message="Kya aap yeh naya rate chart save karna chahte hain? Purani milk entries ka rate aur amount change nahi hoga."
        details={[
          { label: 'Chart Name', value: name },
          { label: 'Effective From', value: formatDateIN(effectiveFrom) },
          { label: 'Total Fat/SNF Slabs', value: `${previewSlabs.length} entries` },
        ]}
        confirmLabel="Confirm & Save Chart"
        loading={saving}
        onConfirm={handleConfirmSave}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
