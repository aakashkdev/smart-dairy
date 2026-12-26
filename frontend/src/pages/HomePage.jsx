import React from 'react';
import { Link } from 'react-router-dom';
import {
  Droplets,
  ShieldCheck,
  Users,
  Milk,
  IndianRupee,
  MapPin,
  Clock,
  ArrowRight,
  UserPlus,
  LogIn,
  Volume2,
  Truck,
  Sun,
  Moon,
  PhoneCall,
  LayoutDashboard,
  BookOpen,
  SlidersHorizontal,
} from 'lucide-react';

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#F4F7F6] flex flex-col">
      {/* Frosted Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="relative flex h-11 w-11 items-center justify-center">
              <span className="absolute inset-0 rounded-2xl border-2 border-dashed border-emerald-400/60 animate-spin-slow" />
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#0F5132] to-emerald-500 text-white shadow-md shadow-emerald-700/25">
                <Droplets className="h-5 w-5" />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-extrabold tracking-tight text-slate-900">SMART DAIRY</span>
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-800 border border-amber-200">
                  Demo data
                </span>
              </div>
              <div className="text-[11px] font-semibold text-emerald-700">
                Lohra, Harnaut · Pilot build — scalable to any collection center
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              to="/farmer/login"
              aria-label="Farmer Login"
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs sm:text-sm font-bold text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50/50"
            >
              Farmer Login
            </Link>
            <Link
              to="/admin/login"
              aria-label="Admin Login"
              className="rounded-xl bg-[#0B3126] px-4 py-2 text-xs sm:text-sm font-bold text-white shadow-sm transition hover:bg-[#0F5132]"
            >
              Admin Login
            </Link>
          </div>
        </div>
      </header>

      {/* Above-the-Fold Hero + Prominent "Try Demo" Panel */}
      <section className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#06221A] via-[#0D382B] to-[#08222B] p-6 sm:p-11 text-white shadow-elevated">
          <div className="pointer-events-none absolute -top-28 -right-28 h-96 w-96 rounded-full border border-emerald-400/15 animate-spin-slow" />
          <div className="pointer-events-none absolute -top-16 -right-16 h-72 w-72 rounded-full border border-dashed border-teal-300/20 animate-spin-reverse" />
          <div className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-emerald-400/15 blur-3xl" />

          <div className="relative z-10 grid gap-8 lg:grid-cols-12 lg:items-center">
            {/* Left: 5-Second Value Proposition */}
            <div className="lg:col-span-6 space-y-5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3.5 py-1 text-xs font-bold text-emerald-200">
                  <span className="h-2 w-2 rounded-full bg-emerald-400 animate-ping" />
                  Smart Dairy Management System
                </span>
                <span className="rounded-full bg-amber-400/20 px-3 py-1 text-[11px] font-bold text-amber-200 border border-amber-300/30">
                  Demo data · Pilot build
                </span>
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold tracking-tight leading-[1.15]">
                Milk collection &amp; farmer ledger — built to replace a paper register.
              </h1>

              <p className="text-sm sm:text-base text-emerald-100/85 max-w-xl leading-relaxed">
                Full-stack MERN application featuring Fat + SNF chart-based pricing, 10-day settlement cycles, partial &amp; advance payments, OTP farmer linking, Sudha dispatch tracking, and a Hindi voice assistant.
              </p>

              <p className="text-xs font-semibold text-emerald-300/90">
                Lohra, Harnaut · Pilot build — scalable to any collection center.
              </p>
            </div>

            {/* Right: Prominent "Try Demo" Card Above the Fold */}
            <div className="lg:col-span-6">
              <div className="rounded-2xl border border-white/15 bg-slate-950/70 p-5 sm:p-6 backdrop-blur-md shadow-2xl space-y-4">
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <div>
                    <div className="text-sm font-extrabold text-white">Try Demo (Instant Access)</div>
                    <div className="text-xs text-emerald-300">Pre-filled credentials for Admin &amp; Farmer portals</div>
                  </div>
                  <span className="rounded-full bg-amber-400/20 px-2.5 py-1 text-[10px] font-bold text-amber-200 border border-amber-300/30">
                    Demo data
                  </span>
                </div>

                {/* Demo Admin Box */}
                <div className="rounded-xl bg-white/5 p-3.5 border border-white/10 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="text-xs space-y-0.5">
                    <div className="font-extrabold text-emerald-300 uppercase tracking-wide">Admin Demo</div>
                    <div className="font-mono text-white">
                      demo@smartdairy.com / <strong>Demo@1234</strong>
                    </div>
                  </div>
                  <Link
                    to="/admin/login?demo=1"
                    aria-label="Login as Admin"
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-emerald-400 transition shrink-0"
                  >
                    <LogIn className="h-3.5 w-3.5" /> Login as Admin
                  </Link>
                </div>

                {/* Demo Farmer Box */}
                <div className="rounded-xl bg-white/5 p-3.5 border border-white/10 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="text-xs space-y-0.5">
                    <div className="font-extrabold text-sky-300 uppercase tracking-wide">
                      Farmer Demo (DEMO_MODE=true)
                    </div>
                    <div className="font-mono text-white">
                      9999999991 / OTP <strong>123456</strong>
                    </div>
                  </div>
                  <Link
                    to="/farmer/login?demo=1"
                    aria-label="Login as Farmer"
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-xs font-extrabold text-[#06221A] shadow-sm hover:bg-emerald-50 transition shrink-0"
                  >
                    <LogIn className="h-3.5 w-3.5" /> Login as Farmer
                  </Link>
                </div>

                <div className="flex items-center justify-between text-[11px] text-emerald-100/75 pt-1">
                  <span className="flex items-center gap-1.5">
                    <Volume2 className="h-3.5 w-3.5 text-emerald-300" />
                    Includes Hindi Voice Assistant (hi-IN)
                  </span>
                  <span>Render free tier (~30–50s wake-up)</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Preview Strip (3 Product Views with Captions & Demo Data Badge) */}
      <section className="mx-auto w-full max-w-6xl px-4 pb-8 sm:px-6">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">Product Preview</h2>
            <p className="text-xs text-slate-500">Key workflows across Admin and Farmer portals</p>
          </div>
          <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-bold text-amber-800 border border-amber-200">
            Demo data
          </span>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {/* Preview 1: Admin Dashboard */}
          <div className="premium-card-hover overflow-hidden">
            <div className="bg-gradient-to-br from-[#06221A] to-[#0F4C3A] p-4 text-white">
              <div className="flex items-center justify-between text-[11px] text-emerald-200">
                <span className="flex items-center gap-1.5 font-bold">
                  <LayoutDashboard className="h-3.5 w-3.5" /> Admin Dashboard
                </span>
                <span>AM / PM</span>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-lg bg-white/10 p-2.5">
                  <div className="text-[10px] text-emerald-200">Daily Milk</div>
                  <div className="font-extrabold">Litres &amp; ₹ Payable</div>
                </div>
                <div className="rounded-lg bg-white/10 p-2.5">
                  <div className="text-[10px] text-emerald-200">Sudha Dispatch</div>
                  <div className="font-extrabold">Mismatch Alerts</div>
                </div>
              </div>
            </div>
            <div className="p-4">
              <div className="text-sm font-extrabold text-slate-900">Admin Operations &amp; Dispatch</div>
              <p className="mt-1 text-xs text-slate-500">
                Daily morning/evening milk totals, absent active farmers, pending dues, and Sudha Dairy quantity reconciliation.
              </p>
            </div>
          </div>

          {/* Preview 2: Farmer Ledger */}
          <div className="premium-card-hover overflow-hidden">
            <div className="bg-gradient-to-br from-[#0B3126] to-emerald-700 p-4 text-white">
              <div className="flex items-center justify-between text-[11px] text-emerald-100">
                <span className="flex items-center gap-1.5 font-bold">
                  <BookOpen className="h-3.5 w-3.5" /> Farmer Ledger
                </span>
                <span>10-Day Cycle</span>
              </div>
              <div className="mt-3 space-y-1.5 text-xs">
                <div className="flex justify-between rounded-lg bg-white/10 px-2.5 py-1.5">
                  <span>Milk Credit (10 Days)</span>
                  <span className="font-bold text-emerald-200">+₹ Credit</span>
                </div>
                <div className="flex justify-between rounded-lg bg-white/10 px-2.5 py-1.5">
                  <span>Partial / Advance Payout</span>
                  <span className="font-bold text-amber-200">-₹ Cash / UPI</span>
                </div>
              </div>
            </div>
            <div className="p-4">
              <div className="text-sm font-extrabold text-slate-900">10-Day Settlement &amp; Ledger</div>
              <p className="mt-1 text-xs text-slate-500">
                Fixed 1–10, 11–20, 21–end cycles with partial payouts, advance balance tracking, and role-isolated farmer view.
              </p>
            </div>
          </div>

          {/* Preview 3: Fat / SNF Rate Chart */}
          <div className="premium-card-hover overflow-hidden">
            <div className="bg-gradient-to-br from-slate-900 to-[#0B3126] p-4 text-white">
              <div className="flex items-center justify-between text-[11px] text-emerald-200">
                <span className="flex items-center gap-1.5 font-bold">
                  <SlidersHorizontal className="h-3.5 w-3.5" /> Fat / SNF Rate Chart
                </span>
                <span>Versioned</span>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-1.5 text-center text-[11px] font-mono">
                <div className="rounded bg-white/10 py-1.5">Fat \ SNF</div>
                <div className="rounded bg-white/10 py-1.5">8.5</div>
                <div className="rounded bg-white/10 py-1.5">9.0</div>
                <div className="rounded bg-white/5 py-1.5">3.5%</div>
                <div className="rounded bg-emerald-500/25 py-1.5 font-bold">₹35.5</div>
                <div className="rounded bg-emerald-500/25 py-1.5 font-bold">₹37.5</div>
              </div>
            </div>
            <div className="p-4">
              <div className="text-sm font-extrabold text-slate-900">Fat + SNF Chart &amp; Auto-Import</div>
              <p className="mt-1 text-xs text-slate-500">
                Exact Fat/SNF rate lookup with Excel, CSV, PDF &amp; OCR import preview while preserving historical collection rates.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Two Separate Portals */}
      <section className="mx-auto w-full max-w-6xl px-4 pb-8 sm:px-6">
        <div className="grid gap-6 md:grid-cols-2">
          {/* Admin Portal */}
          <div className="premium-card-hover flex flex-col justify-between p-6 sm:p-8 border-t-4 border-t-[#0B3126]">
            <div>
              <div className="flex items-center justify-between">
                <div className="flex h-13 w-13 items-center justify-center rounded-2xl bg-emerald-50 text-[#0F5132] p-3">
                  <ShieldCheck className="h-7 w-7" />
                </div>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
                  Dairy Owner Portal
                </span>
              </div>
              <h2 className="mt-5 text-2xl font-extrabold text-slate-900">Admin Portal</h2>
              <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                Manage farmers, milk and payments — Daily collection entry, Fat/SNF rate chart import, 10-day settlements, and Sudha Dairy dispatch control.
              </p>
            </div>

            <div className="mt-7">
              <Link
                to="/admin/login?demo=1"
                aria-label="Login to Admin Portal with demo credentials"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B3126] py-3.5 text-sm font-extrabold text-white shadow-md transition hover:bg-[#0F5132]"
              >
                <LogIn className="h-4 w-4" />
                Use the demo credentials above — Login
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* Farmer Portal (Login + Register) */}
          <div className="premium-card-hover flex flex-col justify-between p-6 sm:p-8 border-t-4 border-t-emerald-500">
            <div>
              <div className="flex items-center justify-between">
                <img
                  src="/images/farmer_avatar.jpg"
                  alt="Farmer Portal"
                  className="h-14 w-14 rounded-2xl object-cover ring-2 ring-emerald-100 animate-float"
                />
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                  Mobile-First Portal
                </span>
              </div>
              <h2 className="mt-5 text-2xl font-extrabold text-slate-900">Farmer Portal</h2>
              <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                View milk records and payments — Daily litres, Fat/SNF, applied rate, payments, Hindi Voice Assistant, and due/advance balance.
              </p>
            </div>

            <div className="mt-7 grid gap-3 sm:grid-cols-2">
              <Link
                to="/farmer/login?demo=1"
                aria-label="Farmer Login"
                className="btn-emerald flex items-center justify-center gap-2 py-3.5 text-sm"
              >
                <LogIn className="h-4 w-4" />
                Farmer Login
              </Link>
              <Link
                to="/register"
                aria-label="Farmer Register"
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
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {[
            { icon: Milk, title: 'Fat + SNF Pricing', desc: 'Exact chart lookup, zero manual calculation errors', color: 'text-emerald-700 bg-emerald-50' },
            { icon: IndianRupee, title: '10-Day Settlements', desc: 'Partial payouts, automatic advance & running ledger', color: 'text-amber-700 bg-amber-50' },
            { icon: Truck, title: 'Sudha Dispatch', desc: 'Morning/Evening quantity comparison & mismatch alerts', color: 'text-teal-700 bg-teal-50' },
            { icon: Users, title: 'OTP Account Linking', desc: 'Verified mobile OTP + strict farmer data isolation', color: 'text-blue-700 bg-blue-50' },
          ].map((f) => (
            <div key={f.title} className="premium-card-hover p-4 sm:p-5">
              <div className={`inline-flex rounded-xl p-2.5 ${f.color}`}>
                <f.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-3 text-xs sm:text-sm font-extrabold text-slate-900">{f.title}</h3>
              <p className="mt-1 text-[11px] sm:text-xs text-slate-500 leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Mobile-First Dark Emerald Footer */}
      <footer className="mt-auto relative overflow-hidden bg-gradient-to-b from-[#07261D] to-[#041712] text-white">
        <div className="h-1 w-full bg-gradient-to-r from-emerald-500 via-teal-400 to-amber-400" />

        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
          <div className="grid gap-5 md:grid-cols-12">
            {/* Brand Card */}
            <div className="md:col-span-4 rounded-2xl bg-white/5 border border-white/10 p-5 backdrop-blur-sm">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500 text-white">
                  <Droplets className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-base font-extrabold tracking-tight">SMART DAIRY</div>
                  <div className="text-[11px] font-semibold text-emerald-300">
                    Lohra, Harnaut · Pilot build
                  </div>
                </div>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-emerald-100/75">
                Pilot build — scalable to any collection center. Replaces a paper milk register with digital Fat/SNF pricing and 10-day settlements.
              </p>
              <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-[11px] font-bold text-emerald-300 border border-emerald-400/20">
                <MapPin className="h-3.5 w-3.5" /> Lohra, Harnaut
              </div>
            </div>

            {/* Center Timings Card */}
            <div className="md:col-span-4 rounded-2xl bg-white/5 border border-white/10 p-5 backdrop-blur-sm space-y-3">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-emerald-300">
                <Clock className="h-4 w-4" /> Collection Timings
              </div>
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="rounded-xl bg-white/5 p-3 border border-white/10">
                  <div className="flex items-center gap-1.5 font-bold text-amber-300">
                    <Sun className="h-3.5 w-3.5" /> Morning
                  </div>
                  <div className="mt-1 font-extrabold text-white">6:00 – 9:30 AM</div>
                </div>
                <div className="rounded-xl bg-white/5 p-3 border border-white/10">
                  <div className="flex items-center gap-1.5 font-bold text-sky-300">
                    <Moon className="h-3.5 w-3.5" /> Evening
                  </div>
                  <div className="mt-1 font-extrabold text-white">5:30 – 8:30 PM</div>
                </div>
              </div>
            </div>

            {/* Contact Card */}
            <div className="md:col-span-4 rounded-2xl bg-gradient-to-br from-emerald-500/20 to-teal-500/10 border border-emerald-400/30 p-5 flex flex-col justify-between space-y-3">
              <div>
                <div className="text-xs font-extrabold uppercase tracking-wider text-emerald-300">
                  Project Author &amp; Contact
                </div>
                <div className="mt-1.5 text-base font-extrabold text-white">Aakash Kumar</div>
                <p className="mt-1 text-xs text-emerald-100/80">
                  Pilot contact for Smart Dairy setup &amp; demo queries:
                </p>
              </div>
              <a
                href="tel:+918217602336"
                aria-label="Call Aakash Kumar"
                className="flex items-center justify-center gap-2 rounded-xl bg-white py-3 text-sm font-extrabold text-[#06221A] shadow-md transition hover:bg-emerald-50"
              >
                <PhoneCall className="h-4 w-4 text-emerald-700" />
                +91 8217602336
              </a>
            </div>
          </div>

          {/* Requested Recruiter Footer Line */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 border-t border-white/10 pt-5 text-center text-xs text-emerald-100/80">
            <span>Built by <strong>Aakash Kumar</strong></span>
            <span>·</span>
            <a
              href="https://github.com/aakashkdev"
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-emerald-300 hover:text-white underline"
            >
              github.com/aakashkdev
            </a>
            <span>·</span>
            <a
              href="https://linkedin.com/in/aakashkdev"
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-emerald-300 hover:text-white underline"
            >
              linkedin.com/in/aakashkdev
            </a>
            <span>·</span>
            <a
              href="https://smart-dairy-do5t.onrender.com"
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-amber-300 hover:text-white underline"
            >
              Live demo
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
