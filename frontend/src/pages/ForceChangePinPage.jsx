import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { KeyRound, AlertCircle, LogOut } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function ForceChangePinPage() {
  const { user, refreshMe, logout } = useAuth();
  const navigate = useNavigate();

  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!/^\d{4,6}$/.test(newPin)) {
      setError('Naya PIN 4 se 6 ankon (digits) ka hona chahiye.');
      return;
    }
    if (newPin !== confirmPin) {
      setError('Naya PIN aur Confirm PIN match nahi kar rahe.');
      return;
    }

    setLoading(true);
    try {
      await apiRequest('/auth/change-pin', {
        method: 'POST',
        body: { currentPin, newPin },
      });
      await refreshMe();
      navigate('/farmer');
    } catch (err) {
      setError(err.message || 'PIN change fail ho gaya.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-3xl bg-white p-7 shadow-xl border border-slate-200">
        <div className="flex items-center justify-between">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-600">
            <KeyRound className="h-6 w-6" />
          </div>
          <button
            type="button"
            onClick={() => {
              logout();
              navigate('/login');
            }}
            className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-red-600"
          >
            <LogOut className="h-4 w-4" /> Logout
          </button>
        </div>

        <h1 className="mt-4 text-xl font-extrabold text-slate-900">
          Apna Naya PIN Set Karein
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Namaste <span className="font-bold">{user?.name} ({user?.farmerCode})</span>! Suraksha ke liye pehle login par temporary PIN badalna zaroori hai.
        </p>

        {error && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            <AlertCircle className="h-5 w-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="mb-1 block text-sm font-semibold text-slate-700">
              Temporary / Purana PIN
            </label>
            <input
              type="password"
              inputMode="numeric"
              required
              value={currentPin}
              onChange={(e) => setCurrentPin(e.target.value)}
              placeholder="Dairy se mila temporary PIN"
              className="w-full rounded-xl border border-slate-300 px-4 py-3 text-base focus:border-blue-500 focus:outline-hidden"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-semibold text-slate-700">
              Naya PIN (4–6 Digits)
            </label>
            <input
              type="password"
              inputMode="numeric"
              required
              value={newPin}
              onChange={(e) => setNewPin(e.target.value)}
              placeholder="e.g. 5678"
              className="w-full rounded-xl border border-slate-300 px-4 py-3 text-base focus:border-blue-500 focus:outline-hidden"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-semibold text-slate-700">
              Naya PIN Dobara Daalein
            </label>
            <input
              type="password"
              inputMode="numeric"
              required
              value={confirmPin}
              onChange={(e) => setConfirmPin(e.target.value)}
              placeholder="Confirm naya PIN"
              className="w-full rounded-xl border border-slate-300 px-4 py-3 text-base focus:border-blue-500 focus:outline-hidden"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-blue-600 py-3.5 text-base font-bold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {loading ? 'Saving...' : 'Naya PIN Save Karein'}
          </button>
        </form>
      </div>
    </div>
  );
}
