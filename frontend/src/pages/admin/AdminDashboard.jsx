import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Milk,
  IndianRupee,
  Truck,
  PlusCircle,
  AlertCircle,
  Calendar,
  TrendingUp,
  TrendingDown,
  UserX,
  AlertTriangle,
  Cpu,
  Activity,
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
import AnimatedNumber from '../../components/AnimatedNumber';
import { DashboardSkeleton } from '../../components/Skeleton';

function CircularGauge({ percent, label, colorClass = 'text-emerald-400' }) {
  const clamped = Math.max(0, Math.min(100, Math.round(percent || 0)));
  const r = 24;
  const circ = 2 * Math.PI * r;
  const offset = circ - (clamped / 100) * circ;
  return (
    <div className="relative flex h-16 w-16 shrink-0 items-center justify-center">
      <svg className="h-16 w-16 -rotate-90" viewBox="0 0 60 60">
        <circle cx="30" cy="30" r={r} stroke="rgba(255,255,255,0.12)" strokeWidth="6" fill="none" />
        <circle
          cx="30"
          cy="30"
          r={r}
          stroke="currentColor"
          strokeWidth="6"
          fill="none"
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          className={colorClass}
        />
      </svg>
      <span className="absolute text-xs font-extrabold text-white num-tabular">{label}</span>
    </div>
  );
}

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
    return <DashboardSkeleton />;
  }

  const s = data?.stats || {};
  const ins = data?.insights;
  const presentCount = ins ? Math.max(0, ins.absentFarmers.totalActive - ins.absentFarmers.count) : 0;
  const attendancePct =
    ins && ins.absentFarmers.totalActive > 0
      ? Math.round((presentCount / ins.absentFarmers.totalActive) * 100)
      : 0;

  return (
    <div className="space-y-6">
      {/* Executive Header Banner with Rotating Emblem */}
      <div className="relative overflow-hidden flex flex-col gap-4 rounded-3xl bg-gradient-to-r from-[#06221A] via-[#0B3126] to-[#0F4C3A] p-6 text-white shadow-elevated sm:flex-row sm:items-center sm:justify-between">
        <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full border border-dashed border-emerald-300/20 animate-spin-slow" />
        <div className="relative z-10">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400/20 px-3 py-1 text-[11px] font-bold text-emerald-200 border border-emerald-300/25">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-ping" />
            Active Cycle: {data?.currentCycle?.label}
          </span>
          <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight">Admin Dashboard</h1>
          <p className="text-xs sm:text-sm text-emerald-100/80">
            Dairy Collection Center, Lohra, Harnaut • Owner: Aakash Kumar
          </p>
        </div>

        <div className="relative z-10 flex items-center gap-2 rounded-2xl bg-white/10 p-2 backdrop-blur-sm border border-white/15">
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
            <img src="/images/milk_can_icon.jpg" alt="Milk" className="h-8 w-8 rounded-lg object-cover" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-slate-900 num-tabular">
            <AnimatedNumber value={s.todayLitres} formatter={(v) => v.toFixed(1)} /> Ltr
          </div>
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
          <div className="mt-2 text-2xl font-extrabold text-slate-900 num-tabular">
            <AnimatedNumber value={s.todayAmount} formatter={formatINR} />
          </div>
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
            Manage Farmers →
          </Link>
        </div>

        <div className="rounded-2xl bg-red-50/80 p-5 border border-red-200 shadow-card">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-red-700">
            <span>Pending Dues</span>
            <AlertCircle className="h-5 w-5 text-red-600" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-red-700 num-tabular">
            <AnimatedNumber value={s.pendingDuesTotal} formatter={formatINR} />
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

      {/* UNIQUE FUTURISTIC SMART INSIGHTS COMMAND CENTER */}
      {ins && (
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#061D16] via-[#0B2D23] to-[#08222B] p-5 sm:p-7 text-white shadow-2xl border border-emerald-400/20">
          {/* Rotating Telemetry Radar Rings */}
          <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full border border-emerald-400/15 animate-spin-slow" />
          <div className="pointer-events-none absolute -right-14 -top-14 h-52 w-52 rounded-full border border-dashed border-teal-300/20 animate-spin-reverse" />

          {/* Command Center Header */}
          <div className="relative z-10 flex flex-col gap-3 border-b border-white/10 pb-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3.5">
              <div className="relative flex h-12 w-12 items-center justify-center">
                <span className="absolute inset-0 rounded-2xl border-2 border-dashed border-emerald-400/60 animate-spin-slow" />
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                  <Cpu className="h-5 w-5" />
                </div>
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg sm:text-xl font-extrabold tracking-tight">
                    Smart Dairy Command Insights
                  </h2>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300 border border-emerald-400/30">
                    <Activity className="h-3 w-3" /> LIVE DB
                  </span>
                </div>
                <p className="text-xs text-emerald-100/75">
                  Real-time rule-based telemetry for {formatDateIN(ins.date)}
                </p>
              </div>
            </div>
          </div>

          {/* Top 3 Glassmorphic Telemetry Cards with Gauges */}
          <div className="relative z-10 mt-5 grid gap-4 md:grid-cols-3">
            {/* 1. 7-Day Average Comparison */}
            <div className="rounded-2xl bg-white/5 border border-white/10 p-5 backdrop-blur-md transition hover:bg-white/10">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                    Aaj vs 7-Din Average
                  </span>
                  {ins.milkVs7DayAvg.hasEnoughData ? (
                    <>
                      <div className="mt-2 flex items-center gap-2">
                        {ins.milkVs7DayAvg.diffPercent >= 0 ? (
                          <TrendingUp className="h-5 w-5 text-emerald-400" />
                        ) : (
                          <TrendingDown className="h-5 w-5 text-amber-400" />
                        )}
                        <span className="text-2xl font-extrabold num-tabular">
                          {ins.milkVs7DayAvg.diffPercent > 0 ? '+' : ''}
                          {ins.milkVs7DayAvg.diffPercent}%
                        </span>
                      </div>
                      <div className="mt-1 text-xs text-emerald-100/80 num-tabular">
                        {ins.milkVs7DayAvg.todayLitres} L vs {ins.milkVs7DayAvg.prev7AvgLitres} L/day
                      </div>
                      <div className="mt-1 text-[10px] text-emerald-200/60">
                        {formatDateIN(ins.milkVs7DayAvg.periodStart)} – {formatDateIN(ins.milkVs7DayAvg.periodEnd)}
                      </div>
                    </>
                  ) : (
                    <div className="mt-2 text-xs font-semibold text-amber-200">
                      Abhi data kam hai ({formatDateIN(ins.milkVs7DayAvg.periodStart)} – {formatDateIN(ins.milkVs7DayAvg.periodEnd)})
                    </div>
                  )}
                </div>

                {ins.milkVs7DayAvg.hasEnoughData && (
                  <CircularGauge
                    percent={Math.min(100, Math.abs(ins.milkVs7DayAvg.diffPercent) + 50)}
                    label={`${ins.milkVs7DayAvg.diffPercent > 0 ? '+' : ''}${Math.round(ins.milkVs7DayAvg.diffPercent)}%`}
                    colorClass={ins.milkVs7DayAvg.diffPercent >= 0 ? 'text-emerald-400' : 'text-amber-400'}
                  />
                )}
              </div>
            </div>

            {/* 2. Dispatch Difference */}
            <div className="rounded-2xl bg-white/5 border border-white/10 p-5 backdrop-blur-md transition hover:bg-white/10">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-teal-300">
                  Aaj ke Dispatch mein Farq
                </span>
                <Truck className="h-5 w-5 text-teal-300" />
              </div>
              {ins.dispatchDiff.dispatchCount > 0 ? (
                <>
                  <div
                    className={`mt-2 text-2xl font-extrabold num-tabular ${
                      Math.abs(ins.dispatchDiff.differenceLitres) > 0.01
                        ? 'text-rose-400'
                        : 'text-emerald-400'
                    }`}
                  >
                    {ins.dispatchDiff.differenceLitres > 0 ? '+' : ''}
                    {ins.dispatchDiff.differenceLitres} Ltr
                  </div>
                  <div className="mt-1 text-xs text-emerald-100/80 num-tabular">
                    Collected {ins.dispatchDiff.collectedLitres} L • Dispatched {ins.dispatchDiff.dispatchedLitres} L
                  </div>
                  <div className="mt-1 text-[10px] text-emerald-200/60">
                    Date: {formatDateIN(ins.dispatchDiff.date)}
                    {ins.dispatchDiff.flaggedCount > 0 ? ` • ${ins.dispatchDiff.flaggedCount} flagged` : ' • Matched'}
                  </div>
                </>
              ) : (
                <div className="mt-2 text-xs font-semibold text-amber-200">
                  Abhi data kam hai (Date: {formatDateIN(ins.dispatchDiff.date)})
                </div>
              )}
            </div>

            {/* 3. Quality Anomaly Alerts */}
            <div className="rounded-2xl bg-white/5 border border-white/10 p-5 backdrop-blur-md transition hover:bg-white/10">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                  Aaj ki Quality Alerts
                </span>
                <AlertTriangle className="h-5 w-5 text-amber-400" />
              </div>
              <div className="mt-2 text-2xl font-extrabold num-tabular">
                {ins.anomalyAlerts.count} Alerts
              </div>
              {ins.anomalyAlerts.count > 0 ? (
                <div className="mt-2 max-h-16 overflow-y-auto space-y-1 text-[11px]">
                  {ins.anomalyAlerts.items.map((a) => (
                    <div key={a._id} className="rounded-lg bg-amber-400/15 px-2.5 py-1 text-amber-200 border border-amber-400/25">
                      <strong>{a.farmerCode}</strong> ({a.session}): Fat {a.fat}%, SNF {a.snf}%
                    </div>
                  ))}
                </div>
              ) : (
                <div className="mt-1.5 text-xs text-emerald-200/70">
                  Date: {formatDateIN(ins.anomalyAlerts.date)} • Koi anomaly nahi
                </div>
              )}
            </div>
          </div>

          {/* Bottom 2 Panels: Absent Active Farmers (with Attendance Gauge) & Top 5 Pending Dues */}
          <div className="relative z-10 mt-4 grid gap-4 lg:grid-cols-2">
            <div className="rounded-2xl bg-white/5 border border-white/10 p-5 backdrop-blur-md">
              <div className="flex items-center justify-between gap-3 mb-3">
                <div>
                  <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                    <UserX className="h-4 w-4 text-amber-400" />
                    Aaj Nahi Aaye Active Kisan ({ins.absentFarmers.count} / {ins.absentFarmers.totalActive})
                  </h3>
                  <p className="text-[11px] text-emerald-200/60">Date: {formatDateIN(ins.absentFarmers.date)}</p>
                </div>
                {ins.absentFarmers.totalActive > 0 && (
                  <CircularGauge
                    percent={attendancePct}
                    label={`${attendancePct}%`}
                    colorClass="text-emerald-400"
                  />
                )}
              </div>

              {ins.absentFarmers.totalActive === 0 ? (
                <p className="text-xs text-amber-200">Abhi data kam hai</p>
              ) : ins.absentFarmers.count === 0 ? (
                <p className="text-xs font-semibold text-emerald-300">Sabhi active kisan aaj aaye hain.</p>
              ) : (
                <div className="max-h-36 overflow-y-auto divide-y divide-white/10 text-xs">
                  {ins.absentFarmers.farmers.map((f) => (
                    <div key={f._id} className="flex items-center justify-between py-2">
                      <span>
                        <strong className="text-emerald-300">{f.farmerCode}</strong> — {f.name}
                      </span>
                      <span className="text-emerald-200/70">{f.village}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl bg-white/5 border border-white/10 p-5 backdrop-blur-md">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                    <IndianRupee className="h-4 w-4 text-rose-400" />
                    Sabse Zyada Baaki Top 5 Kisan
                  </h3>
                  <p className="text-[11px] text-emerald-200/60">As of {formatDateIN(ins.topDueFarmers.asOfDate)}</p>
                </div>
              </div>
              {ins.topDueFarmers.farmers.length === 0 ? (
                <p className="text-xs text-emerald-200/70">Abhi data kam hai (Koi baaki nahi)</p>
              ) : (
                <div className="space-y-2 text-xs">
                  {ins.topDueFarmers.farmers.map((f, i) => (
                    <div key={f.farmerCode} className="flex items-center justify-between rounded-xl bg-rose-500/15 px-3 py-2 border border-rose-400/25">
                      <span>
                        <strong className="text-rose-200">#{i + 1} {f.farmerCode}</strong> — {f.name} ({f.village})
                      </span>
                      <span className="font-extrabold text-rose-300 num-tabular">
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
