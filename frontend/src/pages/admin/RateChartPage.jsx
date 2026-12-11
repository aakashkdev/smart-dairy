import React, { useEffect, useState } from 'react';
import { SlidersHorizontal, Plus, CheckCircle2, AlertCircle } from 'lucide-react';
import { apiRequest } from '../../api/client';
import { formatDateIN, formatINR, todayStr } from '../../utils/format';
import ConfirmModal from '../../components/ConfirmModal';

export default function RateChartPage() {
  const [charts, setCharts] = useState([]);
  const [selectedChart, setSelectedChart] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);

  // Builder state
  const [name, setName] = useState('');
  const [effectiveFrom, setEffectiveFrom] = useState(todayStr());
  const [notes, setNotes] = useState('');
  const [fatStart, setFatStart] = useState('3.5');
  const [fatEnd, setFatEnd] = useState('7.0');
  const [snfStart, setSnfStart] = useState('8.0');
  const [snfEnd, setSnfEnd] = useState('9.2');
  const [baseRateAt4285, setBaseRateAt4285] = useState('50');
  const [fatStepRate, setFatStepRate] = useState('0.75'); // per 0.1 fat
  const [snfStepRate, setSnfStepRate] = useState('0.35'); // per 0.1 snf

  const [previewSlabs, setPreviewSlabs] = useState([]);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });

  const loadCharts = async () => {
    setLoading(true);
    try {
      const res = await apiRequest('/rate-charts');
      setCharts(res.rateCharts);
      if (res.rateCharts.length > 0 && !selectedChart) {
        setSelectedChart(res.rateCharts[0]);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCharts();
  }, []);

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
      setShowCreate(false);
      setSelectedChart(res.rateChart);
      loadCharts();
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
      setConfirmOpen(false);
    } finally {
      setSaving(false);
    }
  };

  // Build matrix view for selectedChart (sample slice or full)
  const uniqueFats = Array.from(new Set((selectedChart?.slabs || []).map((s) => s.fat))).sort((a, b) => a - b);
  const uniqueSnfs = Array.from(new Set((selectedChart?.slabs || []).map((s) => s.snf))).sort((a, b) => a - b);
  const slabLookup = new Map(
    (selectedChart?.slabs || []).map((s) => [`${s.fat.toFixed(1)}_${s.snf.toFixed(1)}`, s.rate])
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Fat + SNF Rate Chart</h1>
          <p className="text-sm text-slate-500">
            Ek unified Fat + SNF rate chart. Naya rate chart banane par purani entries nahi badalti.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setShowCreate(!showCreate);
            if (!showCreate) generateGrid();
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" /> {showCreate ? 'Close Builder' : 'Naya Rate Chart Banayein'}
        </button>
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

      {showCreate && (
        <div className="rounded-2xl bg-white p-6 border border-emerald-200 shadow-sm space-y-4">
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
              className="rounded-xl border border-blue-600 px-4 py-2 text-sm font-bold text-blue-600 hover:bg-blue-50"
            >
              Generate Preview ({previewSlabs.length} slabs)
            </button>

            <button
              type="button"
              disabled={!name.trim() || previewSlabs.length === 0}
              onClick={() => setConfirmOpen(true)}
              className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              Save New Rate Chart
            </button>
          </div>
        </div>
      )}

      {/* Chart selector tabs */}
      <div className="flex flex-wrap gap-2">
        {charts.map((ch) => (
          <button
            key={ch._id}
            type="button"
            onClick={() => setSelectedChart(ch)}
            className={`rounded-xl border px-4 py-2 text-left text-xs transition ${
              selectedChart?._id === ch._id
                ? 'border-blue-600 bg-blue-600 text-white shadow-xs'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <div className="font-extrabold">{ch.name}</div>
            <div className="opacity-80">
              Effective: {formatDateIN(ch.effectiveFrom)} • {ch.slabs.length} slabs
            </div>
          </button>
        ))}
      </div>

      {/* Matrix Table */}
      {loading ? (
        <div className="py-8 text-center text-sm text-slate-500">Loading rate chart...</div>
      ) : selectedChart ? (
        <div className="rounded-2xl bg-white border border-slate-200 shadow-xs overflow-hidden">
          <div className="border-b border-slate-100 px-5 py-3 flex flex-wrap justify-between items-center gap-2">
            <div className="font-bold text-slate-900">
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
                      {s.toFixed(1)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {uniqueFats.map((f) => (
                  <tr key={f} className="hover:bg-blue-50/40">
                    <td className="px-3 py-2 text-left font-extrabold text-blue-700 bg-slate-50 sticky left-0 border-r border-slate-200">
                      {f.toFixed(1)}%
                    </td>
                    {uniqueSnfs.map((s) => {
                      const r = slabLookup.get(`${f.toFixed(1)}_${s.toFixed(1)}`);
                      return (
                        <td key={s} className="px-2.5 py-2 border-l border-slate-100 font-medium text-slate-700">
                          {r !== undefined ? r.toFixed(2) : '—'}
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
