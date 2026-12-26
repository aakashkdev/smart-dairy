import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { IndianRupee, CheckCircle2, Clock, ArrowRight, Sparkles } from 'lucide-react';
import { apiRequest } from '../../api/client';
import { formatDateIN, formatINR } from '../../utils/format';
import HindiVoiceAssistant from '../../components/HindiVoiceAssistant';
import AnimatedNumber from '../../components/AnimatedNumber';
import { DashboardSkeleton } from '../../components/Skeleton';

export default function FarmerDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest('/portal/dashboard')
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <DashboardSkeleton />;
  }
  if (error) {
    return <div className="rounded-2xl bg-red-50 p-4 text-red-700 font-medium">{error}</div>;
  }

  const { farmer, today, currentCycle, overallBalance, recentEntries } = data;
  const isDue = overallBalance > 0;
  const isAdvance = overallBalance < 0;

  return (
    <div className="space-y-6">
      {/* Next-Gen Emerald Panoramic Hero Card */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#06221A] via-[#0E3F31] to-[#125C47] p-6 sm:p-8 text-white shadow-elevated">
        <img
          src="/images/dairy_hero_cow.jpg"
          alt="Smart Dairy"
          className="absolute right-0 top-0 h-full w-1/2 object-cover opacity-20 mix-blend-luminosity hidden sm:block"
        />
        <div className="relative z-10 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-white/10 px-3.5 py-1 text-xs font-bold text-emerald-200 backdrop-blur-sm">
              <Sparkles className="h-3.5 w-3.5" />
              Farmer Code: {farmer.farmerCode} • {farmer.village}
            </div>
            <h1 className="mt-3 text-2xl sm:text-3xl font-extrabold tracking-tight">
              Namaste {farmer.name} ji 👋
            </h1>
            <p className="mt-1 text-sm text-emerald-100/85">
              Aapka Dairy Dashboard • Cycle: <span className="font-bold text-white">{currentCycle.label}</span>
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Link
              to="/farmer/milk"
              className="rounded-xl bg-white px-5 py-2.5 text-sm font-extrabold text-[#0B3126] shadow-sm transition hover:bg-emerald-50"
            >
              Milk Details
            </Link>
            <Link
              to="/farmer/payments"
              className="rounded-xl border border-white/25 bg-white/10 px-5 py-2.5 text-sm font-bold text-white backdrop-blur-sm transition hover:bg-white/20"
            >
              Ledger Dekhein
            </Link>
          </div>
        </div>
      </div>

      {/* 4 Elevated Village-Friendly KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div className="premium-card-hover p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs sm:text-sm font-bold text-slate-500">Aaj ka Doodh</span>
            <img
              src="/images/milk_can_icon.jpg"
              alt="Milk Can"
              className="h-9 w-9 rounded-xl object-cover"
            />
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-extrabold text-slate-900 num-tabular">
            <AnimatedNumber value={today.litres} formatter={(v) => v.toFixed(1)} />{' '}
            <span className="text-base font-bold text-slate-500">Ltr</span>
          </div>
          <div className="mt-1 text-xs font-bold text-emerald-700 num-tabular">
            Amount: {formatINR(today.amount)}
          </div>
        </div>

        <div className="premium-card-hover p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs sm:text-sm font-bold text-slate-500">Is Cycle ka Payable</span>
            <div className="rounded-xl bg-amber-50 p-2.5 text-amber-600">
              <IndianRupee className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-extrabold text-slate-900 num-tabular">
            <AnimatedNumber value={currentCycle.grossPayable} formatter={formatINR} />
          </div>
          <div className="mt-1 text-xs font-medium text-slate-500">
            {currentCycle.totalLitres} Ltr ({currentCycle.label})
          </div>
        </div>

        <div className="premium-card-hover p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs sm:text-sm font-bold text-slate-500">Total Paid (Cycle)</span>
            <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-600">
              <CheckCircle2 className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-extrabold text-emerald-700 num-tabular">
            <AnimatedNumber value={currentCycle.cyclePaid} formatter={formatINR} />
          </div>
          <div className="mt-1 text-xs font-medium text-slate-500">Is 10-day cycle mein mila</div>
        </div>

        <div
          className={`rounded-2xl p-4 sm:p-5 shadow-card border transition-all duration-200 hover:-translate-y-0.5 ${
            isDue
              ? 'bg-red-50/80 border-red-200'
              : isAdvance
              ? 'bg-sky-50/80 border-sky-200'
              : 'bg-emerald-50/80 border-emerald-200'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs sm:text-sm font-bold text-slate-700">
              {isAdvance ? 'Advance Balance' : isDue ? 'Baaki Paise (Due)' : 'Hisaab Status'}
            </span>
            <div
              className={`rounded-xl p-2.5 ${
                isDue
                  ? 'bg-red-100 text-red-600'
                  : isAdvance
                  ? 'bg-sky-100 text-sky-700'
                  : 'bg-emerald-100 text-emerald-700'
              }`}
            >
              <Clock className="h-5 w-5" />
            </div>
          </div>
          <div
            className={`mt-2 text-2xl sm:text-3xl font-extrabold num-tabular ${
              isDue ? 'text-red-600' : isAdvance ? 'text-sky-700' : 'text-emerald-700'
            }`}
          >
            <AnimatedNumber value={Math.abs(overallBalance)} formatter={formatINR} />
          </div>
          <div className="mt-1 text-xs font-semibold text-slate-600">
            {isDue
              ? 'Dairy se milna baaki hai'
              : isAdvance
              ? 'Advance liya gaya hai'
              : 'Account bilkul clear hai'}
          </div>
        </div>
      </div>

      {/* Free Hindi Voice Assistant */}
      <HindiVoiceAssistant />

      {/* Recent Milk Details Card */}
      <div className="premium-card overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 className="text-base sm:text-lg font-extrabold text-slate-900">Recent Milk Details</h2>
          <Link
            to="/farmer/milk"
            className="flex items-center gap-1 rounded-xl bg-emerald-50 px-3 py-1.5 text-xs sm:text-sm font-bold text-emerald-700 hover:bg-emerald-100"
          >
            View All <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {recentEntries.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Abhi tak koi milk entry nahi hai.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50/80 text-xs font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Session</th>
                  <th className="px-4 py-3">Qty (Ltr)</th>
                  <th className="px-4 py-3">Fat %</th>
                  <th className="px-4 py-3">SNF %</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentEntries.map((item) => (
                  <tr key={item._id} className="hover:bg-emerald-50/30 transition">
                    <td className="px-4 py-3 font-semibold text-slate-900">{formatDateIN(item.date)}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          item.session === 'Morning'
                            ? 'bg-amber-50 text-amber-700 border border-amber-200/70'
                            : 'bg-indigo-50 text-indigo-700 border border-indigo-200/70'
                        }`}
                      >
                        {item.session}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-extrabold text-slate-900 num-tabular">{item.litres} L</td>
                    <td className="px-4 py-3 text-slate-700 num-tabular">{item.fat}%</td>
                    <td className="px-4 py-3 text-slate-700 num-tabular">{item.snf}%</td>
                    <td className="px-4 py-3 text-right font-extrabold text-emerald-700 num-tabular">
                      {formatINR(item.amount)}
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
