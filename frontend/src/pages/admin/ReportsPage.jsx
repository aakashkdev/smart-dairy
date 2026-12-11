import React, { useEffect, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { apiRequest } from '../../api/client';
import { downloadCSV, formatDateIN, formatINR, todayStr } from '../../utils/format';

export default function ReportsPage() {
  const [tab, setTab] = useState('daily'); // 'daily' | 'cycle' | 'balances' | 'dispatch'

  // Daily
  const [dailyDate, setDailyDate] = useState(todayStr());
  const [dailySession, setDailySession] = useState('all');
  const [dailyData, setDailyData] = useState(null);

  // Cycle
  const [cycleKey, setCycleKey] = useState('');
  const [cycleData, setCycleData] = useState(null);

  // Balances
  const [balancesData, setBalancesData] = useState(null);

  // Dispatch
  const [dispStart, setDispStart] = useState('');
  const [dispEnd, setDispEnd] = useState(todayStr());
  const [dispData, setDispData] = useState(null);

  useEffect(() => {
    if (tab === 'daily') {
      apiRequest(`/reports/daily-collection?date=${dailyDate}&session=${dailySession}`).then(setDailyData);
    } else if (tab === 'cycle') {
      const q = cycleKey ? `?cycleKey=${cycleKey}` : '';
      apiRequest(`/reports/cycle-settlement${q}`).then((res) => {
        setCycleData(res);
        if (!cycleKey && res.cycle?.cycleKey) setCycleKey(res.cycle.cycleKey);
      });
    } else if (tab === 'balances') {
      apiRequest('/reports/farmer-balances').then(setBalancesData);
    } else if (tab === 'dispatch') {
      const p = new URLSearchParams();
      if (dispStart) p.set('startDate', dispStart);
      if (dispEnd) p.set('endDate', dispEnd);
      apiRequest(`/reports/dispatch?${p.toString()}`).then(setDispData);
    }
  }, [tab, dailyDate, dailySession, cycleKey, dispStart, dispEnd]);

  const exportCurrentCSV = () => {
    if (tab === 'daily' && dailyData) {
      downloadCSV(
        `daily-collection-${dailyDate}.csv`,
        ['Date', 'Session', 'Farmer Code', 'Farmer Name', 'Litres', 'Fat %', 'SNF %', 'Rate', 'Amount'],
        dailyData.entries.map((e) => [
          e.date,
          e.session,
          e.farmerCode,
          e.farmer?.name || '',
          e.litres,
          e.fat,
          e.snf,
          e.rate,
          e.amount,
        ])
      );
    } else if (tab === 'cycle' && cycleData) {
      downloadCSV(
        `settlement-${cycleData.cycle.cycleKey}.csv`,
        ['Code', 'Name', 'Village', 'Entries', 'Litres', 'Avg Fat', 'Avg SNF', 'Gross Payable', 'Prev Balance', 'Paid', 'Net Balance'],
        cycleData.rows.map((r) => [
          r.farmerCode,
          r.name,
          r.village,
          r.entries,
          r.totalLitres,
          r.weightedAvgFat,
          r.weightedAvgSnf,
          r.grossPayable,
          r.previousBalance,
          r.cyclePaid,
          r.netBalance,
        ])
      );
    } else if (tab === 'balances' && balancesData) {
      downloadCSV(
        `farmer-balances-${todayStr()}.csv`,
        ['Code', 'Name', 'Village', 'Mobile', 'Total Paid All Time', 'Balance', 'Status'],
        balancesData.rows.map((r) => [
          r.farmerCode,
          r.name,
          r.village,
          r.mobile,
          r.totalPaidAllTime,
          r.balance,
          r.status,
        ])
      );
    } else if (tab === 'dispatch' && dispData) {
      downloadCSV(
        `sudha-dispatch-report.csv`,
        ['Date', 'Session', 'Collected Ltr', 'Dispatched Ltr', 'Received Ltr', 'Difference', 'Status', 'Vehicle', 'Receipt'],
        dispData.dispatches.map((d) => [
          d.date,
          d.session,
          d.collectedLitresSnapshot,
          d.dispatchedLitres,
          d.receivedLitres ?? '',
          d.differenceLitres,
          d.status,
          d.vehicleNumber,
          d.receiptNumber,
        ])
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between no-print">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Reports & Export</h1>
          <p className="text-sm text-slate-500">
            Daily, 10-Day Settlement, Farmer Due/Advance aur Sudha Dispatch Reports
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={exportCurrentCSV}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-700"
          >
            <Download className="h-4 w-4" /> Export Excel (CSV)
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
          >
            <Printer className="h-4 w-4" /> Print / PDF
          </button>
        </div>
      </div>

      {/* Report Tabs */}
      <div className="flex flex-wrap gap-2 no-print">
        {[
          { id: 'daily', label: 'Daily Collection' },
          { id: 'cycle', label: '10-Day Settlement' },
          { id: 'balances', label: 'Farmer Due / Advance' },
          { id: 'dispatch', label: 'Sudha Dispatch Report' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-xl px-4 py-2.5 text-sm font-bold transition ${
              tab === t.id
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* 1. DAILY COLLECTION REPORT */}
      {tab === 'daily' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-3 rounded-2xl bg-white p-4 border border-slate-200 no-print">
            <input
              type="date"
              value={dailyDate}
              onChange={(e) => setDailyDate(e.target.value)}
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold"
            />
            <select
              value={dailySession}
              onChange={(e) => setDailySession(e.target.value)}
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold"
            >
              <option value="all">Morning + Evening</option>
              <option value="Morning">Morning Only</option>
              <option value="Evening">Evening Only</option>
            </select>
          </div>

          {dailyData && (
            <div className="rounded-2xl bg-white border border-slate-200 shadow-xs overflow-hidden">
              <div className="grid grid-cols-2 gap-3 p-4 bg-slate-50 border-b border-slate-200 sm:grid-cols-4 text-sm">
                <div>
                  <span className="text-xs text-slate-500">Total Milk</span>
                  <div className="font-extrabold">{dailyData.totals.totalLitres} Ltr</div>
                </div>
                <div>
                  <span className="text-xs text-slate-500">Total Payable</span>
                  <div className="font-extrabold text-emerald-700">{formatINR(dailyData.totals.totalAmount)}</div>
                </div>
                <div>
                  <span className="text-xs text-slate-500">Weighted Avg Fat</span>
                  <div className="font-extrabold">{dailyData.totals.weightedAvgFat}%</div>
                </div>
                <div>
                  <span className="text-xs text-slate-500">Weighted Avg SNF</span>
                  <div className="font-extrabold">{dailyData.totals.weightedAvgSnf}%</div>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-bold uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Farmer</th>
                      <th className="px-4 py-3">Session</th>
                      <th className="px-4 py-3">Litres</th>
                      <th className="px-4 py-3">Fat / SNF</th>
                      <th className="px-4 py-3">Rate</th>
                      <th className="px-4 py-3 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {dailyData.entries.map((e) => (
                      <tr key={e._id}>
                        <td className="px-4 py-2.5 font-bold">
                          {e.farmerCode} — {e.farmer?.name}
                        </td>
                        <td className="px-4 py-2.5">{e.session}</td>
                        <td className="px-4 py-2.5 font-bold">{e.litres} L</td>
                        <td className="px-4 py-2.5">
                          {e.fat}% / {e.snf}%
                        </td>
                        <td className="px-4 py-2.5">{formatINR(e.rate)}</td>
                        <td className="px-4 py-2.5 text-right font-extrabold text-emerald-700">
                          {formatINR(e.amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 2. 10-DAY SETTLEMENT REPORT */}
      {tab === 'cycle' && cycleData && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-4 border border-slate-200 no-print">
            <select
              value={cycleKey}
              onChange={(e) => setCycleKey(e.target.value)}
              className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-bold text-blue-700"
            >
              {cycleData.recentCycles.map((c) => (
                <option key={c.cycleKey} value={c.cycleKey}>
                  {c.label}
                </option>
              ))}
            </select>
            <div className="flex gap-4 text-sm font-bold">
              <span>Milk: {cycleData.grandTotals.totalLitres} L</span>
              <span className="text-blue-700">Gross: {formatINR(cycleData.grandTotals.grossPayable)}</span>
              <span className="text-emerald-700">Paid: {formatINR(cycleData.grandTotals.cyclePaid)}</span>
              <span className="text-red-600">Due: {formatINR(cycleData.grandTotals.totalDue)}</span>
            </div>
          </div>

          <div className="rounded-2xl bg-white border border-slate-200 shadow-xs overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Farmer</th>
                  <th className="px-4 py-3">Litres</th>
                  <th className="px-4 py-3">W.Avg Fat/SNF</th>
                  <th className="px-4 py-3">Prev Bal</th>
                  <th className="px-4 py-3">Cycle Gross</th>
                  <th className="px-4 py-3">Paid</th>
                  <th className="px-4 py-3 text-right">Net Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {cycleData.rows.map((r) => (
                  <tr key={r.farmerCode}>
                    <td className="px-4 py-3 font-bold">
                      {r.farmerCode} — {r.name}
                    </td>
                    <td className="px-4 py-3 font-bold">{r.totalLitres} L</td>
                    <td className="px-4 py-3">
                      {r.weightedAvgFat}% / {r.weightedAvgSnf}%
                    </td>
                    <td className="px-4 py-3">{formatINR(r.previousBalance)}</td>
                    <td className="px-4 py-3 font-bold text-blue-700">{formatINR(r.grossPayable)}</td>
                    <td className="px-4 py-3 font-bold text-emerald-700">{formatINR(r.cyclePaid)}</td>
                    <td
                      className={`px-4 py-3 text-right font-extrabold ${
                        r.netBalance > 0
                          ? 'text-red-600'
                          : r.netBalance < 0
                          ? 'text-blue-700'
                          : 'text-emerald-700'
                      }`}
                    >
                      {r.netBalance < 0
                        ? `${formatINR(Math.abs(r.netBalance))} Adv`
                        : formatINR(r.netBalance)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3. FARMER BALANCES REPORT */}
      {tab === 'balances' && balancesData && (
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-4">
            <div className="rounded-2xl bg-red-50 p-4 border border-red-200">
              <div className="text-xs font-bold text-red-700">Total Pending Dues</div>
              <div className="mt-1 text-2xl font-extrabold text-red-700">
                {formatINR(balancesData.summary.totalDue)}
              </div>
            </div>
            <div className="rounded-2xl bg-blue-50 p-4 border border-blue-200">
              <div className="text-xs font-bold text-blue-700">Total Advance Given</div>
              <div className="mt-1 text-2xl font-extrabold text-blue-700">
                {formatINR(balancesData.summary.totalAdvance)}
              </div>
            </div>
            <div className="rounded-2xl bg-emerald-50 p-4 border border-emerald-200">
              <div className="text-xs font-bold text-emerald-700">Total Paid (All Time)</div>
              <div className="mt-1 text-2xl font-extrabold text-emerald-700">
                {formatINR(balancesData.summary.totalPaid)}
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-white p-4 border border-slate-200 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={balancesData.rows}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="farmerCode" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="balance" fill="#2563eb" name="Net Balance (₹)" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="rounded-2xl bg-white border border-slate-200 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Farmer</th>
                  <th className="px-4 py-3">Village & Mobile</th>
                  <th className="px-4 py-3">Total Paid</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {balancesData.rows.map((r) => (
                  <tr key={r.farmerCode}>
                    <td className="px-4 py-3 font-bold">
                      {r.farmerCode} — {r.name}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {r.village} • {r.mobile}
                    </td>
                    <td className="px-4 py-3">{formatINR(r.totalPaidAllTime)}</td>
                    <td className="px-4 py-3 uppercase text-xs font-bold">{r.status}</td>
                    <td
                      className={`px-4 py-3 text-right font-extrabold ${
                        r.balance > 0
                          ? 'text-red-600'
                          : r.balance < 0
                          ? 'text-blue-700'
                          : 'text-emerald-700'
                      }`}
                    >
                      {formatINR(r.balance)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. DISPATCH REPORT */}
      {tab === 'dispatch' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-3 rounded-2xl bg-white p-4 border border-slate-200 no-print">
            <input
              type="date"
              value={dispStart}
              onChange={(e) => setDispStart(e.target.value)}
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="date"
              value={dispEnd}
              onChange={(e) => setDispEnd(e.target.value)}
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          {dispData && (
            <div className="rounded-2xl bg-white border border-slate-200 overflow-x-auto">
              <div className="grid grid-cols-2 gap-3 p-4 bg-slate-50 border-b border-slate-200 sm:grid-cols-4 text-sm">
                <div>
                  <span className="text-xs text-slate-500">Collected</span>
                  <div className="font-extrabold">{dispData.totals.collected} L</div>
                </div>
                <div>
                  <span className="text-xs text-slate-500">Dispatched</span>
                  <div className="font-extrabold">{dispData.totals.dispatched} L</div>
                </div>
                <div>
                  <span className="text-xs text-slate-500">Received</span>
                  <div className="font-extrabold">{dispData.totals.received} L</div>
                </div>
                <div>
                  <span className="text-xs text-slate-500">Flagged Mismatches</span>
                  <div className="font-extrabold text-red-600">{dispData.totals.flaggedCount}</div>
                </div>
              </div>
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs font-bold uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Date & Session</th>
                    <th className="px-4 py-3">Collected</th>
                    <th className="px-4 py-3">Dispatched</th>
                    <th className="px-4 py-3">Difference</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {dispData.dispatches.map((d) => (
                    <tr key={d._id}>
                      <td className="px-4 py-2.5 font-semibold">
                        {formatDateIN(d.date)} ({d.session})
                      </td>
                      <td className="px-4 py-2.5">{d.collectedLitresSnapshot} L</td>
                      <td className="px-4 py-2.5 font-bold">{d.dispatchedLitres} L</td>
                      <td className="px-4 py-2.5 font-bold">{d.differenceLitres} L</td>
                      <td className="px-4 py-2.5 uppercase text-xs font-bold">{d.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
