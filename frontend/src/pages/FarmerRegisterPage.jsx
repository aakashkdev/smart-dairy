import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Droplets,
  User,
  Phone,
  ShieldCheck,
  KeyRound,
  AlertCircle,
  CheckCircle2,
  ArrowLeft,
  RefreshCw,
  Eye,
  EyeOff,
} from 'lucide-react';
import { apiRequest, setStoredToken } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function FarmerRegisterPage() {
  const { setUser } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState(1); // 1: Code+Mobile, 2: OTP, 3: Create PIN
  const [farmerCode, setFarmerCode] = useState('');
  const [mobile, setMobile] = useState('');

  const [challengeId, setChallengeId] = useState('');
  const [maskedMobile, setMaskedMobile] = useState('');
  const [farmerName, setFarmerName] = useState('');
  const [demoOtp, setDemoOtp] = useState('');
  const [otp, setOtp] = useState('');
  const [resendTimer, setResendTimer] = useState(0);

  const [verificationToken, setVerificationToken] = useState('');
  const [pin, setPin] = useState('');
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
      const res = await apiRequest('/auth/farmer/register/request-otp', {
        method: 'POST',
        body: { farmerCode, mobile },
      });
      setChallengeId(res.challengeId);
      setMaskedMobile(res.maskedMobile);
      setFarmerName(res.farmerName || '');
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
      const res = await apiRequest('/auth/farmer/register/resend-otp', {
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
      const res = await apiRequest('/auth/farmer/register/verify-otp', {
        method: 'POST',
        body: { challengeId, otp },
      });
      setVerificationToken(res.verificationToken);
      setInfo(res.message);
      setStep(3);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteRegistration = async (e) => {
    e.preventDefault();
    setError('');
    if (!/^\d{4,6}$/.test(pin)) {
      setError('PIN 4 se 6 ankon (digits) ka hona chahiye.');
      return;
    }
    if (pin !== confirmPin) {
      setError('PIN aur Confirm PIN match nahi kar rahe.');
      return;
    }

    setLoading(true);
    try {
      const res = await apiRequest('/auth/farmer/register/complete', {
        method: 'POST',
        body: { verificationToken, pin },
      });
      setStoredToken(res.token);
      setUser(res.user);
      navigate('/farmer', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#06221A] via-[#0D382B] to-[#081F24] flex flex-col justify-center py-8 px-4">
      <div className="mx-auto w-full max-w-md">
        <Link
          to="/"
          className="mb-4 inline-flex items-center gap-1.5 text-sm font-bold text-emerald-200 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Home
        </Link>

        <div className="rounded-3xl bg-white p-7 sm:p-8 shadow-2xl border border-white/10">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#0F5132] to-emerald-500 text-white shadow-md">
              <Droplets className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-slate-900">Farmer Registration</h1>
              <p className="text-xs font-medium text-slate-500">
                Existing Farmer Code ko apne mobile OTP se link karein
              </p>
            </div>
          </div>

          {/* Stepper */}
          <div className="mt-6 grid grid-cols-3 gap-2 text-center text-[11px] font-bold">
            {[
              { n: 1, label: '1. Verify Info' },
              { n: 2, label: '2. OTP Check' },
              { n: 3, label: '3. Set PIN' },
            ].map((s) => (
              <div
                key={s.n}
                className={`rounded-xl py-2 ${
                  step === s.n
                    ? 'bg-blue-600 text-white shadow-sm'
                    : step > s.n
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-slate-100 text-slate-500'
                }`}
              >
                {s.label}
              </div>
            ))}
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

          {/* Step 1: Farmer Code + Registered Mobile */}
          {step === 1 && (
            <form onSubmit={handleRequestOtp} className="mt-5 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase text-slate-600">
                  Existing Farmer Code *
                </label>
                <div className="relative">
                  <User className="absolute left-3.5 top-3.5 h-5 w-5 text-blue-500" />
                  <input
                    type="text"
                    required
                    value={farmerCode}
                    onChange={(e) => setFarmerCode(e.target.value.toUpperCase())}
                    placeholder="e.g. F005"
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
                    placeholder="10-digit mobile number"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-base font-semibold focus:border-blue-500 focus:bg-white focus:outline-none"
                  />
                </div>
                <p className="mt-1.5 text-[11px] text-slate-500">
                  Security Rule: OTP sirf usi mobile par jayega jo Dairy mein pehle se registered hai.
                </p>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-gradient-to-r from-blue-600 to-sky-500 py-3.5 text-sm font-extrabold text-white shadow-md hover:brightness-105 disabled:opacity-60"
              >
                {loading ? 'Checking...' : 'Send OTP'}
              </button>
            </form>
          )}

          {/* Step 2: Verify OTP */}
          {step === 2 && (
            <form onSubmit={handleVerifyOtp} className="mt-5 space-y-4">
              <div className="rounded-xl bg-blue-50 p-3.5 text-xs text-blue-900 border border-blue-200">
                <div>
                  Farmer: <strong>{farmerName} ({farmerCode})</strong>
                </div>
                <div>
                  OTP sent to: <strong>{maskedMobile}</strong>
                </div>
                {demoOtp && (
                  <div className="mt-1.5 rounded bg-white px-2.5 py-1.5 font-mono font-extrabold text-blue-700 border border-blue-200">
                    Demo OTP: {demoOtp}
                  </div>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase text-slate-600">
                  Enter 6-Digit OTP *
                </label>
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
              </div>

              <button
                type="submit"
                disabled={loading || otp.length !== 6}
                className="w-full rounded-xl bg-gradient-to-r from-blue-600 to-sky-500 py-3.5 text-sm font-extrabold text-white shadow-md hover:brightness-105 disabled:opacity-60"
              >
                {loading ? 'Verifying...' : 'Verify OTP'}
              </button>

              <div className="flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="font-semibold text-slate-500 hover:text-slate-800"
                >
                  Change Farmer Code
                </button>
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

          {/* Step 3: Set Secure PIN */}
          {step === 3 && (
            <form onSubmit={handleCompleteRegistration} className="mt-5 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase text-slate-600">
                  Create Secret PIN (4–6 Digits) *
                </label>
                <div className="relative">
                  <KeyRound className="absolute left-3.5 top-3.5 h-5 w-5 text-blue-500" />
                  <input
                    type={showPin ? 'text' : 'password'}
                    inputMode="numeric"
                    required
                    value={pin}
                    onChange={(e) => setPin(e.target.value)}
                    placeholder="e.g. 4567"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-12 text-base font-bold focus:border-blue-500 focus:bg-white focus:outline-none"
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

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase text-slate-600">
                  Confirm PIN *
                </label>
                <div className="relative">
                  <KeyRound className="absolute left-3.5 top-3.5 h-5 w-5 text-blue-500" />
                  <input
                    type={showPin ? 'text' : 'password'}
                    inputMode="numeric"
                    required
                    value={confirmPin}
                    onChange={(e) => setConfirmPin(e.target.value)}
                    placeholder="Re-enter PIN"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-base font-bold focus:border-blue-500 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-emerald-600 py-3.5 text-sm font-extrabold text-white shadow-md hover:bg-emerald-700 disabled:opacity-60"
              >
                {loading ? 'Linking Account...' : 'Link Account & Open Dashboard'}
              </button>
            </form>
          )}

          <div className="mt-6 border-t border-slate-100 pt-4 text-center text-xs text-slate-500">
            Already registered?{' '}
            <Link to="/login?role=farmer" className="font-bold text-blue-600 hover:underline">
              Farmer Login here
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
