import React from 'react';
import { Link } from 'react-router-dom';
import {
  Droplets,
  ShieldCheck,
  Users,
  Milk,
  IndianRupee,
  Phone,
  MapPin,
  Clock,
  ArrowRight,
  UserPlus,
  LogIn,
  Volume2,
  Truck,
  Sparkles,
} from 'lucide-react';

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#F4F7F6] flex flex-col">
      {/* Frosted Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#0F5132] to-emerald-500 text-white shadow-md shadow-emerald-700/25">
              <Droplets className="h-6 w-6" />
            </div>
            <div>
              <div className="text-lg font-extrabold tracking-tight text-slate-900">SMART DAIRY</div>
              <div className="text-[11px] font-semibold text-emerald-700">
                Digital Milk Collection & Farmer Management
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              to="/login?role=farmer"
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs sm:text-sm font-bold text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50/50"
            >
              Farmer Login
            </Link>
            <Link
              to="/login?role=admin"
              className="rounded-xl bg-[#0B3126] px-4 py-2 text-xs sm:text-sm font-bold text-white shadow-sm transition hover:bg-[#0F5132]"
            >
              Admin Login
            </Link>
          </div>
        </div>
      </header>

      {/* Next-Gen Hero Section with Embedded Dashboard Preview */}
      <section className="mx-auto w-full max-w-6xl px-4 py-7 sm:px-6 sm:py-10">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#06221A] via-[#0D382B] to-[#0B2D36] p-7 sm:p-11 text-white shadow-elevated">
          {/* Ambient glow */}
          <div className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-emerald-400/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-teal-400/15 blur-3xl" />

          <div className="relative z-10 grid gap-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7 space-y-5">
              <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-4 py-1.5 text-xs font-bold tracking-wide text-emerald-200">
                <Sparkles className="h-3.5 w-3.5" />
                SMART DAIRY PLATFORM • LOHRA, HARNAUT
              </span>

              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-[1.15]">
                Smart Dairy Management System
              </h1>

              <p className="text-base sm:text-lg text-emerald-100/85 max-w-xl leading-relaxed">
                Digital Milk Collection & Farmer Management — Roz ka doodh, Fat/SNF rate calculation, 10-day settlements, Hindi Voice Assistant aur Sudha Dairy dispatch ek modern platform par.
              </p>

              <div className="flex flex-wrap gap-3 pt-1">
                <Link
                  to="/login?role=farmer"
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-6 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-emerald-950/40 transition hover:brightness-110"
                >
                  <LogIn className="h-4 w-4" /> Farmer Login
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-6 py-3.5 text-sm font-extrabold text-white backdrop-blur-sm transition hover:bg-white/20"
                >
                  <UserPlus className="h-4 w-4" /> Farmer Register
                </Link>
              </div>
            </div>

            {/* Embedded Sleek Dark SaaS Preview Card (matching reference aesthetic) */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-white/15 bg-slate-950/60 p-5 backdrop-blur-md shadow-2xl space-y-4">
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <div className="flex items-center gap-2.5">
                    <img
                      src="/images/milk_can_icon.jpg"
                      alt="Smart Dairy"
                      className="h-9 w-9 rounded-xl object-cover"
                    />
                    <div>
                      <div className="text-xs font-extrabold text-white">Live Collection Center</div>
                      <div className="text-[11px] text-emerald-300">Lohra, Harnaut • Aakash Kumar</div>
                    </div>
                  </div>
                  <span className="rounded-full bg-emerald-500/20 px-2.5 py-1 text-[10px] font-bold text-emerald-300 border border-emerald-400/30">
                    ● ACTIVE
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-white/5 p-3 border border-white/10">
                    <div className="text-[11px] text-slate-400">Pricing Engine</div>
                    <div className="mt-1 text-sm font-extrabold text-white">Fat + SNF Chart</div>
                    <div className="text-[11px] text-emerald-400">Exact Rate Snapshot</div>
                  </div>
                  <div className="rounded-xl bg-white/5 p-3 border border-white/10">
                    <div className="text-[11px] text-slate-400">Payment Cycle</div>
                    <div className="mt-1 text-sm font-extrabold text-white">10-Day Ledger</div>
                    <div className="text-[11px] text-amber-300">1–10 • 11–20 • 21–End</div>
                  </div>
                </div>

                <div className="flex items-center justify-between rounded-xl bg-emerald-500/15 px-3.5 py-2.5 border border-emerald-400/20">
                  <div className="flex items-center gap-2.5">
                    <Volume2 className="h-4 w-4 text-emerald-300" />
                    <span className="text-xs font-bold text-emerald-100">
                      Free Hindi Voice Assistant Included
                    </span>
                  </div>
                  <span className="text-[10px] font-extrabold text-emerald-300">hi-IN</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Two Separate Portals */}
      <section className="mx-auto w-full max-w-6xl px-4 pb-8 sm:px-6">
        <div className="grid gap-6 md:grid-cols-2">
          {/* Admin Portal (Login Only) */}
          <div className="premium-card-hover flex flex-col justify-between p-7 sm:p-8 border-t-4 border-t-[#0B3126]">
            <div>
              <div className="flex items-center justify-between">
                <div className="flex h-13 w-13 items-center justify-center rounded-2xl bg-emerald-50 text-[#0F5132] p-3">
                  <ShieldCheck className="h-7 w-7" />
                </div>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
                  Dairy Owner Only
                </span>
              </div>
              <h2 className="mt-5 text-2xl font-extrabold text-slate-900">Admin Portal</h2>
              <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                Manage farmers, milk and payments — Daily collection entry, Fat/SNF rate chart, 10-day settlements aur Sudha Dairy dispatch control.
              </p>
            </div>

            <div className="mt-7">
              <Link
                to="/login?role=admin"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B3126] py-3.5 text-sm font-extrabold text-white shadow-md transition hover:bg-[#0F5132]"
              >
                <LogIn className="h-4 w-4" />
                Admin Login
                <ArrowRight className="h-4 w-4" />
              </Link>
              <p className="mt-2.5 text-center text-xs text-slate-400">
                Admin self-registration is disabled for security.
              </p>
            </div>
          </div>

          {/* Farmer Portal (Login + Register) */}
          <div className="premium-card-hover flex flex-col justify-between p-7 sm:p-8 border-t-4 border-t-emerald-500">
            <div>
              <div className="flex items-center justify-between">
                <img
                  src="/images/farmer_avatar.jpg"
                  alt="Farmer Portal"
                  className="h-14 w-14 rounded-2xl object-cover ring-2 ring-emerald-100"
                />
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                  Mobile-First Portal
                </span>
              </div>
              <h2 className="mt-5 text-2xl font-extrabold text-slate-900">Farmer Portal</h2>
              <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                View milk records and payments — Apna roz ka doodh, Fat/SNF, applied rate, payments, Hindi Voice Assistant aur baaki/advance hisaab dekhein.
              </p>
            </div>

            <div className="mt-7 grid gap-3 sm:grid-cols-2">
              <Link
                to="/login?role=farmer"
                className="btn-emerald flex items-center justify-center gap-2 py-3.5 text-sm"
              >
                <LogIn className="h-4 w-4" />
                Farmer Login
              </Link>
              <Link
                to="/register"
                className="flex items-center justify-center gap-2 rounded-xl border-2 border-emerald-600 bg-emerald-50/50 py-3.5 text-sm font-extrabold text-emerald-800 transition hover:bg-emerald-50"
              >
                <UserPlus className="h-4 w-4" />
                Farmer Register
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Capabilities Strip */}
      <section className="mx-auto w-full max-w-6xl px-4 pb-10 sm:px-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: Milk, title: 'Fat + SNF Accuracy', desc: 'Exact chart lookup, zero manual calculation errors', color: 'text-emerald-700 bg-emerald-50' },
            { icon: IndianRupee, title: '10-Day Settlements', desc: 'Partial payouts, automatic advance & running ledger', color: 'text-amber-700 bg-amber-50' },
            { icon: Truck, title: 'Sudha Dispatch', desc: 'Morning/Evening quantity comparison & mismatch alerts', color: 'text-teal-700 bg-teal-50' },
            { icon: Users, title: 'OTP Account Linking', desc: 'Verified mobile OTP + strict farmer data isolation', color: 'text-blue-700 bg-blue-50' },
          ].map((f) => (
            <div key={f.title} className="premium-card p-5">
              <div className={`inline-flex rounded-xl p-2.5 ${f.color}`}>
                <f.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-3 text-sm font-extrabold text-slate-900">{f.title}</h3>
              <p className="mt-1 text-xs text-slate-500 leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* About / Contact Footer */}
      <footer className="mt-auto border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
          <div className="grid gap-6 md:grid-cols-3">
            <div>
              <div className="flex items-center gap-2 font-extrabold text-slate-900">
                <Droplets className="h-5 w-5 text-emerald-700" />
                Smart Dairy Collection Center
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-500">
                Paper-register dairy hisaab ko ek simple, transparent aur secure digital system mein badalne ke liye banaya gaya hai.
              </p>
            </div>

            <div className="space-y-2 text-xs text-slate-600">
              <div className="font-bold uppercase tracking-wide text-slate-800">Center Timings</div>
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-emerald-700" />
                Morning: 6:00 AM – 9:30 AM • Evening: 5:30 PM – 8:30 PM
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-emerald-600" />
                Dairy Collection Center, Lohra, Harnaut
              </div>
            </div>

            <div className="space-y-2 text-xs text-slate-600">
              <div className="font-bold uppercase tracking-wide text-slate-800">Help & Contact</div>
              <div className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-emerald-700" />
                Dairy Owner: Aakash Kumar • +91 8217602336
              </div>
              <p className="text-slate-500">
                Agar aapka mobile number dairy mein register nahi hai, to center par Admin se verify karwa kar register karwayein.
              </p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
