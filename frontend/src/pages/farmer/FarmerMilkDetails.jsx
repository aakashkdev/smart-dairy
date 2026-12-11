import React, { useEffect, useState } from 'react';
import { Milk, IndianRupee, Filter } from 'lucide-react';
import { apiRequest } from '../../api/client';
import { formatDateIN, formatINR } from '../../utils/format';

export default function FarmerMilkDetails() {
  const [collections, setCollections] = useState([]);
  const [summary, setSummary] = useState({ totalLitres: 0, totalAmount: 0, weightedAvgFat: 0, weightedAvgSnf: 0 });
  const [recentCycles, setRecentCycles] = useState([]);
  const [cycleKey, setCycleKey] = useState('');
  const [session, setSession] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [loading, setLoading] = useState(true);

  const loadData = async (opts = {}) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      const c = opts.cycleKey !== undefined ? opts.cycleKey : cycleKey;
      const s = opts.session !== undefined ? opts.session : session;
      const sd = opts.startDate !== undefined ? opts.startDate : startDate;
      const ed = opts.endDate !== undefined ? opts.endDate : endDate;

      if (c) params.set('cycleKey', c);
      else {
        if (sd) params.set('startDate', sd);
        if (ed) params.set('endDate', ed);
      }
      if (s && s !== 'all') params.set('session', s);

      const res = await apiRequest(`/portal/collections?${params.toString()}`);
      setCollections(res.collections);
      setSummary(res.summary);
      if (res.recentCycles?.length) {
        setRecentCycles(res.recentCycles);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    apiRequest('/portal/collections').then((res) => {
      setCollections(res.collections);
      setSummary(res.summary);
      setRecentCycles(res.recentCycles || []);
      if (res.recentCycles?.[0]) {
        setCycleKey(res.recentCycles[0].cycleKey);
      }
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    if (cycleKey !== '') {
      loadData({ cycleKey, session });
    }
  }, [cycleKey, session]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Daily Milk Details</h1>
          <p className="text-sm text-slate-500">Apni subah aur shaam ki sabhi milk entries dekhein (Read-only)</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={cycleKey}
            onChange={(e) => {
              setStartDate('');
              setEndDate('');
              setCycleKey(e.target.value);
            }}
            className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-bold text-blue-700 focus:border-blue-500 focus:outline-hidden"
          >
            <option value="">Custom / All Dates</option>
            {recentCycles.map((c) => (
              <option key={c.cycleKey} value={c.cycleKey}>
                Cycle: {c.label}
              </option>
            ))}
          </select>

          <select
            value={session}
            onChange={(e) => setSession(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700"
          >
            <option value="all">All Sessions</option>
            <option value="Morning">Morning</option>
            <option value="Evening">Evening</option>
          </select>
        </div>
      </div>

      {/* Optional custom date filter when cycleKey is cleared */}
      {cycleKey === '' && (
        <div className="flex flex-wrap items-end gap-3 rounded-2xl bg-white p-4 border border-slate-200">
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">From Date</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">To Date</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <button
            type="button"
            onClick={() => loadData({ cycleKey: '', startDate, endDate, session })}
            className="flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-sm font-bold text-white"
          >
            <Filter className="h-4 w-4" /> Filter
          </button>
        </div>
      )}

      {/* Totals Banner matching Mockup */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl bg-white p-4 border border-slate-200 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <Milk className="h-4 w-4 text-blue-600" /> Total Milk
          </div>
          <div className="mt-1 text-xl sm:text-2xl font-extrabold text-slate-900">
            {summary.totalLitres} Ltr
          </div>
        </div>
        <div className="rounded-2xl bg-white p-4 border border-slate-200 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <IndianRupee className="h-4 w-4 text-amber-600" /> Total Amount
          </div>
          <div className="mt-1 text-xl sm:text-2xl font-extrabold text-emerald-700">
            {formatINR(summary.totalAmount)}
          </div>
        </div>
        <div className="rounded-2xl bg-white p-4 border border-slate-200 shadow-xs">
          <div className="text-xs font-semibold text-slate-500">Avg Fat %</div>
          <div className="mt-1 text-xl font-extrabold text-slate-900">{summary.weightedAvgFat}%</div>
        </div>
        <div className="rounded-2xl bg-white p-4 border border-slate-200 shadow-xs">
          <div className="text-xs font-semibold text-slate-500">Avg SNF %</div>
          <div className="mt-1 text-xl font-extrabold text-slate-900">{summary.weightedAvgSnf}%</div>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-2xl bg-white border border-slate-200 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading milk entries...</div>
        ) : collections.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">Is filter mein koi entry nahi mili.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Session</th>
                  <th className="px-4 py-3">Qty (Ltr)</th>
                  <th className="px-4 py-3">Fat %</th>
                  <th className="px-4 py-3">SNF %</th>
                  <th className="px-4 py-3">Rate</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {collections.map((c) => (
                  <tr key={c._id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-900">{formatDateIN(c.date)}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          c.session === 'Morning'
                            ? 'bg-amber-50 text-amber-700'
                            : 'bg-indigo-50 text-indigo-700'
                        }`}
                      >
                        {c.session}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-bold text-slate-900">{c.litres} L</td>
                    <td className="px-4 py-3">{c.fat}%</td>
                    <td className="px-4 py-3">{c.snf}%</td>
                    <td className="px-4 py-3 text-slate-600">{formatINR(c.rate)}</td>
                    <td className="px-4 py-3 text-right font-extrabold text-emerald-700">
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
  );
}
