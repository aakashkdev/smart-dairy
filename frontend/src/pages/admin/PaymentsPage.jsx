import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, IndianRupee, CheckCircle2, AlertCircle } from 'lucide-react';
import { apiRequest } from '../../api/client';
import { formatDateIN, formatINR, getBalanceBadge, todayStr } from '../../utils/format';
import ConfirmModal from '../../components/ConfirmModal';

function makeKey() {
  return `pay-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export default function PaymentsPage() {
  const [searchParams] = useSearchParams();
  const [farmerCode, setFarmerCode] = useState(searchParams.get('code') || 'F012');
  const [cycleKey, setCycleKey] = useState('');
  const [farmersList, setFarmersList] = useState([]);

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Payment form
  const [amount, setAmount] = useState('');
  const [paymentMode, setPaymentMode] = useState('Cash');
  const [payDate, setPayDate] = useState(todayStr());
  const [remarks, setRemarks] = useState('');
  const [idempotencyKey, setIdempotencyKey] = useState(makeKey);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    apiRequest('/farmers').then((r) => setFarmersList(r.farmers));
  }, []);

  const fetchSummary = async (code = farmerCode, ck = cycleKey) => {
    const clean = code.trim().toUpperCase();
    if (!clean) return;
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({ farmerCode: clean });
      if (ck) params.set('cycleKey', ck);
      const res = await apiRequest(`/payments/farmer-summary?${params.toString()}`);
      setData(res);
      if (!ck && res.summary?.cycle?.cycleKey) {
        setCycleKey(res.summary.cycle.cycleKey);
      }
    } catch (err) {
      setData(null);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (farmerCode) {
      fetchSummary(farmerCode, '');
    }
  }, []);

  const handleConfirmPayment = async () => {
    setSaving(true);
    setError('');
    setSuccessMsg('');
    try {
      const res = await apiRequest('/payments', {
        method: 'POST',
        body: {
          farmerCode: data.farmer.farmerCode,
          date: payDate,
          amount: Number(amount),
          paymentMode,
          remarks,
          idempotencyKey,
        },
      });
      setConfirmOpen(false);
      setSuccessMsg(res.message);
      setAmount('');
      setRemarks('');
      setIdempotencyKey(makeKey());
      fetchSummary(data.farmer.farmerCode, cycleKey);
    } catch (err) {
      setConfirmOpen(false);
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const s = data?.summary;
  const overallBadge = getBalanceBadge(s?.currentOverallBalance || 0);
  const numericAmount = Number(amount || 0);
  const projectedBalance = s ? Math.round((s.currentOverallBalance - numericAmount) * 100) / 100 : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Farmer Payment & 10-Day Settlement</h1>
        <p className="text-sm text-slate-500">
          Farmer Code search karein, 10-day hisaab dekhein aur partial ya advance payment record karein
        </p>
      </div>

      {/* Search Bar + Cycle Picker */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setSuccessMsg('');
          fetchSummary(farmerCode, cycleKey);
        }}
        className="flex flex-col gap-3 rounded-2xl bg-white p-4 border border-slate-200 shadow-xs sm:flex-row sm:items-center"
      >
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-3 h-5 w-5 text-slate-400" />
          <input
            type="text"
            list="pay-farmers-list"
            value={farmerCode}
            onChange={(e) => setFarmerCode(e.target.value.toUpperCase())}
            placeholder="Enter Farmer Code (e.g. F012)"
            className="w-full rounded-xl border border-slate-300 py-2.5 pl-11 pr-4 text-sm font-bold uppercase"
          />
          <datalist id="pay-farmers-list">
            {farmersList.map((f) => (
              <option key={f._id} value={f.farmerCode}>
                {f.farmerCode} — {f.name} ({f.village})
              </option>
            ))}
          </datalist>
        </div>

        {data?.recentCycles && (
          <select
            value={cycleKey}
            onChange={(e) => {
              setCycleKey(e.target.value);
              fetchSummary(farmerCode, e.target.value);
            }}
            className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-bold text-blue-700"
          >
            {data.recentCycles.map((c) => (
              <option key={c.cycleKey} value={c.cycleKey}>
                Cycle: {c.label}
              </option>
            ))}
          </select>
        )}

        <button
          type="submit"
          className="rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-blue-700"
        >
          Search
        </button>
      </form>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm font-semibold text-red-700">
          <AlertCircle className="h-5 w-5" />
          {error}
        </div>
      )}

      {successMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm font-semibold text-emerald-800">
          <CheckCircle2 className="h-5 w-5" />
          {successMsg}
        </div>
      )}

      {loading && <div className="py-8 text-center text-sm text-slate-500">Loading farmer settlement...</div>}

      {data && s && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left: Summary & Make Payment Form */}
          <div className="space-y-5 lg:col-span-6">
            {/* Farmer Header Card */}
            <div className="rounded-2xl bg-white p-5 border border-slate-200 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-lg font-extrabold text-slate-900">
                    {data.farmer.name} ({data.farmer.farmerCode})
                  </div>
                  <div className="text-xs font-medium text-slate-500">
                    Village: {data.farmer.village} • Mobile: {data.farmer.mobile}
                  </div>
                </div>
                <span className={`rounded-full border px-3 py-1 text-xs font-extrabold ${overallBadge.className}`}>
                  {overallBadge.text}
                </span>
              </div>

              {/* 10-Day Cycle Breakdown */}
              <div className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
                <div className="rounded-xl bg-slate-50 p-3">
                  <div className="text-xs text-slate-500">Cycle Milk ({s.totalEntries} entries)</div>
                  <div className="mt-0.5 font-extrabold text-slate-900">{s.totalLitres} Ltr</div>
                  <div className="text-[11px] text-slate-500">
                    Avg Fat {s.weightedAvgFat}% • SNF {s.weightedAvgSnf}%
                  </div>
                </div>
                <div className="rounded-xl bg-blue-50 p-3">
                  <div className="text-xs text-blue-700">Cycle Payable</div>
                  <div className="mt-0.5 font-extrabold text-blue-900">{formatINR(s.grossPayable)}</div>
                  <div className="text-[11px] text-blue-700">
                    Prev Bal: {s.previousBalance < 0 ? `-${formatINR(Math.abs(s.previousBalance))} Adv` : formatINR(s.previousBalance)}
                  </div>
                </div>
                <div className="rounded-xl bg-emerald-50 p-3 col-span-2 sm:col-span-1">
                  <div className="text-xs text-emerald-700">Already Paid (Cycle)</div>
                  <div className="mt-0.5 font-extrabold text-emerald-800">{formatINR(s.cyclePaid)}</div>
                  <div className="text-[11px] text-slate-600">
                    Cycle Net: {formatINR(s.netCycleBalance)}
                  </div>
                </div>
              </div>
            </div>

            {/* Make Payment Card matching Mockup */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setConfirmOpen(true);
              }}
              className="rounded-2xl bg-white p-5 sm:p-6 border border-slate-200 shadow-xs space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-extrabold text-slate-900">Make Payment</h2>
                {s.currentOverallBalance > 0 && (
                  <button
                    type="button"
                    onClick={() => setAmount(String(s.currentOverallBalance))}
                    className="rounded-lg bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700 hover:bg-blue-100"
                  >
                    Fill Full Due ({formatINR(s.currentOverallBalance)})
                  </button>
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600">
                    Payment Amount (₹) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="0.01"
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="e.g. 5000"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base font-extrabold"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600">Payment Date</label>
                  <input
                    type="date"
                    required
                    value={payDate}
                    onChange={(e) => setPayDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-semibold"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-600">Payment Mode</label>
                <div className="grid grid-cols-3 gap-2">
                  {['Cash', 'UPI', 'Bank'].map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setPaymentMode(mode)}
                      className={`rounded-xl border py-2.5 text-sm font-bold transition ${
                        paymentMode === mode
                          ? 'border-blue-600 bg-blue-600 text-white shadow-xs'
                          : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-600">Remarks (Optional)</label>
                <input
                  type="text"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="e.g. Partial Payment / Advance for cattle feed"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>

              {numericAmount > 0 && (
                <div className="rounded-xl bg-slate-50 p-3 text-xs font-semibold text-slate-700 border border-slate-200">
                  Payment ke baad balance:{' '}
                  <span
                    className={
                      projectedBalance > 0
                        ? 'text-red-600 font-extrabold'
                        : projectedBalance < 0
                        ? 'text-blue-700 font-extrabold'
                        : 'text-emerald-700 font-extrabold'
                    }
                  >
                    {projectedBalance > 0
                      ? `${formatINR(projectedBalance)} Baaki Due rahega`
                      : projectedBalance < 0
                      ? `${formatINR(Math.abs(projectedBalance))} Advance mein record hoga`
                      : '₹0 (Account Clear)'}
                  </span>
                </div>
              )}

              <button
                type="submit"
                disabled={!numericAmount || numericAmount <= 0}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3.5 text-base font-bold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50"
              >
                <IndianRupee className="h-5 w-5" /> Record Payment
              </button>
            </form>
          </div>

          {/* Right: Cycle Milk Entries & Payment History */}
          <div className="space-y-5 lg:col-span-6">
            <div className="rounded-2xl bg-white border border-slate-200 shadow-xs overflow-hidden">
              <div className="border-b border-slate-100 px-5 py-3.5 font-bold text-slate-900">
                Payments in {s.cycle.label} ({s.cyclePayments.length})
              </div>
              {s.cyclePayments.length === 0 ? (
                <div className="p-6 text-center text-sm text-slate-500">
                  Is cycle mein koi payment record nahi hai.
                </div>
              ) : (
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-bold uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-2.5">Date</th>
                      <th className="px-4 py-2.5">Mode & Remarks</th>
                      <th className="px-4 py-2.5 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {s.cyclePayments.map((p) => (
                      <tr key={p._id}>
                        <td className="px-4 py-2.5 font-medium">{formatDateIN(p.date)}</td>
                        <td className="px-4 py-2.5">
                          <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-700">
                            {p.paymentMode}
                          </span>
                          <div className="text-xs text-slate-500 mt-0.5">{p.remarks}</div>
                        </td>
                        <td className="px-4 py-2.5 text-right font-extrabold text-emerald-700">
                          {formatINR(Math.abs(p.amount))}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            <div className="rounded-2xl bg-white border border-slate-200 shadow-xs overflow-hidden">
              <div className="border-b border-slate-100 px-5 py-3.5 font-bold text-slate-900">
                Cycle Milk Entries ({s.collections.length})
              </div>
              {s.collections.length === 0 ? (
                <div className="p-6 text-center text-sm text-slate-500">
                  Is cycle mein koi milk entry nahi hai.
                </div>
              ) : (
                <div className="max-h-72 overflow-y-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 font-bold uppercase text-slate-500 sticky top-0">
                      <tr>
                        <th className="px-3.5 py-2.5">Date</th>
                        <th className="px-3.5 py-2.5">Session</th>
                        <th className="px-3.5 py-2.5">Qty</th>
                        <th className="px-3.5 py-2.5">Fat/SNF</th>
                        <th className="px-3.5 py-2.5 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {s.collections.map((c) => (
                        <tr key={c._id}>
                          <td className="px-3.5 py-2">{formatDateIN(c.date)}</td>
                          <td className="px-3.5 py-2">{c.session}</td>
                          <td className="px-3.5 py-2 font-bold">{c.litres} L</td>
                          <td className="px-3.5 py-2">
                            {c.fat}% / {c.snf}%
                          </td>
                          <td className="px-3.5 py-2 text-right font-bold text-slate-900">
                            {formatINR(c.amount)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={confirmOpen}
        variant="primary"
        title="Confirm Farmer Payment"
        message="Kripya payment details verify karein. Save karne ke baad yeh ledger mein permanent transaction ban jayega."
        details={
          data && s
            ? [
                { label: 'Farmer', value: `${data.farmer.name} (${data.farmer.farmerCode})` },
                { label: 'Current Balance', value: formatINR(s.currentOverallBalance) },
                { label: 'Payment Amount', value: `${formatINR(numericAmount)} (${paymentMode})` },
                { label: 'New Balance After Pay', value: formatINR(projectedBalance) },
              ]
            : []
        }
        confirmLabel="Confirm & Save Payment"
        loading={saving}
        onConfirm={handleConfirmPayment}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
