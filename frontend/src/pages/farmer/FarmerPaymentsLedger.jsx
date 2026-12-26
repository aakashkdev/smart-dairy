import React, { useEffect, useState } from 'react';
import { apiRequest } from '../../api/client';
import { formatDateIN, formatINR, getBalanceBadge } from '../../utils/format';
import AnimatedNumber from '../../components/AnimatedNumber';
import { DashboardSkeleton } from '../../components/Skeleton';

export default function FarmerPaymentsLedger() {
  const [data, setData] = useState(null);
  const [tab, setTab] = useState('all'); // 'all' | 'milk_credit' | 'payment'
  const [cycleKey, setCycleKey] = useState('');
  const [loading, setLoading] = useState(true);

  const loadLedger = async (ck = cycleKey, t = tab) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (ck) params.set('cycleKey', ck);
      if (t !== 'all') params.set('type', t);
      const res = await apiRequest(`/portal/ledger?${params.toString()}`);
      setData(res);
      if (!ck && res.cycleSummary?.cycle?.cycleKey) {
        setCycleKey(res.cycleSummary.cycle.cycleKey);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLedger('', 'all');
  }, []);

  if (loading && !data) {
    return <DashboardSkeleton />;
  }

  const badge = getBalanceBadge(data?.currentBalance || 0);
  const cs = data?.cycleSummary;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Payments & Ledger</h1>
          <p className="text-sm text-slate-500">Aapka running hisaab, payments aur advance balance</p>
        </div>

        <div className={`rounded-2xl border px-5 py-3 text-center sm:text-right shadow-card ${badge.className}`}>
          <div className="text-xs font-bold uppercase opacity-80">Current Balance</div>
          <div className="text-xl font-extrabold num-tabular">
            {data?.currentBalance > 0 ? (
              <>Baaki Due: <AnimatedNumber value={data.currentBalance} formatter={formatINR} /></>
            ) : data?.currentBalance < 0 ? (
              <>Advance: <AnimatedNumber value={Math.abs(data.currentBalance)} formatter={formatINR} /></>
            ) : (
              badge.text
            )}
          </div>
        </div>
      </div>

      {/* Selected 10-day cycle summary */}
      {cs && (
        <div className="rounded-2xl bg-white p-5 border border-slate-200 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-slate-900">10-Day Cycle Hisaab</h2>
            <select
              value={cycleKey}
              onChange={(e) => {
                setCycleKey(e.target.value);
                loadLedger(e.target.value, tab);
              }}
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold text-blue-700"
            >
              {(data?.recentCycles || []).map((c) => (
                <option key={c.cycleKey} value={c.cycleKey}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 text-sm">
            <div className="rounded-xl bg-slate-50 p-3">
              <div className="text-xs text-slate-500">Previous Due / Advance</div>
              <div className="mt-1 font-extrabold text-slate-900">
                {cs.previousBalance < 0
                  ? `-${formatINR(Math.abs(cs.previousBalance))} (Adv)`
                  : formatINR(cs.previousBalance)}
              </div>
            </div>
            <div className="rounded-xl bg-blue-50 p-3">
              <div className="text-xs text-blue-700">Cycle Milk Payable</div>
              <div className="mt-1 font-extrabold text-blue-900">+{formatINR(cs.grossPayable)}</div>
            </div>
            <div className="rounded-xl bg-emerald-50 p-3">
              <div className="text-xs text-emerald-700">Cycle Paid</div>
              <div className="mt-1 font-extrabold text-emerald-800">-{formatINR(cs.cyclePaid)}</div>
            </div>
            <div className="rounded-xl bg-amber-50 p-3">
              <div className="text-xs text-amber-800">Cycle Net Balance</div>
              <div className="mt-1 font-extrabold text-slate-900">{formatINR(cs.netCycleBalance)}</div>
            </div>
          </div>
        </div>
      )}

      {/* Filter Tabs matching Mockup */}
      <div className="rounded-2xl bg-white border border-slate-200 shadow-xs overflow-hidden">
        <div className="flex border-b border-slate-200 px-4 pt-3 gap-4 overflow-x-auto">
          {[
            { id: 'all', label: 'All Transactions' },
            { id: 'milk_credit', label: 'Milk Details' },
            { id: 'payment', label: 'Payments' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setTab(t.id);
                loadLedger(cycleKey, t.id);
              }}
              className={`border-b-2 pb-3 text-sm font-bold whitespace-nowrap transition ${
                tab === t.id
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {(data?.entries || []).length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">Koi transaction nahi mila.</div>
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
                {data.entries.map((item) => {
                  const isPositive = item.amount >= 0;
                  return (
                    <tr key={item._id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-medium text-slate-900 whitespace-nowrap">
                        {formatDateIN(item.date)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-800">{item.remarks}</div>
                        {item.paymentMode && (
                          <span className="inline-block mt-0.5 rounded bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600">
                            Mode: {item.paymentMode}
                          </span>
                        )}
                      </td>
                      <td
                        className={`px-4 py-3 font-extrabold whitespace-nowrap ${
                          isPositive ? 'text-emerald-600' : 'text-red-600'
                        }`}
                      >
                        {isPositive ? `+${formatINR(item.amount)}` : formatINR(item.amount)}
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-slate-900 whitespace-nowrap">
                        {formatINR(item.balanceAfter)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
