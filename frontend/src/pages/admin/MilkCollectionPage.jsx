import React, { useEffect, useRef, useState } from 'react';
import {
  Milk,
  Printer,
  Ban,
  CheckCircle2,
  AlertTriangle,
  Sun,
  Moon,
  Search,
  Zap,
  Eye,
  MessageCircle,
  MessageSquare,
} from 'lucide-react';
import { apiRequest } from '../../api/client';
import { formatDateIN, formatINR, todayStr } from '../../utils/format';
import ConfirmModal from '../../components/ConfirmModal';
import CollectionSlipModal, { buildSlipShareText } from '../../components/CollectionSlipModal';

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
  const [machineAmount, setMachineAmount] = useState('');
  const [idempotencyKey, setIdempotencyKey] = useState(makeKey);
  const [fastEntryMode, setFastEntryMode] = useState(true);

  // Refs for keyboard Enter navigation in Fast Entry Mode
  const farmerCodeRef = useRef(null);
  const litresRef = useRef(null);
  const fatRef = useRef(null);
  const snfRef = useRef(null);

  // Live rate lookup
  const [rateLookup, setRateLookup] = useState({ rate: null, error: '', chartName: '' });
  const [collections, setCollections] = useState([]);
  const [todaySummary, setTodaySummary] = useState(null);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState({ type: '', text: '' });

  // Last saved receipt bar (Print / WhatsApp / SMS / View)
  const [lastSaved, setLastSaved] = useState(null);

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

  // Live Rate Chart Lookup from backend (read-only)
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
    }, 180);

    return () => clearTimeout(timer);
  }, [date, fat, snf]);

  const computedAmount =
    rateLookup.rate !== null && Number(litres) > 0
      ? Math.round((Number(litres) * Math.round(rateLookup.rate * 100))) / 100
      : null;

  const machineDiff =
    computedAmount !== null && machineAmount !== '' && Number.isFinite(Number(machineAmount))
      ? Math.round((Number(machineAmount) - computedAmount + Number.EPSILON) * 100) / 100
      : null;

  const submitCollection = async (confirmDuplicate = false, confirmAnomaly = false) => {
    if (saving) return;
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
          machineAmount: machineAmount !== '' ? Number(machineAmount) : null,
          idempotencyKey,
          confirmDuplicate,
          confirmAnomaly,
        },
      });
      setDupModal(null);
      setAnomalyModal(null);
      setDupConfirmedState(false);
      setStatusMsg({
        type: 'success',
        text: `${res.message} Receipt: ${res.collection.slipNumber}`,
      });
      setLastSaved(res.collection);
      setIdempotencyKey(makeKey());
      loadListAndSummary(date);

      if (fastEntryMode) {
        setFarmerCode('');
        setLitres('');
        setFat('');
        setSnf('');
        setMachineAmount('');
        setRateLookup({ rate: null, error: '', chartName: '' });
        setTimeout(() => farmerCodeRef.current?.focus(), 50);
      }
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

  const handleEnterNext = (e, nextRef, isFinal = false) => {
    if (e.key !== 'Enter') return;
    if (!fastEntryMode) return;
    e.preventDefault();
    if (isFinal) {
      if (!saving && farmerInfo && rateLookup.rate !== null && Number(litres) > 0) {
        submitCollection(false, false);
      }
    } else if (nextRef?.current) {
      nextRef.current.focus();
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

  const buildShareLinks = (col) => {
    const mobile = String(col.farmer?.mobile || '').replace(/\D/g, '').slice(-10);
    const txt = encodeURIComponent(buildSlipShareText(col));
    return {
      whatsapp: mobile ? `https://wa.me/91${mobile}?text=${txt}` : `https://wa.me/?text=${txt}`,
      sms: mobile ? `sms:+91${mobile}?body=${txt}` : `sms:?body=${txt}`,
    };
  };

  return (
    <div className="space-y-6">
      {/* Header & Live Summary */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Milk Collection Entry</h1>
          <p className="text-sm text-slate-500">
            Weight in Litres • Backend Fat/SNF rate calculation &amp; sequential receipt number
          </p>
        </div>

        {todaySummary && (
          <div className="flex flex-wrap gap-2 text-xs font-bold num-tabular">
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

      {/* Post-Save Receipt Bar (View / Print / WhatsApp / SMS — zero new entry on click!) */}
      {lastSaved && (
        <div className="flex flex-col gap-3 rounded-2xl bg-gradient-to-r from-[#0B3126] to-[#0F4C3A] p-4 text-white shadow-card sm:flex-row sm:items-center sm:justify-between">
          <div className="text-xs sm:text-sm">
            <div className="font-extrabold text-emerald-200">
              Saved Receipt: {lastSaved.slipNumber}
            </div>
            <div>
              {lastSaved.farmerCode} ({lastSaved.farmer?.name}) • {lastSaved.litres} Ltr •{' '}
              <strong>{formatINR(lastSaved.amount)}</strong>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSlipCollection(lastSaved)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-extrabold text-[#0B3126] hover:bg-emerald-50"
            >
              <Eye className="h-3.5 w-3.5" /> View
            </button>
            <button
              type="button"
              onClick={() => setSlipCollection(lastSaved)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3.5 py-2 text-xs font-bold text-white hover:bg-white/25"
            >
              <Printer className="h-3.5 w-3.5" /> Print
            </button>
            <a
              href={buildShareLinks(lastSaved).whatsapp}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-400"
            >
              <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
            </a>
            <a
              href={buildShareLinks(lastSaved).sms}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-700"
            >
              <MessageSquare className="h-3.5 w-3.5" /> SMS
            </a>
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Entry Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitCollection(false, false);
          }}
          className="premium-card p-5 sm:p-6 space-y-4 lg:col-span-5"
        >
          {/* Fast Entry Mode Toggle */}
          <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5 border border-slate-200">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
              <Zap className={`h-4 w-4 ${fastEntryMode ? 'text-amber-500' : 'text-slate-400'}`} />
              Fast Entry Mode (Enter → Next Field)
            </div>
            <button
              type="button"
              onClick={() => setFastEntryMode((v) => !v)}
              className={`rounded-full px-3 py-1 text-[11px] font-extrabold transition ${
                fastEntryMode ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-600'
              }`}
            >
              {fastEntryMode ? 'ON' : 'OFF'}
            </button>
          </div>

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
                ref={farmerCodeRef}
                type="text"
                list="farmers-datalist"
                required
                value={farmerCode}
                onChange={(e) => setFarmerCode(e.target.value.toUpperCase())}
                onKeyDown={(e) => handleEnterNext(e, litresRef)}
                placeholder="Type Farmer Code..."
                className="w-full rounded-xl border border-slate-300 py-2.5 pl-9 pr-3 text-base font-bold uppercase focus:border-emerald-600 focus:outline-none"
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
                ref={litresRef}
                type="number"
                step="0.1"
                min="0.1"
                required
                value={litres}
                onChange={(e) => setLitres(e.target.value)}
                onKeyDown={(e) => handleEnterNext(e, fatRef)}
                placeholder="7.0"
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-base font-bold"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">Fat % *</label>
              <input
                ref={fatRef}
                type="number"
                step="0.1"
                min="1"
                required
                value={fat}
                onChange={(e) => setFat(e.target.value)}
                onKeyDown={(e) => handleEnterNext(e, snfRef)}
                placeholder="4.2"
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-base font-bold"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">SNF % *</label>
              <input
                ref={snfRef}
                type="number"
                step="0.1"
                min="1"
                required
                value={snf}
                onChange={(e) => setSnf(e.target.value)}
                onKeyDown={(e) => handleEnterNext(e, null, true)}
                placeholder="8.5"
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-base font-bold"
              />
            </div>
          </div>

          {/* Read-only Rate & Total Amount + Optional Machine Amount Match */}
          {rateLookup.error ? (
            <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{rateLookup.error}</span>
            </div>
          ) : (
            <div className="rounded-xl bg-[#0B3126] text-white p-4 space-y-2">
              <div className="flex items-center justify-between text-xs text-emerald-200">
                <span>Rate per Litre (Chart):</span>
                <span className="font-extrabold text-sm text-white num-tabular">
                  {rateLookup.rate !== null ? `${formatINR(rateLookup.rate)} / Ltr` : '—'}
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-white/15 pt-2">
                <span className="text-sm font-bold text-emerald-100">Total Amount:</span>
                <span className="text-xl font-extrabold text-emerald-300 num-tabular">
                  {computedAmount !== null ? formatINR(computedAmount) : '—'}
                </span>
              </div>
              {rateLookup.chartName && (
                <div className="text-[11px] text-emerald-200/70">Chart: {rateLookup.chartName}</div>
              )}
            </div>
          )}

          {/* Optional Machine Amount Comparison */}
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-600">
              Machine Amount (₹, Optional — Match Check)
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={machineAmount}
              onChange={(e) => setMachineAmount(e.target.value)}
              placeholder="Machine par dikha amount daalein (optional)"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold"
            />
            {machineDiff !== null && (
              <div
                className={`mt-1.5 text-xs font-bold ${
                  Math.abs(machineDiff) <= 0.01 ? 'text-emerald-700' : 'text-amber-700'
                }`}
              >
                {Math.abs(machineDiff) <= 0.01
                  ? '✓ Machine amount se exact match hai'
                  : `⚠ Machine aur App amount mein farq hai: ${machineDiff > 0 ? '+' : ''}${formatINR(machineDiff)}`}
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={saving || !farmerInfo || rateLookup.rate === null}
            className="btn-emerald flex w-full items-center justify-center gap-2 py-3.5 text-base"
          >
            <CheckCircle2 className="h-5 w-5" />
            {saving ? 'Saving...' : 'Save Collection'}
          </button>
        </form>

        {/* Entries Table for Selected Date */}
        <div className="premium-card overflow-hidden lg:col-span-7">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h2 className="text-base font-extrabold text-slate-900">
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
                    <th className="px-3.5 py-3">Farmer &amp; Receipt</th>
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
                        <div className="font-extrabold text-emerald-800">{c.farmerCode}</div>
                        <div className="text-xs text-slate-700 font-semibold">{c.farmer?.name}</div>
                        <div className="text-[10px] font-mono text-slate-400">{c.slipNumber}</div>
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
                        <div className="font-bold text-slate-900 num-tabular">{c.litres} L</div>
                        <div className="text-xs text-slate-500 num-tabular">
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
                      <td className="px-3.5 py-3 font-extrabold text-emerald-700 num-tabular">
                        {formatINR(c.amount)}
                      </td>
                      <td className="px-3.5 py-3 text-right">
                        <div className="flex justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => setSlipCollection(c)}
                            title="View / Print / Share Slip"
                            className="rounded-lg bg-slate-100 p-2 text-slate-700 hover:bg-emerald-50 hover:text-emerald-700"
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

      {/* Milk Quality Anomaly Warning Modal */}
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
