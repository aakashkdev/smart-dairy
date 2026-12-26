import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, PlusCircle, AlertCircle, CheckCircle2, X } from 'lucide-react';
import { apiRequest } from '../../api/client';
import { formatDateIN, formatINR, getBalanceBadge, todayStr } from '../../utils/format';
import AnimatedNumber from '../../components/AnimatedNumber';
import { TableSkeleton } from '../../components/Skeleton';

export default function FarmerLedgerPage() {
  const [searchParams] = useSearchParams();
  const [farmerCode, setFarmerCode] = useState(searchParams.get('code') || 'F012');
  const [farmersList, setFarmersList] = useState([]);
  const [tab, setTab] = useState('all');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Adjustment modal
  const [adjOpen, setAdjOpen] = useState(false);
  const [adjForm, setAdjForm] = useState({
    date: todayStr(),
    direction: 'credit',
    amount: '',
    remarks: '',
  });

  useEffect(() => {
    apiRequest('/farmers').then((r) => setFarmersList(r.farmers));
  }, []);

  const loadLedger = async (code = farmerCode, typeFilter = tab) => {
    const clean = code.trim().toUpperCase();
    if (!clean) return;
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest(
        `/payments/ledger/${encodeURIComponent(clean)}?type=${encodeURIComponent(typeFilter)}`
      );
      setData(res);
    } catch (err) {
      setData(null);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (farmerCode) loadLedger(farmerCode, 'all');
  }, []);

  const handleSaveAdjustment = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      const res = await apiRequest('/payments/adjustment', {
        method: 'POST',
        body: {
          farmerCode: data.farmer.farmerCode,
          date: adjForm.date,
          direction: adjForm.direction,
          amount: Number(adjForm.amount),
          remarks: adjForm.remarks,
        },
      });
      setSuccess(res.message);
      setAdjOpen(false);
      setAdjForm({ date: todayStr(), direction: 'credit', amount: '', remarks: '' });
      loadLedger(data.farmer.farmerCode, tab);
    } catch (err) {
      setError(err.message);
    }
  };

  const badge = getBalanceBadge(data?.currentBalance || 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Farmer Ledger (Khata)</h1>
          <p className="text-sm text-slate-500">
            Date-wise credit/debit history aur running balance (Positive = Due, Negative = Advance)
          </p>
        </div>

        {data && (
          <button
            type="button"
            onClick={() => setAdjOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
          >
            <PlusCircle className="h-4 w-4 text-blue-600" /> Adjustment Entry
          </button>
        )}
      </div>

      {/* Search */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          loadLedger(farmerCode, tab);
        }}
        className="flex gap-2 rounded-2xl bg-white p-4 border border-slate-200 shadow-xs"
      >
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-3 h-5 w-5 text-slate-400" />
          <input
            type="text"
            list="ledger-farmers-list"
            value={farmerCode}
            onChange={(e) => setFarmerCode(e.target.value.toUpperCase())}
            placeholder="Enter Farmer Code (e.g. F012)"
            className="w-full rounded-xl border border-slate-300 py-2.5 pl-11 pr-4 text-sm font-bold uppercase"
          />
          <datalist id="ledger-farmers-list">
            {farmersList.map((f) => (
              <option key={f._id} value={f.farmerCode}>
                {f.farmerCode} — {f.name} ({f.village})
              </option>
            ))}
          </datalist>
        </div>
        <button
          type="submit"
          className="rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-blue-700"
        >
          Search
        </button>
      </form>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-700">
          <AlertCircle className="h-4 w-4" /> {error}
        </div>
      )}
      {success && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-semibold text-emerald-800">
          <CheckCircle2 className="h-4 w-4" /> {success}
        </div>
      )}

      {loading && <TableSkeleton rows={5} />}

      {data && (
        <>
          {/* Farmer + Balance Summary Card */}
          <div className="flex flex-col gap-3 rounded-2xl bg-white p-5 border border-slate-200 shadow-xs sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-xl font-extrabold text-slate-900">
                {data.farmer.name} ({data.farmer.farmerCode})
              </h2>
              <p className="text-xs text-slate-500">
                Village: {data.farmer.village} • Mobile: {data.farmer.mobile}
              </p>
            </div>
            <div className={`rounded-2xl border px-5 py-3 text-center sm:text-right shadow-card ${badge.className}`}>
              <div className="text-[11px] font-bold uppercase opacity-80">Current Balance</div>
              <div className="text-xl font-extrabold num-tabular">
                {data.currentBalance > 0 ? (
                  <>Baaki Due: <AnimatedNumber value={data.currentBalance} formatter={formatINR} /></>
                ) : data.currentBalance < 0 ? (
                  <>Advance: <AnimatedNumber value={Math.abs(data.currentBalance)} formatter={formatINR} /></>
                ) : (
                  badge.text
                )}
              </div>
            </div>
          </div>

          {/* Filter Tabs + Ledger Table */}
          <div className="rounded-2xl bg-white border border-slate-200 shadow-xs overflow-hidden">
            <div className="flex gap-5 border-b border-slate-200 px-5 pt-3 overflow-x-auto">
              {[
                { id: 'all', label: 'All Transactions' },
                { id: 'milk_credit', label: 'Milk Details' },
                { id: 'payment', label: 'Payments' },
                { id: 'adjustment', label: 'Adjustments' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setTab(t.id);
                    loadLedger(data.farmer.farmerCode, t.id);
                  }}
                  className={`border-b-2 pb-3 text-sm font-bold whitespace-nowrap ${
                    tab === t.id
                      ? 'border-blue-600 text-blue-600'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {data.entries.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">Koi entry nahi mili.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-bold uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3">Description</th>
                      <th className="px-4 py-3">Amount</th>
                      <th className="px-4 py-3 text-right">Balance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.entries.map((e) => {
                      const pos = e.amount >= 0;
                      return (
                        <tr key={e._id} className="hover:bg-slate-50">
                          <td className="px-4 py-3 font-medium whitespace-nowrap">{formatDateIN(e.date)}</td>
                          <td className="px-4 py-3">
                            <div className="font-semibold text-slate-800">{e.remarks}</div>
                            <div className="text-[11px] uppercase font-bold text-slate-400">
                              {e.type.replace('_', ' ')}
                              {e.paymentMode ? ` • ${e.paymentMode}` : ''}
                            </div>
                          </td>
                          <td className={`px-4 py-3 font-extrabold whitespace-nowrap ${pos ? 'text-emerald-600' : 'text-red-600'}`}>
                            {pos ? `+${formatINR(e.amount)}` : formatINR(e.amount)}
                          </td>
                          <td className="px-4 py-3 text-right font-extrabold text-slate-900 whitespace-nowrap">
                            {formatINR(e.balanceAfter)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {/* Adjustment Modal */}
      {adjOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-lg font-extrabold text-slate-900">
                Ledger Adjustment ({data?.farmer?.farmerCode})
              </h3>
              <button type="button" onClick={() => setAdjOpen(false)} className="text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-xs text-slate-500 mb-4">
              Purana record delete kiye bina reason ke saath correction adjustment entry jodein.
            </p>
            <form onSubmit={handleSaveAdjustment} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="date"
                  required
                  value={adjForm.date}
                  onChange={(e) => setAdjForm({ ...adjForm, date: e.target.value })}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                <select
                  value={adjForm.direction}
                  onChange={(e) => setAdjForm({ ...adjForm, direction: e.target.value })}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold"
                >
                  <option value="credit">+ Credit (Balance Badhega)</option>
                  <option value="debit">- Debit (Balance Ghatega)</option>
                </select>
              </div>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={adjForm.amount}
                onChange={(e) => setAdjForm({ ...adjForm, amount: e.target.value })}
                placeholder="Amount ₹"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-bold"
              />
              <textarea
                required
                rows={3}
                value={adjForm.remarks}
                onChange={(e) => setAdjForm({ ...adjForm, remarks: e.target.value })}
                placeholder="Adjustment ka reason likhna zaroori hai..."
                className="w-full rounded-xl border border-slate-300 p-3 text-sm"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAdjOpen(false)}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-blue-600 px-5 py-2 text-sm font-bold text-white hover:bg-blue-700"
                >
                  Save Adjustment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
