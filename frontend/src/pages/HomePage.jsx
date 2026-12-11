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
  Sun,
  Moon,
  PhoneCall,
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
              <div className="text-lg font-extrabold tracking-tight text-slate-900">SMART DAIRY</div>
              <div className="text-[11px] font-semibold text-emerald-700">
                Digital Milk Collection &amp; Farmer Management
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

      {/* Next-Gen Hero Section with Rotating Orbital Visuals */}
      <section className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#06221A] via-[#0D382B] to-[#08222B] p-6 sm:p-11 text-white shadow-elevated">
          {/* Ambient Rotating Rings */}
          <div className="pointer-events-none absolute -top-28 -right-28 h-96 w-96 rounded-full border border-emerald-400/15 animate-spin-slow" />
          <div className="pointer-events-none absolute -top-16 -right-16 h-72 w-72 rounded-full border border-dashed border-teal-300/20 animate-spin-reverse" />
          <div className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-emerald-400/15 blur-3xl" />

          <div className="relative z-10 grid gap-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7 space-y-5">
              <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-4 py-1.5 text-xs font-bold tracking-wide text-emerald-200">
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-ping" />
                SMART DAIRY PLATFORM • LOHRA, HARNAUT
              </span>

              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-[1.15]">
                Smart Dairy Management System
              </h1>

              <p className="text-sm sm:text-lg text-emerald-100/85 max-w-xl leading-relaxed">
                Digital Milk Collection &amp; Farmer Management — Roz ka doodh, Fat/SNF rate calculation, 10-day settlements, Hindi Voice Assistant aur Sudha Dairy dispatch ek modern platform par.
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

            {/* Embedded Sleek Dark SaaS Preview Card with Floating Orbital Emblem */}
            <div className="lg:col-span-5">
              <div className="relative rounded-2xl border border-white/15 bg-slate-950/65 p-5 backdrop-blur-md shadow-2xl space-y-4">
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <div className="flex items-center gap-3">
                    <div className="relative flex h-11 w-11 items-center justify-center">
                      <span className="absolute inset-0 rounded-full border-2 border-dashed border-emerald-400/50 animate-spin-slow" />
                      <img
                        src="/images/milk_can_icon.jpg"
                        alt="Smart Dairy"
                        className="h-9 w-9 rounded-full object-cover animate-float"
                      />
                    </div>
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
                    <div className="text-[11px] text-emerald-400">Auto Excel / PDF / OCR</div>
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
          <div className="premium-card-hover flex flex-col justify-between p-6 sm:p-8 border-t-4 border-t-[#0B3126]">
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
                Manage farmers, milk and payments — Daily collection entry, Fat/SNF rate chart import, 10-day settlements aur Sudha Dairy dispatch control.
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
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {[
            { icon: Milk, title: 'Fat + SNF Accuracy', desc: 'Exact chart lookup, zero manual calculation errors', color: 'text-emerald-700 bg-emerald-50' },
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

      {/* Mobile-First Premium Dark Emerald Footer */}
      <footer className="mt-auto relative overflow-hidden bg-gradient-to-b from-[#07261D] to-[#041712] text-white">
        <div className="h-1 w-full bg-gradient-to-r from-emerald-500 via-teal-400 to-amber-400" />

        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
          <div className="grid gap-5 md:grid-cols-12">
            {/* Brand Card */}
            <div className="md:col-span-4 rounded-2xl bg-white/5 border border-white/10 p-5 backdrop-blur-sm">
              <div className="flex items-center gap-3">
                <div className="relative flex h-11 w-11 items-center justify-center">
                  <span className="absolute inset-0 rounded-full border border-dashed border-emerald-400/50 animate-spin-slow" />
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500 text-white">
                    <Droplets className="h-5 w-5" />
                  </div>
                </div>
                <div>
                  <div className="text-base font-extrabold tracking-tight">SMART DAIRY</div>
                  <div className="text-[11px] font-semibold text-emerald-300">Lohra, Harnaut Center</div>
                </div>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-emerald-100/75">
                Paper-register dairy hisaab ko ek simple, transparent aur secure digital system mein badalne ke liye banaya gaya hai.
              </p>
              <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-[11px] font-bold text-emerald-300 border border-emerald-400/20">
                <MapPin className="h-3.5 w-3.5" /> Lohra, Harnaut (Nalanda)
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
              <div className="flex items-center justify-between pt-1 text-xs text-emerald-100/80">
                <span>Quick Links:</span>
                <div className="flex gap-3 font-bold text-emerald-300">
                  <Link to="/login?role=farmer" className="hover:text-white">Farmer Login</Link>
                  <Link to="/register" className="hover:text-white">Register</Link>
                </div>
              </div>
            </div>

            {/* Tap-to-Call Owner Helpdesk Card (Mobile-friendly) */}
            <div className="md:col-span-4 rounded-2xl bg-gradient-to-br from-emerald-500/20 to-teal-500/10 border border-emerald-400/30 p-5 flex flex-col justify-between space-y-3">
              <div>
                <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-emerald-300">
                  <Sparkles className="h-4 w-4" /> Dairy Owner Helpdesk
                </div>
                <div className="mt-2 text-base font-extrabold text-white">Aakash Kumar</div>
                <p className="mt-1 text-xs text-emerald-100/80">
                  Mobile number register karne ya PIN reset karwane ke liye call karein:
                </p>
              </div>
              <a
                href="tel:+918217602336"
                className="flex items-center justify-center gap-2 rounded-xl bg-white py-3 text-sm font-extrabold text-[#06221A] shadow-md transition hover:bg-emerald-50 active:scale-[0.98]"
              >
                <PhoneCall className="h-4 w-4 text-emerald-700" />
                Call +91 8217602336
              </a>
            </div>
          </div>

          <div className="mt-6 flex flex-col items-center justify-between gap-2 border-t border-white/10 pt-5 text-center text-[11px] text-emerald-200/60 sm:flex-row">
            <span>© {new Date().getFullYear()} Smart Dairy • Lohra, Harnaut</span>
            <span>Digital Milk Collection &amp; Farmer Management System</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
