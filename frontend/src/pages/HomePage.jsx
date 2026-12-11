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
} from 'lucide-react';

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#F3F7FC] flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-sky-500 text-white shadow-md shadow-blue-600/25">
              <Droplets className="h-6 w-6" />
            </div>
            <div>
              <div className="text-lg font-extrabold tracking-tight text-slate-900">SMART DAIRY</div>
              <div className="text-[11px] font-semibold text-blue-600">
                Digital Milk Collection & Farmer Management
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              to="/login?role=farmer"
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs sm:text-sm font-bold text-slate-700 hover:bg-slate-50"
            >
              Farmer Login
            </Link>
            <Link
              to="/login?role=admin"
              className="rounded-xl bg-[#0F2C59] px-3.5 py-2 text-xs sm:text-sm font-bold text-white shadow-sm hover:bg-blue-900"
            >
              Admin Login
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#091E3E] via-[#0F2C59] to-blue-700 shadow-elevated">
            <img
              src="/images/dairy_hero_cow.jpg"
              alt="Smart Dairy Management System"
              className="absolute inset-0 h-full w-full object-cover opacity-30 mix-blend-luminosity"
            />
            <div className="relative z-10 grid gap-8 p-7 sm:p-12 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-7 text-white space-y-4">
                <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1 text-xs font-bold text-sky-200 backdrop-blur-sm">
                  <Milk className="h-3.5 w-3.5" /> Welcome to Smart Dairy
                </span>
                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight">
                  Smart Dairy Management System
                </h1>
                <p className="text-base sm:text-lg text-sky-100 max-w-xl">
                  Digital Milk Collection & Farmer Management — Roz ka doodh, Fat/SNF rate chart, 10-day cycle payments aur Sudha Dairy dispatch ab ek hi jagah.
                </p>
              </div>

              <div className="lg:col-span-5 grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-white/10 p-4 text-white backdrop-blur-md border border-white/15">
                  <Milk className="h-6 w-6 text-sky-300" />
                  <div className="mt-2 text-sm font-extrabold">Fat + SNF Pricing</div>
                  <div className="text-xs text-sky-100/80">Accurate rate chart lookup</div>
                </div>
                <div className="rounded-2xl bg-white/10 p-4 text-white backdrop-blur-md border border-white/15">
                  <IndianRupee className="h-6 w-6 text-emerald-300" />
                  <div className="mt-2 text-sm font-extrabold">10-Day Ledger</div>
                  <div className="text-xs text-sky-100/80">Dues, partial & advance</div>
                </div>
                <div className="rounded-2xl bg-white/10 p-4 text-white backdrop-blur-md border border-white/15">
                  <ShieldCheck className="h-6 w-6 text-amber-300" />
                  <div className="mt-2 text-sm font-extrabold">OTP Account Link</div>
                  <div className="text-xs text-sky-100/80">Verified farmer portal</div>
                </div>
                <div className="rounded-2xl bg-white/10 p-4 text-white backdrop-blur-md border border-white/15">
                  <Users className="h-6 w-6 text-sky-200" />
                  <div className="mt-2 text-sm font-extrabold">Private Records</div>
                  <div className="text-xs text-sky-100/80">Each farmer sees own data</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Two Separate Portals: Admin Portal (Login Only) & Farmer Portal (Login + Register) */}
      <section className="mx-auto w-full max-w-6xl px-4 pb-10 sm:px-6">
        <div className="grid gap-6 md:grid-cols-2">
          {/* Admin Portal Card (Login Only) */}
          <div className="premium-card-hover flex flex-col justify-between p-7 sm:p-8 border-t-4 border-t-[#0F2C59]">
            <div>
              <div className="flex items-center justify-between">
                <div className="flex h-13 w-13 items-center justify-center rounded-2xl bg-slate-100 text-[#0F2C59]">
                  <ShieldCheck className="h-7 w-7" />
                </div>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
                  Dairy Owner Only
                </span>
              </div>
              <h2 className="mt-5 text-2xl font-extrabold text-slate-900">Admin Portal</h2>
              <p className="mt-1.5 text-sm text-slate-600">
                Manage farmers, milk and payments — Daily collection entry, Fat/SNF rate chart, 10-day settlements aur Sudha Dairy dispatch control.
              </p>
            </div>

            <div className="mt-7">
              <Link
                to="/login?role=admin"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0F2C59] py-3.5 text-sm font-extrabold text-white shadow-md transition hover:bg-blue-900"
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

          {/* Farmer Portal Card (Login + Register) */}
          <div className="premium-card-hover flex flex-col justify-between p-7 sm:p-8 border-t-4 border-t-blue-600">
            <div>
              <div className="flex items-center justify-between">
                <img
                  src="/images/farmer_avatar.jpg"
                  alt="Farmer Portal"
                  className="h-14 w-14 rounded-2xl object-cover ring-2 ring-blue-100"
                />
                <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">
                  Mobile-First Portal
                </span>
              </div>
              <h2 className="mt-5 text-2xl font-extrabold text-slate-900">Farmer Portal</h2>
              <p className="mt-1.5 text-sm text-slate-600">
                View milk records and payments — Apna roz ka doodh, Fat/SNF, applied rate, payments aur baaki/advance hisaab mobile par dekhein.
              </p>
            </div>

            <div className="mt-7 grid gap-3 sm:grid-cols-2">
              <Link
                to="/login?role=farmer"
                className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-sky-500 py-3.5 text-sm font-extrabold text-white shadow-md shadow-blue-600/25 transition hover:brightness-105"
              >
                <LogIn className="h-4 w-4" />
                Farmer Login
              </Link>
              <Link
                to="/register"
                className="flex items-center justify-center gap-2 rounded-xl border-2 border-blue-600 bg-blue-50/50 py-3.5 text-sm font-extrabold text-blue-700 transition hover:bg-blue-50"
              >
                <UserPlus className="h-4 w-4" />
                Farmer Register
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* About / Contact Information */}
      <footer className="mt-auto border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
          <div className="grid gap-6 md:grid-cols-3">
            <div>
              <div className="flex items-center gap-2 font-extrabold text-slate-900">
                <Droplets className="h-5 w-5 text-blue-600" />
                Smart Dairy Collection Center
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-500">
                Paper-register dairy hisaab ko ek simple, transparent aur secure digital system mein badalne ke liye banaya gaya hai.
              </p>
            </div>

            <div className="space-y-2 text-xs text-slate-600">
              <div className="font-bold uppercase tracking-wide text-slate-800">Center Timings</div>
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-blue-600" />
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
                <Phone className="h-4 w-4 text-blue-600" />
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
