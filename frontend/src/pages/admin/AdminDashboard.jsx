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
      {/* Header + Date selector */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Admin Dashboard</h1>
          <p className="text-sm text-slate-500">
            Cycle: <span className="font-bold text-blue-700">{data?.currentCycle?.label}</span>
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-xs font-bold text-slate-500">Date:</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold"
          />
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Link
          to="/admin/collections"
          className="flex items-center justify-center gap-2 rounded-2xl bg-blue-600 px-4 py-3.5 text-sm font-bold text-white shadow-sm hover:bg-blue-700"
        >
          <PlusCircle className="h-4 w-4" /> Record Milk
        </Link>
        <Link
          to="/admin/payments"
          className="flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-4 py-3.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-700"
        >
          <IndianRupee className="h-4 w-4" /> Make Payment
        </Link>
        <Link
          to="/admin/farmers"
          className="flex items-center justify-center gap-2 rounded-2xl bg-white px-4 py-3.5 text-sm font-bold text-slate-800 border border-slate-200 hover:bg-slate-50"
        >
          <Users className="h-4 w-4 text-blue-600" /> Add Farmer
        </Link>
        <Link
          to="/admin/dispatch"
          className="flex items-center justify-center gap-2 rounded-2xl bg-white px-4 py-3.5 text-sm font-bold text-slate-800 border border-slate-200 hover:bg-slate-50"
        >
          <Truck className="h-4 w-4 text-indigo-600" /> Record Dispatch
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <div className="rounded-2xl bg-white p-5 border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-slate-500">
            <span>Aaj ka Doodh</span>
            <Milk className="h-5 w-5 text-blue-600" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-slate-900">{s.todayLitres} Ltr</div>
          <div className="mt-1.5 flex items-center gap-3 text-xs font-semibold text-slate-500">
            <span className="text-amber-600">M: {s.morningLitres}L</span>
            <span className="text-indigo-600">E: {s.eveningLitres}L</span>
          </div>
        </div>

        <div className="rounded-2xl bg-white p-5 border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-slate-500">
            <span>Aaj ka Payable</span>
            <IndianRupee className="h-5 w-5 text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-slate-900">{formatINR(s.todayAmount)}</div>
          <div className="mt-1.5 text-xs text-slate-500">
            M: {formatINR(s.morningAmount)} • E: {formatINR(s.eveningAmount)}
          </div>
        </div>

        <div className="rounded-2xl bg-white p-5 border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-slate-500">
            <span>Active Farmers</span>
            <Users className="h-5 w-5 text-blue-600" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-slate-900">{s.activeFarmersCount}</div>
          <Link to="/admin/farmers" className="mt-1.5 inline-flex items-center gap-1 text-xs font-bold text-blue-600">
            Manage <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="rounded-2xl bg-red-50/70 p-5 border border-red-200 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-red-700">
            <span>Pending Dues</span>
            <AlertCircle className="h-5 w-5 text-red-600" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-red-700">
            {formatINR(s.pendingDuesTotal)}
          </div>
          <div className="mt-1.5 text-xs font-semibold text-blue-700">
            Advance Given: {formatINR(s.totalAdvanceGiven)}
          </div>
        </div>

        <div className="rounded-2xl bg-white p-5 border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-slate-500">
            <span>Sudha Dispatch</span>
            <Truck className="h-5 w-5 text-indigo-600" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-slate-900">
            {s.todayDispatchedLitres} Ltr
          </div>
          <div className="mt-1.5 text-xs text-slate-500">
            {s.todayDispatchCount} Dispatch entries ({formatDateIN(date)})
          </div>
        </div>
      </div>

      {/* Chart + Top Farmers */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl bg-white p-5 border border-slate-200 shadow-xs lg:col-span-2">
          <h2 className="text-base font-bold text-slate-900 mb-4">
            Milk Collection Trend (Last 10 Days — Morning vs Evening)
          </h2>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data?.trend || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Legend />
                <Area
                  type="monotone"
                  dataKey="Morning"
                  stroke="#2563eb"
                  fill="#93c5fd"
                  fillOpacity={0.4}
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="Evening"
                  stroke="#f59e0b"
                  fill="#fcd34d"
                  fillOpacity={0.35}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl bg-white p-5 border border-slate-200 shadow-xs">
          <h2 className="text-base font-bold text-slate-900 mb-4">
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
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-100 text-xs font-extrabold text-blue-700">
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
                    <div className="text-sm font-extrabold text-slate-900">{f.totalLitres} Ltr</div>
                    <div className="text-xs font-semibold text-emerald-700">{formatINR(f.totalAmount)}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Today's Dispatch Summary */}
      <div className="rounded-2xl bg-white border border-slate-200 shadow-xs overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 className="text-base font-bold text-slate-900">
            Sudha Dairy Dispatch Records ({formatDateIN(date)})
          </h2>
          <Link to="/admin/dispatch" className="text-sm font-bold text-blue-600 hover:underline">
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
                    <td className="px-4 py-3">{d.collectedLitresSnapshot} L</td>
                    <td className="px-4 py-3 font-bold">{d.dispatchedLitres} L</td>
                    <td
                      className={`px-4 py-3 font-bold ${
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
                            ? 'bg-blue-100 text-blue-700'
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
