import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Droplets,
  User,
  Lock,
  Milk,
  IndianRupee,
  ShieldCheck,
  AlertCircle,
  ArrowRight,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { loginAdmin, loginFarmer } = useAuth();
  const navigate = useNavigate();

  const [tab, setTab] = useState('farmer');
  const [farmerCode, setFarmerCode] = useState('');
  const [pin, setPin] = useState('');
  const [username, setUsername] = useState('ADMIN');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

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
    <div className="relative min-h-screen overflow-hidden bg-gradient-to-br from-sky-100 via-[#EBF4FF] to-blue-100 flex flex-col justify-center py-8 px-4">
      {/* Subtle decorative sky glow */}
      <div className="pointer-events-none absolute -top-24 -left-24 h-96 w-96 rounded-full bg-sky-300/30 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 h-96 w-96 rounded-full bg-blue-400/20 blur-3xl" />

      <div className="relative mx-auto w-full max-w-5xl">
        {/* Main Hero Card matching Mockup */}
        <div className="grid overflow-hidden rounded-3xl bg-white shadow-elevated border border-white/80 lg:grid-cols-12">
          {/* Left Scenic Dairy Pasture Panel */}
          <div className="relative min-h-[280px] lg:min-h-[520px] lg:col-span-7 overflow-hidden">
            <img
              src="/images/dairy_hero_cow.jpg"
              alt="Smart Dairy Farm"
              className="absolute inset-0 h-full w-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-sky-900/55 via-sky-900/15 to-[#0F2C59]/85" />

            <div className="relative z-10 flex h-full flex-col justify-between p-6 sm:p-9 text-white">
              {/* Brand header */}
              <div className="flex items-center gap-3.5">
                <div className="flex h-13 w-13 items-center justify-center rounded-2xl bg-white/95 text-blue-600 shadow-lg">
                  <Droplets className="h-7 w-7" />
                </div>
                <div>
                  <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight drop-shadow-sm">
                    Smart Dairy
                  </h1>
                  <p className="text-xs sm:text-sm font-semibold text-sky-100">
                    Apka Dairy, Apka Hisaab
                  </p>
                </div>
              </div>

              {/* Bottom caption + demo card */}
              <div className="space-y-4 pt-12">
                <div className="max-w-md">
                  <h2 className="text-xl sm:text-2xl font-extrabold leading-snug drop-shadow-sm">
                    Roz ka doodh, Fat/SNF rate aur 10-day payment hisaab — bilkul saaf aur aasaan.
                  </h2>
                </div>

                <div className="inline-block rounded-2xl border border-white/25 bg-slate-900/45 px-4 py-3 text-xs backdrop-blur-md">
                  <div className="font-bold text-sky-200 mb-1">Demo Accounts (Ready to Test):</div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-white/95">
                    <span>
                      Farmer: <strong className="font-mono text-sky-200">F012</strong> / PIN:{' '}
                      <strong className="font-mono text-sky-200">1234</strong>
                    </span>
                    <span>
                      New PIN Test: <strong className="font-mono text-amber-200">F002</strong> /{' '}
                      <strong className="font-mono text-amber-200">1234</strong>
                    </span>
                    <span>
                      Owner: <strong className="font-mono text-emerald-200">ADMIN</strong> /{' '}
                      <strong className="font-mono text-emerald-200">admin123</strong>
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Login Card */}
          <div className="p-6 sm:p-10 lg:col-span-5 flex flex-col justify-center bg-white">
            <div className="mb-6">
              <span className="inline-block rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">
                Secure Portal Access
              </span>
              <h2 className="mt-2.5 text-2xl font-extrabold text-slate-900">
                Login to Your Account
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Apna role chunein aur credentials enter karein
              </p>
            </div>

            {/* Segmented Switcher */}
            <div className="grid grid-cols-2 rounded-2xl bg-slate-100 p-1.5">
              <button
                type="button"
                onClick={() => {
                  setTab('farmer');
                  setError('');
                }}
                className={`rounded-xl py-2.5 text-sm font-bold transition-all ${
                  tab === 'farmer'
                    ? 'bg-gradient-to-r from-blue-600 to-sky-500 text-white shadow-md shadow-blue-600/25'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Farmer Login
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab('admin');
                  setError('');
                }}
                className={`rounded-xl py-2.5 text-sm font-bold transition-all ${
                  tab === 'admin'
                    ? 'bg-gradient-to-r from-blue-600 to-sky-500 text-white shadow-md shadow-blue-600/25'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Admin Login
              </button>
            </div>

            {error && (
              <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm font-semibold text-red-700">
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
                      <User className="absolute left-3.5 top-3.5 h-5 w-5 text-blue-500" />
                      <input
                        type="text"
                        required
                        value={farmerCode}
                        onChange={(e) => setFarmerCode(e.target.value.toUpperCase())}
                        placeholder="e.g. F012"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-base font-bold uppercase text-slate-900 transition focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-600">
                      Secret PIN (4–6 Digits)
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-3.5 h-5 w-5 text-blue-500" />
                      <input
                        type="password"
                        inputMode="numeric"
                        required
                        value={pin}
                        onChange={(e) => setPin(e.target.value)}
                        placeholder="Apna PIN daalein"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-base text-slate-900 transition focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10"
                      />
                    </div>
                    <p className="mt-1.5 text-xs text-slate-500">
                      PIN bhool jaane par Dairy Owner se reset karwayein.
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-600">
                      Admin Username
                    </label>
                    <div className="relative">
                      <User className="absolute left-3.5 top-3.5 h-5 w-5 text-blue-500" />
                      <input
                        type="text"
                        required
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="ADMIN"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-base font-bold text-slate-900 transition focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-600">
                      Password
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-3.5 h-5 w-5 text-blue-500" />
                      <input
                        type="password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Admin password daalein"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-base text-slate-900 transition focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10"
                      />
                    </div>
                  </div>
                </>
              )}

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-sky-500 py-3.5 text-base font-extrabold text-white shadow-lg shadow-blue-600/30 transition hover:brightness-105 active:scale-[0.99] disabled:opacity-60"
              >
                {loading ? 'Logging in...' : 'Login'}
                {!loading && <ArrowRight className="h-5 w-5" />}
              </button>
            </form>
          </div>
        </div>

        {/* Bottom 3 Feature Strip matching Mockup */}
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <div className="flex items-center gap-3.5 rounded-2xl bg-white/90 px-5 py-4 shadow-card border border-white backdrop-blur-sm">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <Milk className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-extrabold text-slate-900">Daily Milk Details</div>
              <div className="text-xs text-slate-500">Morning & Evening Fat/SNF slip</div>
            </div>
          </div>

          <div className="flex items-center gap-3.5 rounded-2xl bg-white/90 px-5 py-4 shadow-card border border-white backdrop-blur-sm">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <IndianRupee className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-extrabold text-slate-900">Payment History</div>
              <div className="text-xs text-slate-500">10-day cycle & live ledger balance</div>
            </div>
          </div>

          <div className="flex items-center gap-3.5 rounded-2xl bg-white/90 px-5 py-4 shadow-card border border-white backdrop-blur-sm">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-extrabold text-slate-900">Easy Access</div>
              <div className="text-xs text-slate-500">Simple mobile-first PIN security</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
