import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Droplets,
  User,
  Lock,
  AlertCircle,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Eye,
  EyeOff,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import ThemeToggle from '../components/ThemeToggle';
import LanguageToggle from '../components/LanguageToggle';

export default function LoginPage({ defaultRole = null }) {
  const { loginAdmin, loginFarmer } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const initialRole =
    defaultRole || (searchParams.get('role') === 'admin' ? 'admin' : 'farmer');
  const isDemoPrefill = searchParams.get('demo') === '1';
  const resetSuccess = searchParams.get('reset') === 'success';

  const [tab, setTab] = useState(initialRole);
  const [farmerCode, setFarmerCode] = useState(
    isDemoPrefill && initialRole === 'farmer' ? '9999999991' : ''
  );
  const [pin, setPin] = useState(
    isDemoPrefill && initialRole === 'farmer' ? '123456' : ''
  );
  const [showPin, setShowPin] = useState(false);
  const [username, setUsername] = useState(
    isDemoPrefill && initialRole === 'admin' ? 'demo@smartdairy.com' : 'ADMIN'
  );
  const [password, setPassword] = useState(
    isDemoPrefill && initialRole === 'admin' ? 'Demo@1234' : ''
  );
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const fillDemo = (role) => {
    setError('');
    if (role === 'admin') {
      setTab('admin');
      setUsername('demo@smartdairy.com');
      setPassword('Demo@1234');
    } else {
      setTab('farmer');
      setFarmerCode('9999999991');
      setPin('123456');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (tab === 'farmer') {
        const user = await loginFarmer(farmerCode, pin);
        navigate(user.mustChangePin ? '/change-pin' : '/farmer');
      } else {
        await loginAdmin(username, password);
        navigate('/admin');
      }
    } catch (err) {
      setError(err.message || 'Login fail ho gaya.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-gradient-to-br from-[#06221A] via-[#0D382B] to-[#081F24] flex flex-col justify-center py-8 px-4">
      <div className="pointer-events-none absolute -top-24 -left-24 h-96 w-96 rounded-full bg-emerald-400/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 h-96 w-96 rounded-full bg-teal-400/15 blur-3xl" />

      <div className="relative mx-auto w-full max-w-5xl">
        <div className="mb-4 flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-200 hover:text-white transition"
          >
            <ArrowLeft className="h-4 w-4" /> {t('backToHome')}
          </Link>
          <div className="flex items-center gap-2">
            <LanguageToggle />
            <ThemeToggle />
          </div>
        </div>

        {/* Split-Screen SaaS Card matching Reference Image */}
        <div className="grid overflow-hidden rounded-3xl bg-white shadow-2xl border border-white/10 lg:grid-cols-12">
          {/* Left Deep Emerald Panel */}
          <div className="relative flex flex-col justify-between bg-gradient-to-br from-[#0E3F31] via-[#0B3126] to-[#082223] p-7 sm:p-10 text-white lg:col-span-6">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/25 bg-white/10 px-3.5 py-1 text-[11px] font-bold tracking-wider uppercase text-emerald-200">
                <Sparkles className="h-3 w-3" /> Smart Dairy Platform
              </span>

              <h1 className="mt-5 text-2xl sm:text-3xl font-extrabold leading-tight tracking-tight">
                Manage Dairy Collection with Real-Time Precision
              </h1>
              <p className="mt-3 text-sm text-emerald-100/80 leading-relaxed">
                Fat + SNF rate calculation, 10-day cycle payments, running farmer ledger, Sudha dispatch &amp; Hindi Voice Assistant — all in one place.
              </p>
            </div>

            {/* Embedded Dark App Preview Card */}
            <div className="mt-8 rounded-2xl border border-white/15 bg-slate-950/60 p-4 shadow-xl backdrop-blur-sm">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-2.5">
                  <img
                    src="/images/dairy_hero_cow.jpg"
                    alt="Smart Dairy"
                    className="h-9 w-12 rounded-lg object-cover"
                  />
                  <div>
                    <div className="text-xs font-extrabold text-white">Lohra, Harnaut Center</div>
                    <div className="text-[11px] text-emerald-300">Owner: Aakash Kumar</div>
                  </div>
                </div>
                <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
                  10-Day Cycle
                </span>
              </div>

              <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl bg-white/5 p-2.5 border border-white/10">
                  <div className="text-[10px] text-slate-400">Shifts</div>
                  <div className="text-xs font-extrabold text-white mt-0.5">AM / PM</div>
                </div>
                <div className="rounded-xl bg-white/5 p-2.5 border border-white/10">
                  <div className="text-[10px] text-slate-400">Rate Engine</div>
                  <div className="text-xs font-extrabold text-emerald-300 mt-0.5">Fat + SNF</div>
                </div>
                <div className="rounded-xl bg-white/5 p-2.5 border border-white/10">
                  <div className="text-[10px] text-slate-400">Voice AI</div>
                  <div className="flex items-center justify-center gap-1 text-xs font-extrabold text-amber-300 mt-0.5">
                    <Volume2 className="h-3 w-3" /> Hindi
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Crisp White Login Form */}
          <div className="p-7 sm:p-11 lg:col-span-6 flex flex-col justify-center bg-white">
            <div className="flex items-center gap-2.5 mb-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-[#0F5132]">
                <Droplets className="h-6 w-6" />
              </div>
              <span className="text-lg font-extrabold tracking-tight text-slate-900">{t('appTitle')}</span>
            </div>

            <h2 className="text-2xl font-extrabold text-slate-900">{t('loginToAccount')}</h2>
            <p className="mt-1 text-sm text-slate-500">
              {tab === 'admin'
                ? 'Admin Portal — Dairy Owner credentials daalein'
                : 'Farmer Portal — Apna Farmer Code aur PIN daalein'}
            </p>

            {/* Segmented Portal Switcher */}
            <div className="mt-5 grid grid-cols-2 rounded-2xl bg-slate-100 p-1.5">
              <button
                type="button"
                aria-label="Switch to Farmer Login"
                onClick={() => {
                  setTab('farmer');
                  setError('');
                }}
                className={`rounded-xl py-2.5 text-sm font-bold transition-all ${
                  tab === 'farmer'
                    ? 'bg-[#0F5132] text-white shadow-md'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t('farmerLogin')}
              </button>
              <button
                type="button"
                aria-label="Switch to Admin Login"
                onClick={() => {
                  setTab('admin');
                  setError('');
                }}
                className={`rounded-xl py-2.5 text-sm font-bold transition-all ${
                  tab === 'admin'
                    ? 'bg-[#0F5132] text-white shadow-md'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t('adminLogin')}
              </button>
            </div>

            {/* Quick Demo Fill Bar */}
            <div className="mt-3 flex items-center justify-between rounded-xl bg-emerald-50/70 border border-emerald-200 px-3 py-2 text-xs">
              <span className="font-semibold text-emerald-900">Recruiter Demo:</span>
              <button
                type="button"
                aria-label={tab === 'admin' ? 'Fill Admin demo credentials' : 'Fill Farmer demo credentials'}
                onClick={() => fillDemo(tab)}
                className="font-extrabold text-emerald-700 underline hover:text-emerald-900"
              >
                {tab === 'admin' ? 'Use demo@smartdairy.com' : 'Use 9999999991 / 123456'}
              </button>
            </div>

            {resetSuccess && tab === 'farmer' && !error && (
              <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-800">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                Naya PIN set ho gaya! Ab aap login kar sakte hain.
              </div>
            )}

            {error && (
              <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs sm:text-sm font-semibold text-red-700">
                <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              {tab === 'farmer' ? (
                <>
                  <div>
                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-600">
                      Farmer Code
                    </label>
                    <div className="relative">
                      <User className="absolute left-3.5 top-3.5 h-5 w-5 text-emerald-700" />
                      <input
                        type="text"
                        required
                        value={farmerCode}
                        onChange={(e) => setFarmerCode(e.target.value.toUpperCase())}
                        placeholder="e.g. F010"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-base font-bold uppercase text-slate-900 transition focus:border-emerald-600 focus:bg-white focus:outline-none focus:ring-4 focus:ring-emerald-600/10"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label className="block text-xs font-bold uppercase tracking-wide text-slate-600">
                        Secret PIN (4–6 Digits)
                      </label>
                      <Link
                        to="/forgot-pin"
                        className="text-xs font-bold text-emerald-700 hover:underline"
                      >
                        Forgot PIN?
                      </Link>
                    </div>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-3.5 h-5 w-5 text-emerald-700" />
                      <input
                        type={showPin ? 'text' : 'password'}
                        inputMode="numeric"
                        required
                        value={pin}
                        onChange={(e) => setPin(e.target.value)}
                        placeholder="Apna PIN daalein"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-12 text-base text-slate-900 transition focus:border-emerald-600 focus:bg-white focus:outline-none focus:ring-4 focus:ring-emerald-600/10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPin((v) => !v)}
                        aria-label={showPin ? 'Hide PIN' : 'Show PIN'}
                        className="absolute right-3 top-3 rounded-lg p-1 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700"
                      >
                        {showPin ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-600">
                      Admin Username
                    </label>
                    <div className="relative">
                      <User className="absolute left-3.5 top-3.5 h-5 w-5 text-emerald-700" />
                      <input
                        type="text"
                        required
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="ADMIN"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-base font-bold text-slate-900 transition focus:border-emerald-600 focus:bg-white focus:outline-none focus:ring-4 focus:ring-emerald-600/10"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-600">
                      Password
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-3.5 h-5 w-5 text-emerald-700" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Admin password daalein"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-12 text-base text-slate-900 transition focus:border-emerald-600 focus:bg-white focus:outline-none focus:ring-4 focus:ring-emerald-600/10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-3 top-3 rounded-lg p-1 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700"
                      >
                        {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                      </button>
                    </div>
                  </div>
                </>
              )}

              <button
                type="submit"
                disabled={loading}
                className="btn-emerald flex w-full items-center justify-center gap-2 py-3.5 text-base"
              >
                {loading ? 'Logging in...' : 'Login'}
                {!loading && <ArrowRight className="h-5 w-5" />}
              </button>
            </form>

            {tab === 'farmer' && (
              <div className="mt-5 border-t border-slate-100 pt-4 text-center text-xs text-slate-600">
                Pehli baar account link kar rahe hain?{' '}
                <Link to="/register" className="font-extrabold text-emerald-700 hover:underline">
                  Register new account (OTP)
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
