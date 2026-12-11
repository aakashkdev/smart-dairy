import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Milk,
  IndianRupee,
  Truck,
  PlusCircle,
  AlertCircle,
  ArrowUpRight,
  Calendar,
  TrendingUp,
  TrendingDown,
  UserX,
  AlertTriangle,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { apiRequest } from '../../api/client';
import { formatDateIN, formatINR, todayStr } from '../../utils/format';

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [date, setDate] = useState(todayStr());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiRequest(`/reports/dashboard?date=${date}`)
      .then(setData)
      .finally(() => setLoading(false));
  }, [date]);

  if (loading && !data) {
    return <div className="py-12 text-center text-slate-500 font-medium">Loading Admin Dashboard...</div>;
  }

  const s = data?.stats || {};

  return (
    <div className="space-y-6">
      {/* Executive Header Banner */}
      <div className="flex flex-col gap-4 rounded-3xl bg-gradient-to-r from-[#06221A] via-[#0B3126] to-[#0F4C3A] p-6 text-white shadow-elevated sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="inline-block rounded-full bg-emerald-400/20 px-3 py-1 text-[11px] font-bold text-emerald-200 border border-emerald-300/25">
            Active Cycle: {data?.currentCycle?.label}
          </span>
          <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight">Admin Dashboard</h1>
          <p className="text-xs sm:text-sm text-emerald-100/80">
            Dairy Collection Center, Lohra, Harnaut • Owner: Aakash Kumar
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-2xl bg-white/10 p-2 backdrop-blur-sm border border-white/15">
          <Calendar className="h-4 w-4 text-emerald-200 ml-2" />
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="rounded-xl bg-white px-3 py-2 text-sm font-bold text-slate-900 focus:outline-none"
          />
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Link
          to="/admin/collections"
          className="btn-emerald flex items-center justify-center gap-2 px-4 py-3.5 text-sm"
        >
          <PlusCircle className="h-4 w-4" /> Record Milk
        </Link>
        <Link
          to="/admin/payments"
          className="flex items-center justify-center gap-2 rounded-xl bg-[#0B3126] px-4 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#0F5132]"
        >
          <IndianRupee className="h-4 w-4" /> Make Payment
        </Link>
        <Link
          to="/admin/farmers"
          className="premium-card-hover flex items-center justify-center gap-2 px-4 py-3.5 text-sm font-bold text-slate-800"
        >
          <Users className="h-4 w-4 text-emerald-700" /> Add Farmer
        </Link>
        <Link
          to="/admin/dispatch"
          className="premium-card-hover flex items-center justify-center gap-2 px-4 py-3.5 text-sm font-bold text-slate-800"
        >
          <Truck className="h-4 w-4 text-teal-700" /> Record Dispatch
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <div className="premium-card-hover p-5">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-slate-500">
            <span>Aaj ka Doodh</span>
            <div className="rounded-xl bg-emerald-50 p-2 text-emerald-700">
              <Milk className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-extrabold text-slate-900 num-tabular">{s.todayLitres} Ltr</div>
          <div className="mt-1.5 flex items-center gap-3 text-xs font-bold text-slate-500">
            <span className="text-amber-600">M: {s.morningLitres}L</span>
            <span className="text-teal-700">E: {s.eveningLitres}L</span>
          </div>
        </div>

        <div className="premium-card-hover p-5">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-slate-500">
            <span>Aaj ka Payable</span>
            <div className="rounded-xl bg-amber-50 p-2 text-amber-600">
              <IndianRupee className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-extrabold text-slate-900 num-tabular">{formatINR(s.todayAmount)}</div>
          <div className="mt-1.5 text-xs text-slate-500 num-tabular">
            M: {formatINR(s.morningAmount)} • E: {formatINR(s.eveningAmount)}
          </div>
        </div>

        <div className="premium-card-hover p-5">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-slate-500">
            <span>Active Farmers</span>
            <div className="rounded-xl bg-sky-50 p-2 text-sky-700">
              <Users className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-extrabold text-slate-900 num-tabular">{s.activeFarmersCount}</div>
          <Link to="/admin/farmers" className="mt-1.5 inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
            Manage <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="rounded-2xl bg-red-50/80 p-5 border border-red-200 shadow-card">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-red-700">
            <span>Pending Dues</span>
            <AlertCircle className="h-5 w-5 text-red-600" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-red-700 num-tabular">
            {formatINR(s.pendingDuesTotal)}
          </div>
          <div className="mt-1.5 text-xs font-bold text-sky-700 num-tabular">
            Advance Given: {formatINR(s.totalAdvanceGiven)}
          </div>
        </div>

        <div className="premium-card-hover p-5">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-slate-500">
            <span>Sudha Dispatch</span>
            <div className="rounded-xl bg-teal-50 p-2 text-teal-700">
              <Truck className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-extrabold text-slate-900 num-tabular">
            {s.todayDispatchedLitres} Ltr
          </div>
          <div className="mt-1.5 text-xs text-slate-500">
            {s.todayDispatchCount} Dispatch entries ({formatDateIN(date)})
          </div>
        </div>
      </div>

      {/* Rule-Based Admin Dashboard Insights */}
      {data?.insights && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-extrabold text-slate-900">
              Admin Insights ({formatDateIN(data.insights.date)})
            </h2>
            <span className="text-xs font-semibold text-slate-500">
              Live database calculations
            </span>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {/* 1. Today vs 7-Day Average */}
            <div className="premium-card p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-slate-500">
                  Aaj vs 7-Din Average
                </span>
                {data.insights.milkVs7DayAvg.diffPercent >= 0 ? (
                  <TrendingUp className="h-5 w-5 text-emerald-600" />
                ) : (
                  <TrendingDown className="h-5 w-5 text-amber-600" />
                )}
              </div>
              {data.insights.milkVs7DayAvg.hasEnoughData ? (
                <>
                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="text-2xl font-extrabold text-slate-900 num-tabular">
                      {data.insights.milkVs7DayAvg.diffPercent > 0 ? '+' : ''}
                      {data.insights.milkVs7DayAvg.diffPercent}%
                    </span>
                    <span className="text-xs font-semibold text-slate-500">
                      ({data.insights.milkVs7DayAvg.todayLitres} L vs {data.insights.milkVs7DayAvg.prev7AvgLitres} L/day)
                    </span>
                  </div>
                  <div className="mt-1.5 text-[11px] text-slate-500">
                    Period: {formatDateIN(data.insights.milkVs7DayAvg.periodStart)} – {formatDateIN(data.insights.milkVs7DayAvg.periodEnd)}
                  </div>
                </>
              ) : (
                <div className="mt-2 text-sm font-semibold text-slate-500">
                  Abhi data kam hai ({formatDateIN(data.insights.milkVs7DayAvg.periodStart)} – {formatDateIN(data.insights.milkVs7DayAvg.periodEnd)})
                </div>
              )}
            </div>

            {/* 2. Today's Dispatch Difference */}
            <div className="premium-card p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-slate-500">
                  Aaj ke Dispatch mein Farq
                </span>
                <Truck className="h-5 w-5 text-teal-700" />
              </div>
              {data.insights.dispatchDiff.dispatchCount > 0 ? (
                <>
                  <div
                    className={`mt-2 text-2xl font-extrabold num-tabular ${
                      Math.abs(data.insights.dispatchDiff.differenceLitres) > 0.01
                        ? 'text-red-600'
                        : 'text-emerald-700'
                    }`}
                  >
                    {data.insights.dispatchDiff.differenceLitres > 0 ? '+' : ''}
                    {data.insights.dispatchDiff.differenceLitres} Ltr
                  </div>
                  <div className="mt-1.5 text-xs text-slate-500">
                    Collected {data.insights.dispatchDiff.collectedLitres} L • Dispatched {data.insights.dispatchDiff.dispatchedLitres} L
                    {data.insights.dispatchDiff.flaggedCount > 0 && (
                      <span className="ml-1 font-bold text-red-600">
                        ({data.insights.dispatchDiff.flaggedCount} flagged)
                      </span>
                    )}
                  </div>
                  <div className="mt-1 text-[11px] text-slate-400">
                    Date: {formatDateIN(data.insights.dispatchDiff.date)}
                  </div>
                </>
              ) : (
                <div className="mt-2 text-sm font-semibold text-slate-500">
                  Abhi data kam hai (Date: {formatDateIN(data.insights.dispatchDiff.date)})
                </div>
              )}
            </div>

            {/* 3. Today's Quality Anomaly Alerts */}
            <div className="premium-card p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-slate-500">
                  Aaj ki Quality Alerts
                </span>
                <AlertTriangle className="h-5 w-5 text-amber-600" />
              </div>
              <div className="mt-2 text-2xl font-extrabold text-slate-900 num-tabular">
                {data.insights.anomalyAlerts.count} Alerts
              </div>
              {data.insights.anomalyAlerts.count > 0 ? (
                <div className="mt-2 max-h-20 overflow-y-auto space-y-1 text-xs">
                  {data.insights.anomalyAlerts.items.map((a) => (
                    <div key={a._id} className="rounded-lg bg-amber-50 px-2.5 py-1 text-amber-900">
                      <strong>{a.farmerCode}</strong> ({a.session}): Fat {a.fat}%, SNF {a.snf}%
                    </div>
                  ))}
                </div>
              ) : (
                <div className="mt-1.5 text-xs text-slate-500">
                  Date: {formatDateIN(data.insights.anomalyAlerts.date)} • Koi anomaly nahi
                </div>
              )}
            </div>
          </div>

          {/* Absent Active Farmers & Top 5 Pending Dues */}
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="premium-card p-5">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                    <UserX className="h-4 w-4 text-amber-600" />
                    Aaj Nahi Aaye Active Kisan ({data.insights.absentFarmers.count} / {data.insights.absentFarmers.totalActive})
                  </h3>
                  <p className="text-[11px] text-slate-500">Date: {formatDateIN(data.insights.absentFarmers.date)}</p>
                </div>
              </div>
              {data.insights.absentFarmers.totalActive === 0 ? (
                <p className="text-sm text-slate-500">Abhi data kam hai</p>
              ) : data.insights.absentFarmers.count === 0 ? (
                <p className="text-sm font-semibold text-emerald-700">Sabhi active kisan aaj aaye hain.</p>
              ) : (
                <div className="max-h-44 overflow-y-auto divide-y divide-slate-100 text-xs">
                  {data.insights.absentFarmers.farmers.map((f) => (
                    <div key={f._id} className="flex items-center justify-between py-2">
                      <span>
                        <strong className="text-emerald-800">{f.farmerCode}</strong> — {f.name}
                      </span>
                      <span className="text-slate-500">{f.village}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="premium-card p-5">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                    <IndianRupee className="h-4 w-4 text-red-600" />
                    Sabse Zyada Baaki Top 5 Kisan
                  </h3>
                  <p className="text-[11px] text-slate-500">As of {formatDateIN(data.insights.topDueFarmers.asOfDate)}</p>
                </div>
              </div>
              {data.insights.topDueFarmers.farmers.length === 0 ? (
                <p className="text-sm text-slate-500">Abhi data kam hai (Koi baaki nahi)</p>
              ) : (
                <div className="space-y-2 text-xs">
                  {data.insights.topDueFarmers.farmers.map((f, i) => (
                    <div key={f.farmerCode} className="flex items-center justify-between rounded-xl bg-red-50/60 px-3 py-2 border border-red-100">
                      <span>
                        <strong>#{i + 1} {f.farmerCode}</strong> — {f.name} ({f.village})
                      </span>
                      <span className="font-extrabold text-red-700 num-tabular">
                        {formatINR(f.balanceRupees)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Chart + Top Farmers */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="premium-card p-5 lg:col-span-2">
          <h2 className="text-base font-extrabold text-slate-900 mb-4">
            Milk Collection Trend (Last 10 Days — Morning vs Evening)
          </h2>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data?.trend || []}>
                <defs>
                  <linearGradient id="gradMorning" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#059669" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#059669" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gradEvening" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Legend />
                <Area
                  type="monotone"
                  dataKey="Morning"
                  stroke="#059669"
                  fill="url(#gradMorning)"
                  strokeWidth={2.5}
                />
                <Area
                  type="monotone"
                  dataKey="Evening"
                  stroke="#f59e0b"
                  fill="url(#gradEvening)"
                  strokeWidth={2.5}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="premium-card p-5">
          <h2 className="text-base font-extrabold text-slate-900 mb-4">
            Top Farmers (Current Cycle)
          </h2>
          {(data?.topFarmers || []).length === 0 ? (
            <p className="text-sm text-slate-500">No entries in current cycle yet.</p>
          ) : (
            <div className="space-y-3">
              {data.topFarmers.map((f, idx) => (
                <div
                  key={f.farmerCode}
                  className="flex items-center justify-between rounded-xl bg-slate-50 p-3 border border-slate-100"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100 text-xs font-extrabold text-emerald-800">
                      #{idx + 1}
                    </div>
                    <div>
                      <div className="text-sm font-bold text-slate-900">{f.name}</div>
                      <div className="text-xs text-slate-500">
                        {f.farmerCode} {f.village ? `• ${f.village}` : ''}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-extrabold text-slate-900 num-tabular">{f.totalLitres} Ltr</div>
                    <div className="text-xs font-bold text-emerald-700 num-tabular">{formatINR(f.totalAmount)}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Today's Dispatch Summary */}
      <div className="premium-card overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 className="text-base font-extrabold text-slate-900">
            Sudha Dairy Dispatch Records ({formatDateIN(date)})
          </h2>
          <Link to="/admin/dispatch" className="text-sm font-bold text-emerald-700 hover:underline">
            Manage Dispatches →
          </Link>
        </div>
        {(data?.todayDispatches || []).length === 0 ? (
          <div className="p-6 text-center text-sm text-slate-500">
            Is date par abhi tak koi dispatch record nahi hai.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Session</th>
                  <th className="px-4 py-3">Collected</th>
                  <th className="px-4 py-3">Dispatched</th>
                  <th className="px-4 py-3">Difference</th>
                  <th className="px-4 py-3">Vehicle / Receipt</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.todayDispatches.map((d) => (
                  <tr key={d._id}>
                    <td className="px-4 py-3 font-bold">{d.session}</td>
                    <td className="px-4 py-3 num-tabular">{d.collectedLitresSnapshot} L</td>
                    <td className="px-4 py-3 font-bold num-tabular">{d.dispatchedLitres} L</td>
                    <td
                      className={`px-4 py-3 font-bold num-tabular ${
                        d.differenceLitres !== 0 ? 'text-red-600' : 'text-emerald-600'
                      }`}
                    >
                      {d.differenceLitres > 0 ? `+${d.differenceLitres}` : d.differenceLitres} L
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {d.vehicleNumber || '—'} {d.receiptNumber ? `(${d.receiptNumber})` : ''}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          d.status === 'flagged'
                            ? 'bg-red-100 text-red-700'
                            : d.status === 'verified'
                            ? 'bg-sky-100 text-sky-700'
                            : 'bg-emerald-100 text-emerald-700'
                        }`}
                      >
                        {d.status.toUpperCase()}
                      </span>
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
