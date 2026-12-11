import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  KeyRound,
  User,
  Phone,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  ArrowLeft,
  RefreshCw,
  Eye,
  EyeOff,
} from 'lucide-react';
import { apiRequest } from '../api/client';

export default function FarmerForgotPinPage() {
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [farmerCode, setFarmerCode] = useState('');
  const [mobile, setMobile] = useState('');

  const [challengeId, setChallengeId] = useState('');
  const [maskedMobile, setMaskedMobile] = useState('');
  const [demoOtp, setDemoOtp] = useState('');
  const [otp, setOtp] = useState('');
  const [resendTimer, setResendTimer] = useState(0);

  const [resetToken, setResetToken] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [showPin, setShowPin] = useState(false);

  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (resendTimer <= 0) return undefined;
    const t = setTimeout(() => setResendTimer((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [resendTimer]);

  const handleRequestOtp = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);
    try {
      const res = await apiRequest('/auth/farmer/forgot-pin/request-otp', {
        method: 'POST',
        body: { farmerCode, mobile },
      });
      setChallengeId(res.challengeId);
      setMaskedMobile(res.maskedMobile);
      setDemoOtp(res.demoOtp || '');
      setResendTimer(res.resendAfterSeconds || 30);
      setInfo(res.message);
      setStep(2);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    setError('');
    setInfo('');
    setLoading(true);
    try {
      const res = await apiRequest('/auth/farmer/forgot-pin/resend-otp', {
        method: 'POST',
        body: { challengeId },
      });
      setDemoOtp(res.demoOtp || '');
      setResendTimer(res.resendAfterSeconds || 30);
      setInfo(res.message);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);
    try {
      const res = await apiRequest('/auth/farmer/forgot-pin/verify-otp', {
        method: 'POST',
        body: { challengeId, otp },
      });
      setResetToken(res.resetToken);
      setInfo(res.message);
      setStep(3);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleResetPin = async (e) => {
    e.preventDefault();
    setError('');
    if (!/^\d{4,6}$/.test(newPin)) {
      setError('Naya PIN 4 se 6 ankon ka hona chahiye.');
      return;
    }
    if (newPin !== confirmPin) {
      setError('Naya PIN aur Confirm PIN match nahi kar rahe.');
      return;
    }

    setLoading(true);
    try {
      await apiRequest('/auth/farmer/forgot-pin/reset', {
        method: 'POST',
        body: { resetToken, newPin },
      });
      navigate('/login?role=farmer&reset=success');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-sky-100 via-[#EBF4FF] to-blue-100 flex flex-col justify-center py-8 px-4">
      <div className="mx-auto w-full max-w-md">
        <Link
          to="/login?role=farmer"
          className="mb-4 inline-flex items-center gap-1.5 text-sm font-bold text-slate-600 hover:text-blue-700"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Farmer Login
        </Link>

        <div className="rounded-3xl bg-white p-7 sm:p-8 shadow-elevated border border-white">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-100 text-amber-600">
              <KeyRound className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-slate-900">Forgot PIN (Reset)</h1>
              <p className="text-xs font-medium text-slate-500">
                Registered mobile OTP verification se naya PIN banayein
              </p>
            </div>
          </div>

          {error && (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs sm:text-sm font-semibold text-red-700">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {info && (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs sm:text-sm font-semibold text-emerald-800">
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{info}</span>
            </div>
          )}

          {step === 1 && (
            <form onSubmit={handleRequestOtp} className="mt-5 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase text-slate-600">
                  Farmer Code *
                </label>
                <div className="relative">
                  <User className="absolute left-3.5 top-3.5 h-5 w-5 text-blue-500" />
                  <input
                    type="text"
                    required
                    value={farmerCode}
                    onChange={(e) => setFarmerCode(e.target.value.toUpperCase())}
                    placeholder="e.g. F012"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-base font-bold uppercase focus:border-blue-500 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase text-slate-600">
                  Registered Mobile Number *
                </label>
                <div className="relative">
                  <Phone className="absolute left-3.5 top-3.5 h-5 w-5 text-blue-500" />
                  <input
                    type="tel"
                    inputMode="numeric"
                    required
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    placeholder="10-digit registered mobile"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-base font-semibold focus:border-blue-500 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-gradient-to-r from-blue-600 to-sky-500 py-3.5 text-sm font-extrabold text-white shadow-md hover:brightness-105 disabled:opacity-60"
              >
                {loading ? 'Sending...' : 'Send Reset OTP'}
              </button>
            </form>
          )}

          {step === 2 && (
            <form onSubmit={handleVerifyOtp} className="mt-5 space-y-4">
              <div className="rounded-xl bg-blue-50 p-3.5 text-xs text-blue-900 border border-blue-200">
                <div>OTP sent to: <strong>{maskedMobile}</strong></div>
                {demoOtp && (
                  <div className="mt-1.5 rounded bg-white px-2.5 py-1.5 font-mono font-extrabold text-blue-700 border border-blue-200">
                    Demo OTP: {demoOtp}
                  </div>
                )}
              </div>

              <div className="relative">
                <ShieldCheck className="absolute left-3.5 top-3.5 h-5 w-5 text-blue-500" />
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                  placeholder="6-digit OTP"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-center text-lg font-extrabold tracking-widest focus:border-blue-500 focus:bg-white focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={loading || otp.length !== 6}
                className="w-full rounded-xl bg-blue-600 py-3.5 text-sm font-extrabold text-white shadow-md"
              >
                {loading ? 'Verifying...' : 'Verify OTP'}
              </button>

              <div className="text-right text-xs">
                <button
                  type="button"
                  disabled={resendTimer > 0 || loading}
                  onClick={handleResendOtp}
                  className="inline-flex items-center gap-1 font-bold text-blue-600 disabled:text-slate-400"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  {resendTimer > 0 ? `Resend in ${resendTimer}s` : 'Resend OTP'}
                </button>
              </div>
            </form>
          )}

          {step === 3 && (
            <form onSubmit={handleResetPin} className="mt-5 space-y-4">
              <div className="relative">
                <input
                  type={showPin ? 'text' : 'password'}
                  inputMode="numeric"
                  required
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value)}
                  placeholder="Naya PIN (4–6 digits)"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-4 pr-12 text-base font-bold focus:border-blue-500 focus:bg-white focus:outline-none"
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
              <input
                type={showPin ? 'text' : 'password'}
                inputMode="numeric"
                required
                value={confirmPin}
                onChange={(e) => setConfirmPin(e.target.value)}
                placeholder="Confirm Naya PIN"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-base font-bold focus:border-blue-500 focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-emerald-600 py-3.5 text-sm font-extrabold text-white shadow-md hover:bg-emerald-700"
              >
                {loading ? 'Saving...' : 'Save New PIN'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
