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
import ThemeToggle from '../components/ThemeToggle';
import LanguageToggle from '../components/LanguageToggle';
import { useLanguage } from '../context/LanguageContext';

export default function HomePage() {
  const { t } = useLanguage();
  return (
    <div
      className="min-h-screen flex flex-col"
      style={{ backgroundColor: 'var(--bg)', color: 'var(--text)' }}
    >
      {/* Clean Sticky Navbar */}
      <header
        className="sticky top-0 z-30 border-b backdrop-blur-md"
        style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#0F5132] to-emerald-500 text-white shadow-sm">
              <Droplets className="h-5 w-5" />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-lg font-extrabold tracking-tight" style={{ color: 'var(--text)' }}>
                {t('appName')}
              </span>
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-800 border border-amber-200">
                {t('demo')}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              to="/farmer/login"
              aria-label={t('farmerLogin')}
              className="rounded-xl border px-3 py-2 text-xs sm:text-sm font-bold transition hover:border-emerald-400 whitespace-nowrap"
              style={{
                backgroundColor: 'var(--surface-2)',
                borderColor: 'var(--border)',
                color: 'var(--text)',
              }}
            >
              {t('farmerLogin')}
            </Link>
            <Link
              to="/admin/login"
              aria-label={t('adminLogin')}
              className="rounded-xl bg-[#0B3126] px-3.5 py-2 text-xs sm:text-sm font-bold text-white shadow-sm transition hover:bg-[#0F5132] whitespace-nowrap"
            >
              {t('adminLogin')}
            </Link>
            <LanguageToggle />
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* Clean Hero + Try Demo */}
      <section className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#06221A] via-[#0D382B] to-[#08222B] p-6 sm:p-10 text-white shadow-elevated">
          <div className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-emerald-400/15 blur-3xl" />

          <div className="relative z-10 grid gap-8 lg:grid-cols-12 lg:items-center">
            {/* Left: Clear Value Proposition */}
            <div className="lg:col-span-6 space-y-4">
              <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-xs font-bold text-emerald-200">
                {t('heroBadge')}
              </span>

              <h1 className="text-3xl sm:text-4xl lg:text-[44px] font-extrabold tracking-tight leading-[1.15] text-white">
                {t('heroTitle')}
              </h1>

              <p className="text-base sm:text-lg text-emerald-50/90 max-w-lg leading-relaxed">
                {t('heroSubtitle')}
              </p>

              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
                <MapPin className="h-3.5 w-3.5" />
                {t('heroLocation')}
              </div>
            </div>

            {/* Right: Crisp Try Demo Card */}
            <div className="lg:col-span-6">
              <div className="rounded-2xl border border-white/15 bg-slate-950/75 p-5 sm:p-6 backdrop-blur-md space-y-3.5">
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <span className="text-base font-extrabold text-white">{t('tryDemo')}</span>
                  <span className="rounded-full bg-amber-400/20 px-2.5 py-0.5 text-[11px] font-bold text-amber-200 border border-amber-300/30">
                    {t('demoData')}
                  </span>
                </div>

                {/* Admin Demo */}
                <div className="rounded-xl bg-white/5 p-3.5 border border-white/10 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="text-xs sm:text-sm space-y-0.5 min-w-0">
                    <div className="text-[11px] font-extrabold text-emerald-300 uppercase tracking-wider">{t('admin')}</div>
                    <div className="font-mono text-white break-all">
                      demo@smartdairy.com · <strong>Demo@1234</strong>
                    </div>
                  </div>
                  <Link
                    to="/admin/login?demo=1"
                    aria-label={t('loginAsAdmin')}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-emerald-400 transition shrink-0"
                  >
                    <LogIn className="h-3.5 w-3.5" /> {t('loginAsAdmin')}
                  </Link>
                </div>

                {/* Farmer Demo */}
                <div className="rounded-xl bg-white/5 p-3.5 border border-white/10 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="text-xs sm:text-sm space-y-0.5 min-w-0">
                    <div className="text-[11px] font-extrabold text-sky-300 uppercase tracking-wider">{t('farmerDemoOtp')}</div>
                    <div className="font-mono text-white">
                      9999999991 · OTP <strong>123456</strong>
                    </div>
                  </div>
                  <Link
                    to="/farmer/login?demo=1"
                    aria-label={t('loginAsFarmer')}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-xs font-extrabold text-[#06221A] shadow-sm hover:bg-emerald-50 transition shrink-0"
                  >
                    <LogIn className="h-3.5 w-3.5" /> {t('loginAsFarmer')}
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Product Preview (3 Clean Cards) */}
      <section className="mx-auto w-full max-w-6xl px-4 pb-8 sm:px-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg sm:text-xl font-extrabold" style={{ color: 'var(--text)' }}>
            {t('productPreview')}
          </h2>
          <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 border border-amber-200">
            {t('demoData')}
          </span>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {/* Preview 1: Admin Dashboard */}
          <div className="card-3d">
            <div className="bg-gradient-to-br from-[#06221A] to-[#0F4C3A] p-4 text-white">
              <div className="flex items-center justify-between text-xs text-emerald-200">
                <span className="flex items-center gap-1.5 font-bold">
                  <LayoutDashboard className="h-4 w-4" /> {t('adminDashboard')}
                </span>
                <span>AM / PM</span>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-lg bg-white/10 p-2.5">
                  <div className="text-[11px] text-emerald-200">{t('dailyMilk')}</div>
                  <div className="font-extrabold">{t('litresCurrency')}</div>
                </div>
                <div className="rounded-lg bg-white/10 p-2.5">
                  <div className="text-[11px] text-emerald-200">{t('dispatch')}</div>
                  <div className="font-extrabold">{t('mismatchAlert')}</div>
                </div>
              </div>
            </div>
            <div className="p-4">
              <div className="text-sm font-extrabold" style={{ color: 'var(--text)' }}>
                {t('previewAdminTitle')}
              </div>
              <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                {t('previewAdminDesc')}
              </p>
            </div>
          </div>

          {/* Preview 2: Farmer Ledger */}
          <div className="card-3d">
            <div className="bg-gradient-to-br from-[#0B3126] to-emerald-700 p-4 text-white">
              <div className="flex items-center justify-between text-xs text-emerald-100">
                <span className="flex items-center gap-1.5 font-bold">
                  <BookOpen className="h-4 w-4" /> {t('farmerLedger')}
                </span>
                <span>{t('tenDayCycle')}</span>
              </div>
              <div className="mt-3 space-y-1.5 text-xs">
                <div className="flex justify-between rounded-lg bg-white/10 px-2.5 py-1.5">
                  <span>{t('milkCredit')}</span>
                  <span className="font-bold text-emerald-200">{t('plusCredit')}</span>
                </div>
                <div className="flex justify-between rounded-lg bg-white/10 px-2.5 py-1.5">
                  <span>{t('partialPayout')}</span>
                  <span className="font-bold text-amber-200">{t('minusCashUpi')}</span>
                </div>
              </div>
            </div>
            <div className="p-4">
              <div className="text-sm font-extrabold" style={{ color: 'var(--text)' }}>
                {t('previewLedgerTitle')}
              </div>
              <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                {t('previewLedgerDesc')}
              </p>
            </div>
          </div>

          {/* Preview 3: Fat / SNF Rate Chart */}
          <div className="card-3d">
            <div className="bg-gradient-to-br from-slate-900 to-[#0B3126] p-4 text-white">
              <div className="flex items-center justify-between text-xs text-emerald-200">
                <span className="flex items-center gap-1.5 font-bold">
                  <SlidersHorizontal className="h-4 w-4" /> {t('fatSnfChart')}
                </span>
                <span>{t('versioned')}</span>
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
              <div className="text-sm font-extrabold" style={{ color: 'var(--text)' }}>
                {t('previewChartTitle')}
              </div>
              <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                {t('previewChartDesc')}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Two Separate Portals */}
      <section className="mx-auto w-full max-w-6xl px-4 pb-8 sm:px-6">
        <div className="grid gap-6 md:grid-cols-2">
          {/* Admin Portal */}
          <div className="card-3d flex flex-col justify-between p-6 sm:p-7 border-t-4 border-t-[#0B3126]">
            <div>
              <div className="flex items-center justify-between">
                <div className="card-3d-icon flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-[#0F5132] p-2.5">
                  <ShieldCheck className="h-6 w-6" />
                </div>
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">
                  {t('dairyOwnerBadge')}
                </span>
              </div>
              <h2 className="mt-4 text-xl sm:text-2xl font-extrabold" style={{ color: 'var(--text)' }}>
                {t('adminPortal')}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                {t('adminPortalDesc')}
              </p>
            </div>

            <div className="mt-6">
              <Link
                to="/admin/login?demo=1"
                aria-label={t('adminLogin')}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B3126] py-3 px-4 text-sm font-extrabold text-white shadow-sm transition hover:bg-[#0F5132]"
              >
                <LogIn className="h-4 w-4 shrink-0" />
                {t('adminLogin')}
                <ArrowRight className="h-4 w-4 shrink-0" />
              </Link>
            </div>
          </div>

          {/* Farmer Portal */}
          <div className="card-3d flex flex-col justify-between p-6 sm:p-7 border-t-4 border-t-emerald-500">
            <div>
              <div className="flex items-center justify-between">
                <img
                  src="/images/farmer_avatar.jpg"
                  alt={t('farmerPortal')}
                  className="card-3d-icon h-12 w-12 rounded-2xl object-cover ring-2 ring-emerald-100"
                />
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">
                  {t('mobileFirstBadge')}
                </span>
              </div>
              <h2 className="mt-4 text-xl sm:text-2xl font-extrabold" style={{ color: 'var(--text)' }}>
                {t('farmerPortal')}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                {t('farmerPortalDesc')}
              </p>
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <Link
                to="/farmer/login?demo=1"
                aria-label={t('farmerLogin')}
                className="btn-emerald flex items-center justify-center gap-2 py-3 px-4 text-sm"
              >
                <LogIn className="h-4 w-4 shrink-0" />
                {t('farmerLogin')}
              </Link>
              <Link
                to="/register"
                aria-label={t('farmerRegister')}
                className="flex items-center justify-center gap-2 rounded-xl border-2 border-emerald-600 bg-emerald-50/50 py-3 px-4 text-sm font-extrabold text-emerald-800 transition hover:bg-emerald-50"
              >
                <UserPlus className="h-4 w-4 shrink-0" />
                {t('farmerRegister')}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Key Features Strip */}
      <section className="mx-auto w-full max-w-6xl px-4 pb-10 sm:px-6">
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {[
            { icon: Milk, titleKey: 'featPricingTitle', descKey: 'featPricingDesc', color: 'text-emerald-700 bg-emerald-50' },
            { icon: IndianRupee, titleKey: 'featSettlementTitle', descKey: 'featSettlementDesc', color: 'text-amber-700 bg-amber-50' },
            { icon: Truck, titleKey: 'featDispatchTitle', descKey: 'featDispatchDesc', color: 'text-teal-700 bg-teal-50' },
            { icon: Users, titleKey: 'featOtpTitle', descKey: 'featOtpDesc', color: 'text-blue-700 bg-blue-50' },
          ].map((f) => (
            <div key={f.titleKey} className="card-3d p-4 sm:p-5">
              <div className={`card-3d-icon inline-flex rounded-xl p-2.5 ${f.color}`}>
                <f.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-3 text-sm font-extrabold" style={{ color: 'var(--text)' }}>
                {t(f.titleKey)}
              </h3>
              <p className="mt-0.5 text-xs" style={{ color: 'var(--text-muted)' }}>
                {t(f.descKey)}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Dark Forest-Emerald Footer */}
      <footer className="mt-auto bg-gradient-to-b from-[#07261D] to-[#041712] text-white">
        <div className="h-1 w-full bg-gradient-to-r from-emerald-400 via-teal-400 to-amber-400" />
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <div className="grid gap-5 md:grid-cols-12">
            {/* Brand Card */}
            <div className="md:col-span-4 rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur-sm space-y-2.5">
              <div className="flex items-center gap-2.5 font-extrabold text-white tracking-tight">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/30">
                  <Droplets className="h-4 w-4" />
                </span>
                {t('appName')}
              </div>
              <p className="text-xs leading-relaxed text-emerald-100/80">
                {t('footerTagline')}
              </p>
            </div>

            {/* Center Timings Card */}
            <div className="md:col-span-4 rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur-sm space-y-2.5 text-xs">
              <div className="flex items-center gap-2 font-extrabold uppercase tracking-wider text-emerald-300">
                <Clock className="h-4 w-4" /> {t('collectionTimings')}
              </div>
              <div className="flex items-center gap-2 text-emerald-50">
                <Sun className="h-3.5 w-3.5 text-amber-300" />
                <span>{t('morningTiming')}</span>
              </div>
              <div className="flex items-center gap-2 text-emerald-50">
                <Moon className="h-3.5 w-3.5 text-sky-300" />
                <span>{t('eveningTiming')}</span>
              </div>
            </div>

            {/* Contact Card */}
            <div className="md:col-span-4 rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur-sm space-y-2.5 text-xs">
              <div className="font-extrabold uppercase tracking-wider text-emerald-300">
                {t('projectAuthorContact')}
              </div>
              <div className="font-semibold text-white">Aakash Kumar</div>
              <a
                href="tel:+918217602336"
                aria-label="Call Aakash Kumar"
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-500/20 px-3 py-1.5 font-bold text-emerald-200 ring-1 ring-emerald-400/30 transition hover:bg-emerald-500/30"
              >
                <PhoneCall className="h-3.5 w-3.5" /> +91 8217602336
              </a>
            </div>
          </div>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 border-t border-white/10 pt-5 text-center text-xs text-emerald-100/75">
            <span>{t('builtBy')} <strong className="text-white">Aakash Kumar</strong></span>
            <span>·</span>
            <a
              href="https://github.com/aakashkdev"
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-emerald-300 hover:text-emerald-200 hover:underline"
            >
              github.com/aakashkdev
            </a>
            <span>·</span>
            <a
              href="https://linkedin.com/in/aakashkdev"
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-emerald-300 hover:text-emerald-200 hover:underline"
            >
              linkedin.com/in/aakashkdev
            </a>
            <span>·</span>
            <a
              href="https://smart-dairy-do5t.onrender.com"
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-emerald-300 hover:text-emerald-200 hover:underline"
            >
              {t('liveDemo')}
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
