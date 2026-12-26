import React from 'react';
import { Link } from 'react-router-dom';
import {
  Droplets,
  ShieldCheck,
  MapPin,
  Clock,
  ArrowRight,
  UserPlus,
  LogIn,
  Sun,
  Moon,
  PhoneCall,
  Mail,
  ExternalLink,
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
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#0F5132] to-emerald-500 text-white shadow-sm shrink-0">
              <Droplets className="h-5 w-5" />
            </div>
            <span className="text-base sm:text-lg font-extrabold tracking-tight whitespace-nowrap" style={{ color: 'var(--text)' }}>
              {t('appName')}
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5">
            <Link
              to="/farmer/login"
              aria-label={t('farmerLogin')}
              className="rounded-xl border px-2.5 sm:px-3.5 py-2 text-xs sm:text-sm font-bold transition hover:border-emerald-400 whitespace-nowrap"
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
              className="rounded-xl bg-[#0B3126] px-2.5 sm:px-3.5 py-2 text-xs sm:text-sm font-bold text-white shadow-sm transition hover:bg-[#0F5132] whitespace-nowrap"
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
        <div className="mb-4">
          <h2 className="text-lg sm:text-xl font-extrabold" style={{ color: 'var(--text)' }}>
            {t('productPreview')}
          </h2>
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

      {/* Two Separate Portals (Compact) */}
      <section className="mx-auto w-full max-w-6xl px-4 pb-10 sm:px-6">
        <div className="grid gap-5 md:grid-cols-2">
          {/* Admin Portal */}
          <div className="card-3d flex flex-col justify-between p-5 sm:p-6 border-t-4 border-t-[#0B3126]">
            <div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="card-3d-icon flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-[#0F5132] p-2">
                    <ShieldCheck className="h-5 w-5" />
                  </div>
                  <h2 className="text-lg sm:text-xl font-extrabold" style={{ color: 'var(--text)' }}>
                    {t('adminPortal')}
                  </h2>
                </div>
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                  {t('dairyOwnerBadge')}
                </span>
              </div>
              <p className="mt-2.5 text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                {t('adminPortalDesc')}
              </p>
            </div>

            <div className="mt-4">
              <Link
                to="/admin/login?demo=1"
                aria-label={t('adminLogin')}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B3126] py-2.5 px-4 text-sm font-extrabold text-white shadow-sm transition hover:bg-[#0F5132]"
              >
                <LogIn className="h-4 w-4 shrink-0" />
                {t('adminLogin')}
                <ArrowRight className="h-4 w-4 shrink-0" />
              </Link>
            </div>
          </div>

          {/* Farmer Portal */}
          <div className="card-3d flex flex-col justify-between p-5 sm:p-6 border-t-4 border-t-emerald-500">
            <div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <img
                    src="/images/farmer_avatar.jpg"
                    alt={t('farmerPortal')}
                    className="card-3d-icon h-10 w-10 rounded-xl object-cover ring-2 ring-emerald-100"
                  />
                  <h2 className="text-lg sm:text-xl font-extrabold" style={{ color: 'var(--text)' }}>
                    {t('farmerPortal')}
                  </h2>
                </div>
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                  {t('mobileFirstBadge')}
                </span>
              </div>
              <p className="mt-2.5 text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                {t('farmerPortalDesc')}
              </p>
            </div>

            <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
              <Link
                to="/farmer/login?demo=1"
                aria-label={t('farmerLogin')}
                className="btn-emerald flex items-center justify-center gap-2 py-2.5 px-4 text-sm"
              >
                <LogIn className="h-4 w-4 shrink-0" />
                {t('farmerLogin')}
              </Link>
              <Link
                to="/register"
                aria-label={t('farmerRegister')}
                className="flex items-center justify-center gap-2 rounded-xl border-2 border-emerald-600 bg-emerald-50/50 py-2.5 px-4 text-sm font-extrabold text-emerald-800 transition hover:bg-emerald-50"
              >
                <UserPlus className="h-4 w-4 shrink-0" />
                {t('farmerRegister')}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Compact Contact Strip */}
      <section className="mx-auto w-full max-w-6xl px-4 pb-10 sm:px-6">
        <div className="card-3d px-5 py-4 sm:px-6 sm:py-5 md:max-h-[120px] flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="space-y-1">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-emerald-700">
              {t('contact')}
            </h2>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm font-bold" style={{ color: 'var(--text)' }}>
              <span>Aakash Kumar</span>
              <span className="opacity-40">·</span>
              <a href="tel:+918217602336" className="inline-flex items-center gap-1 hover:text-emerald-600 transition">
                <PhoneCall className="h-3.5 w-3.5 text-emerald-600" /> +91 8217602336
              </a>
            </div>
            <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
              <a href="mailto:aakashk.dev@gmail.com" className="inline-flex items-center gap-1.5 hover:text-emerald-600 transition">
                <Mail className="h-3.5 w-3.5 text-emerald-600" /> aakashk.dev@gmail.com
              </a>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href="https://github.com/aakashkdev"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition hover:border-emerald-400"
              style={{ backgroundColor: 'var(--surface-2)', borderColor: 'var(--border)', color: 'var(--text)' }}
            >
              GitHub <ExternalLink className="h-3 w-3 opacity-70" />
            </a>
            <a
              href="https://linkedin.com/in/aakashkdev"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition hover:border-emerald-400"
              style={{ backgroundColor: 'var(--surface-2)', borderColor: 'var(--border)', color: 'var(--text)' }}
            >
              LinkedIn <ExternalLink className="h-3 w-3 opacity-70" />
            </a>
            <a
              href="https://smart-dairy-do5t.onrender.com"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B3126] px-3 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#0F5132]"
            >
              Live Demo <ExternalLink className="h-3 w-3 opacity-80" />
            </a>
          </div>
        </div>
      </section>

      {/* Dark Forest-Emerald Footer */}
      <footer className="mt-auto bg-gradient-to-b from-[#07261D] to-[#041712] text-white">
        <div className="h-1 w-full bg-gradient-to-r from-emerald-400 via-teal-400 to-amber-400" />
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
          <div className="grid gap-5 md:grid-cols-12">
            {/* Brand Card */}
            <div className="md:col-span-7 rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur-sm space-y-2">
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
            <div className="md:col-span-5 rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur-sm space-y-2 text-xs">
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
          </div>

          <div className="mt-6 flex flex-col items-center justify-between gap-2 border-t border-white/10 pt-5 text-center text-xs text-emerald-100/75 sm:flex-row">
            <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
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
            <div className="text-emerald-100/60">© 2026 Smart Dairy</div>
          </div>
        </div>
      </footer>
    </div>
  );
}
