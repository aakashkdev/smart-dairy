import React, { useEffect, useState } from 'react';
import {
  Milk,
  Printer,
  Ban,
  CheckCircle2,
  AlertTriangle,
  Sun,
  Moon,
  Search,
} from 'lucide-react';
import { apiRequest } from '../../api/client';
import { formatDateIN, formatINR, todayStr } from '../../utils/format';
import ConfirmModal from '../../components/ConfirmModal';
import CollectionSlipModal from '../../components/CollectionSlipModal';

function makeKey() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export default function MilkCollectionPage() {
  const [date, setDate] = useState(todayStr());
  const [session, setSession] = useState('Morning');
  const [farmerCode, setFarmerCode] = useState('');
  const [farmerInfo, setFarmerInfo] = useState(null);
  const [farmersList, setFarmersList] = useState([]);

  const [litres, setLitres] = useState('');
  const [fat, setFat] = useState('');
  const [snf, setSnf] = useState('');
  const [idempotencyKey, setIdempotencyKey] = useState(makeKey);

  // Live rate lookup
  const [rateLookup, setRateLookup] = useState({ rate: null, error: '', chartName: '' });
  const [collections, setCollections] = useState([]);
  const [todaySummary, setTodaySummary] = useState(null);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState({ type: '', text: '' });

  // Modals
  const [dupModal, setDupModal] = useState(null);
  const [anomalyModal, setAnomalyModal] = useState(null);
  const [dupConfirmedState, setDupConfirmedState] = useState(false);
  const [slipCollection, setSlipCollection] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState('');

  const loadListAndSummary = async (targetDate = date) => {
    const [colRes, sumRes] = await Promise.all([
      apiRequest(`/collections?date=${targetDate}`),
      apiRequest(`/collections/today-summary?date=${targetDate}`),
    ]);
    setCollections(colRes.collections);
    setTodaySummary(sumRes.summary);
  };

  useEffect(() => {
    apiRequest('/farmers?active=true').then((r) => setFarmersList(r.farmers));
  }, []);

  useEffect(() => {
    loadListAndSummary(date);
  }, [date]);

  // Fast farmer lookup when farmerCode matches
  useEffect(() => {
    const code = farmerCode.trim().toUpperCase();
    if (!code) {
      setFarmerInfo(null);
      return;
    }
    const found = farmersList.find((f) => f.farmerCode === code);
    setFarmerInfo(found || null);
  }, [farmerCode, farmersList]);

  // Live Rate Chart Lookup without guessing
  useEffect(() => {
    const f = Number(fat);
    const s = Number(snf);
    if (!fat || !snf || f <= 0 || s <= 0) {
      setRateLookup({ rate: null, error: '', chartName: '' });
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const res = await apiRequest(`/rate-charts/lookup?date=${date}&fat=${f}&snf=${s}`);
        setRateLookup({ rate: res.rate, error: '', chartName: res.rateChartName });
      } catch (err) {
        setRateLookup({ rate: null, error: err.message, chartName: '' });
      }
    }, 200);

    return () => clearTimeout(timer);
  }, [date, fat, snf]);

  const computedAmount =
    rateLookup.rate !== null && Number(litres) > 0
      ? Math.round((Number(litres) * rateLookup.rate + Number.EPSILON) * 100) / 100
      : null;

  const submitCollection = async (confirmDuplicate = false, confirmAnomaly = false) => {
    setStatusMsg({ type: '', text: '' });
    setSaving(true);
    try {
      const res = await apiRequest('/collections', {
        method: 'POST',
        body: {
          farmerCode,
          date,
          session,
          litres: Number(litres),
          fat: Number(fat),
          snf: Number(snf),
          idempotencyKey,
          confirmDuplicate,
          confirmAnomaly,
        },
      });
      setDupModal(null);
      setAnomalyModal(null);
      setDupConfirmedState(false);
      setStatusMsg({ type: 'success', text: res.message });
      setSlipCollection(res.collection);
      // Reset inputs & generate fresh idempotencyKey for next farmer
      setFarmerCode('');
      setLitres('');
      setFat('');
      setSnf('');
      setRateLookup({ rate: null, error: '', chartName: '' });
      setIdempotencyKey(makeKey());
      loadListAndSummary(date);
    } catch (err) {
      if (err.code === 'DUPLICATE_SESSION_CONFIRM_REQUIRED') {
        setDupConfirmedState(false);
        setDupModal(err.message);
      } else if (err.code === 'QUALITY_ANOMALY_CONFIRM_REQUIRED') {
        setDupConfirmedState(confirmDuplicate);
        setDupModal(null);
        setAnomalyModal(err.details?.anomaly || { message: err.message });
      } else {
        setStatusMsg({ type: 'error', text: err.message });
      }
    } finally {
      setSaving(false);
    }
  };

  const handleCancelEntry = async (e) => {
    e.preventDefault();
    try {
      const res = await apiRequest(`/collections/${cancelTarget._id}/cancel`, {
        method: 'POST',
        body: { reason: cancelReason },
      });
      setStatusMsg({ type: 'success', text: res.message });
      setCancelTarget(null);
      setCancelReason('');
      loadListAndSummary(date);
    } catch (err) {
      setStatusMsg({ type: 'error', text: err.message });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Milk Collection Entry</h1>
          <p className="text-sm text-slate-500">
            Machine ki reading daalein — Rate aur Amount unified Fat/SNF chart se calculate hoga
          </p>
        </div>

        {todaySummary && (
          <div className="flex flex-wrap gap-2 text-xs font-bold">
            <span className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-amber-800">
              Morning: {todaySummary.morning.litres} L
            </span>
            <span className="rounded-xl bg-indigo-50 border border-indigo-200 px-3 py-2 text-indigo-800">
              Evening: {todaySummary.evening.litres} L
            </span>
            <span className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-emerald-800">
              Total: {todaySummary.totalLitres} L ({formatINR(todaySummary.totalAmount)})
            </span>
          </div>
        )}
      </div>

      {statusMsg.text && (
        <div
          className={`rounded-xl border p-3.5 text-sm font-semibold ${
            statusMsg.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-red-200 bg-red-50 text-red-700'
          }`}
        >
          {statusMsg.text}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Entry Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitCollection(false);
          }}
          className="rounded-2xl bg-white p-5 sm:p-6 border border-slate-200 shadow-xs space-y-4 lg:col-span-5"
        >
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-semibold"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">Session</label>
              <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => setSession('Morning')}
                  className={`flex items-center justify-center gap-1 rounded-lg py-2 text-xs font-bold ${
                    session === 'Morning' ? 'bg-amber-500 text-white shadow-xs' : 'text-slate-600'
                  }`}
                >
                  <Sun className="h-3.5 w-3.5" /> Morning
                </button>
                <button
                  type="button"
                  onClick={() => setSession('Evening')}
                  className={`flex items-center justify-center gap-1 rounded-lg py-2 text-xs font-bold ${
                    session === 'Evening' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600'
                  }`}
                >
                  <Moon className="h-3.5 w-3.5" /> Evening
                </button>
              </div>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-600">
              Farmer Code (e.g. F012) *
            </label>
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                list="farmers-datalist"
                required
                value={farmerCode}
                onChange={(e) => setFarmerCode(e.target.value.toUpperCase())}
                placeholder="Type Farmer Code..."
                className="w-full rounded-xl border border-slate-300 py-2.5 pl-9 pr-3 text-base font-bold uppercase focus:border-blue-500 focus:outline-hidden"
              />
              <datalist id="farmers-datalist">
                {farmersList.map((f) => (
                  <option key={f._id} value={f.farmerCode}>
                    {f.farmerCode} — {f.name} ({f.village})
                  </option>
                ))}
              </datalist>
            </div>
            {farmerCode && (
              <div className="mt-1.5 text-xs font-semibold">
                {farmerInfo ? (
                  <span className="text-emerald-700">
                    ✓ {farmerInfo.name} • {farmerInfo.village}
                  </span>
                ) : (
                  <span className="text-red-600">Farmer code nahi mila</span>
                )}
              </div>
            )}
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">Litres *</label>
              <input
                type="number"
                step="0.1"
                min="0.1"
                required
                value={litres}
                onChange={(e) => setLitres(e.target.value)}
                placeholder="7.0"
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-base font-bold"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">Fat % *</label>
              <input
                type="number"
                step="0.1"
                min="1"
                required
                value={fat}
                onChange={(e) => setFat(e.target.value)}
                placeholder="4.2"
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-base font-bold"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">SNF % *</label>
              <input
                type="number"
                step="0.1"
                min="1"
                required
                value={snf}
                onChange={(e) => setSnf(e.target.value)}
                placeholder="8.5"
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-base font-bold"
              />
            </div>
          </div>

          {/* Live Rate & Amount Calculation Box */}
          {rateLookup.error ? (
            <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{rateLookup.error}</span>
            </div>
          ) : (
            <div className="rounded-xl bg-blue-50/70 border border-blue-200 p-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-600 font-medium">Rate per Litre:</span>
                <span className="font-extrabold text-blue-800">
                  {rateLookup.rate !== null ? `${formatINR(rateLookup.rate)} / Ltr` : '—'}
                </span>
              </div>
              <div className="mt-2 flex items-center justify-between border-t border-blue-200 pt-2">
                <span className="text-sm font-bold text-slate-800">Calculated Amount:</span>
                <span className="text-xl font-extrabold text-emerald-700">
                  {computedAmount !== null ? formatINR(computedAmount) : '—'}
                </span>
              </div>
              {rateLookup.chartName && (
                <div className="mt-1 text-[11px] text-slate-500">Chart: {rateLookup.chartName}</div>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={saving || !farmerInfo || rateLookup.rate === null}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-3.5 text-base font-bold text-white shadow-sm hover:bg-blue-700 disabled:opacity-50"
          >
            <CheckCircle2 className="h-5 w-5" />
            {saving ? 'Saving...' : 'Save & Print Slip'}
          </button>
        </form>

        {/* Entries Table for Selected Date */}
        <div className="rounded-2xl bg-white border border-slate-200 shadow-xs overflow-hidden lg:col-span-7">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h2 className="text-base font-bold text-slate-900">
              Entries for {formatDateIN(date)}
            </h2>
            <span className="text-xs font-semibold text-slate-500">{collections.length} records</span>
          </div>

          {collections.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              <Milk className="mx-auto mb-2 h-8 w-8 text-slate-300" />
              Is date par abhi tak koi milk entry nahi hai.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs font-bold uppercase text-slate-500">
                  <tr>
                    <th className="px-3.5 py-3">Farmer</th>
                    <th className="px-3.5 py-3">Session</th>
                    <th className="px-3.5 py-3">Qty / Quality</th>
                    <th className="px-3.5 py-3">Amount</th>
                    <th className="px-3.5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {collections.map((c) => (
                    <tr
                      key={c._id}
                      className={c.status === 'cancelled' ? 'bg-red-50/40 line-through opacity-65' : 'hover:bg-slate-50'}
                    >
                      <td className="px-3.5 py-3">
                        <div className="font-extrabold text-blue-700">{c.farmerCode}</div>
                        <div className="text-xs text-slate-600">{c.farmer?.name}</div>
                      </td>
                      <td className="px-3.5 py-3">
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                            c.session === 'Morning'
                              ? 'bg-amber-50 text-amber-700'
                              : 'bg-indigo-50 text-indigo-700'
                          }`}
                        >
                          {c.session}
                        </span>
                      </td>
                      <td className="px-3.5 py-3">
                        <div className="font-bold text-slate-900">{c.litres} L</div>
                        <div className="text-xs text-slate-500">
                          F: {c.fat}% • S: {c.snf}% • {formatINR(c.rate)}/L
                        </div>
                        {c.anomalyAlert?.hasAlert && (
                          <div className="mt-1 inline-flex items-center gap-1 rounded-md bg-amber-50 border border-amber-200 px-2 py-0.5 text-[11px] font-bold text-amber-800 no-underline">
                            <AlertTriangle className="h-3 w-3" /> Quality Alert
                          </div>
                        )}
                        {c.status === 'cancelled' && (
                          <div className="text-[11px] font-bold text-red-700 no-underline">
                            Cancelled: {c.cancelReason}
                          </div>
                        )}
                      </td>
                      <td className="px-3.5 py-3 font-extrabold text-emerald-700">
                        {formatINR(c.amount)}
                      </td>
                      <td className="px-3.5 py-3 text-right">
                        <div className="flex justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => setSlipCollection(c)}
                            title="Print Slip"
                            className="rounded-lg bg-slate-100 p-2 text-slate-700 hover:bg-blue-50 hover:text-blue-700"
                          >
                            <Printer className="h-4 w-4" />
                          </button>
                          {c.status === 'active' && (
                            <button
                              type="button"
                              onClick={() => {
                                setCancelTarget(c);
                                setCancelReason('');
                              }}
                              title="Cancel Entry with Reason"
                              className="rounded-lg bg-red-50 p-2 text-red-600 hover:bg-red-100"
                            >
                              <Ban className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Duplicate session confirmation */}
      <ConfirmModal
        open={Boolean(dupModal)}
        variant="warning"
        title="Duplicate Session Entry Warning"
        message={dupModal}
        details={[
          { label: 'Farmer', value: `${farmerInfo?.name || ''} (${farmerCode})` },
          { label: 'Date & Session', value: `${formatDateIN(date)} • ${session}` },
          { label: 'New Quantity', value: `${litres} Ltr (${formatINR(computedAmount || 0)})` },
        ]}
        confirmLabel="Haan, Doosri Entry Save Karein"
        loading={saving}
        onConfirm={() => submitCollection(true, false)}
        onCancel={() => setDupModal(null)}
      />

      {/* Milk Quality Anomaly Warning Modal (Operator can proceed with "Theek hai, save karo") */}
      <ConfirmModal
        open={Boolean(anomalyModal)}
        variant="warning"
        title="Milk Quality Dhyan Dein"
        message={anomalyModal?.message || ''}
        details={[
          { label: 'Farmer', value: `${farmerInfo?.name || ''} (${farmerCode})` },
          { label: 'Current Reading', value: `Fat ${fat}% • SNF ${snf}%` },
          ...(anomalyModal?.avgFat != null
            ? [
                {
                  label: `30-Din Average (${anomalyModal.sampleCount} entries)`,
                  value: `Fat ${anomalyModal.avgFat}% • SNF ${anomalyModal.avgSnf}%`,
                },
              ]
            : []),
        ]}
        confirmLabel="Theek hai, save karo"
        cancelLabel="Reading Check Karein"
        loading={saving}
        onConfirm={() => submitCollection(dupConfirmedState, true)}
        onCancel={() => setAnomalyModal(null)}
      />

      {/* Cancel with reason modal */}
      {cancelTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <h3 className="text-lg font-extrabold text-slate-900">
              Cancel Milk Entry ({cancelTarget.farmerCode})
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Galat entry delete nahi hogi; cancel mark hokar ledger mein reversal entry jud jayegi.
            </p>
            <form onSubmit={handleCancelEntry} className="mt-4 space-y-4">
              <textarea
                required
                rows={3}
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="Cancel karne ka reason likhein (e.g. Fat reading 4.5 ki jagah 5.4 daal diya)"
                className="w-full rounded-xl border border-slate-300 p-3 text-sm"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCancelTarget(null)}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold"
                >
                  Back
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-red-600 px-4 py-2 text-sm font-bold text-white hover:bg-red-700"
                >
                  Confirm Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <CollectionSlipModal collection={slipCollection} onClose={() => setSlipCollection(null)} />
    </div>
  );
}
