import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Phone, MapPin, Calendar, KeyRound, LogOut, CheckCircle2, AlertCircle } from 'lucide-react';
import { apiRequest } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { formatDateIN } from '../../utils/format';

export default function FarmerProfile() {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const [profile, setProfile] = useState(null);
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    apiRequest('/portal/profile').then((res) => setProfile(res.profile));
  }, []);

  const handlePinChange = async (e) => {
    e.preventDefault();
    setMsg({ type: '', text: '' });
    if (!/^\d{4,6}$/.test(newPin)) {
      setMsg({ type: 'error', text: 'Naya PIN 4 se 6 ankon ka hona chahiye.' });
      return;
    }
    if (newPin !== confirmPin) {
      setMsg({ type: 'error', text: 'Naya PIN aur Confirm PIN match nahi kar rahe.' });
      return;
    }
    setSaving(true);
    try {
      const res = await apiRequest('/auth/change-pin', {
        method: 'POST',
        body: { currentPin, newPin },
      });
      setMsg({ type: 'success', text: res.message });
      setCurrentPin('');
      setNewPin('');
      setConfirmPin('');
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setSaving(false);
    }
  };

  if (!profile) {
    return <div className="py-12 text-center text-slate-500">Loading profile...</div>;
  }

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <h1 className="text-2xl font-extrabold text-slate-900">My Profile</h1>

      {/* Profile Info Card matching Mockup */}
      <div className="rounded-2xl bg-white p-6 border border-slate-200 shadow-xs space-y-5">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-100 text-blue-700 font-extrabold text-2xl">
            {profile.name.charAt(0)}
          </div>
          <div>
            <h2 className="text-xl font-extrabold text-slate-900">{profile.name}</h2>
            <p className="text-sm font-bold text-blue-600">Farmer Code: {profile.farmerCode}</p>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 pt-2 text-sm">
          <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3.5">
            <Phone className="h-5 w-5 text-blue-600" />
            <div>
              <div className="text-xs text-slate-500">Mobile Number</div>
              <div className="font-bold text-slate-900">{profile.mobile}</div>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3.5">
            <MapPin className="h-5 w-5 text-emerald-600" />
            <div>
              <div className="text-xs text-slate-500">Village</div>
              <div className="font-bold text-slate-900">{profile.village}</div>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3.5">
            <Calendar className="h-5 w-5 text-amber-600" />
            <div>
              <div className="text-xs text-slate-500">Joined On</div>
              <div className="font-bold text-slate-900">{formatDateIN(profile.joinedOn)}</div>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3.5">
            <User className="h-5 w-5 text-indigo-600" />
            <div>
              <div className="text-xs text-slate-500">Status</div>
              <div className="font-bold text-emerald-700">{profile.isActive ? 'Active' : 'Inactive'}</div>
            </div>
          </div>
        </div>

        <p className="text-xs text-slate-500">
          Note: Mobile number ya village details badalne ke liye Dairy Owner se sampark karein.
        </p>
      </div>

      {/* Change PIN Form */}
      <div className="rounded-2xl bg-white p-6 border border-slate-200 shadow-xs">
        <div className="flex items-center gap-2 mb-4">
          <KeyRound className="h-5 w-5 text-blue-600" />
          <h3 className="text-lg font-bold text-slate-900">PIN Badlein (Change PIN)</h3>
        </div>

        {msg.text && (
          <div
            className={`mb-4 flex items-center gap-2 rounded-xl p-3 text-sm font-medium ${
              msg.type === 'success'
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                : 'bg-red-50 text-red-700 border border-red-200'
            }`}
          >
            {msg.type === 'success' ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
            {msg.text}
          </div>
        )}

        <form onSubmit={handlePinChange} className="space-y-3">
          <input
            type="password"
            inputMode="numeric"
            required
            value={currentPin}
            onChange={(e) => setCurrentPin(e.target.value)}
            placeholder="Purana PIN"
            className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm"
          />
          <input
            type="password"
            inputMode="numeric"
            required
            value={newPin}
            onChange={(e) => setNewPin(e.target.value)}
            placeholder="Naya PIN (4–6 digits)"
            className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm"
          />
          <input
            type="password"
            inputMode="numeric"
            required
            value={confirmPin}
            onChange={(e) => setConfirmPin(e.target.value)}
            placeholder="Naya PIN Confirm Karein"
            className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm"
          />
          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-xl bg-blue-600 py-3 text-sm font-bold text-white hover:bg-blue-700"
          >
            {saving ? 'Updating...' : 'Update PIN'}
          </button>
        </form>
      </div>

      <button
        type="button"
        onClick={() => {
          logout();
          navigate('/login');
        }}
        className="flex w-full items-center justify-center gap-2 rounded-2xl border border-red-200 bg-red-50 py-3.5 text-sm font-bold text-red-700 hover:bg-red-100"
      >
        <LogOut className="h-4 w-4" /> Logout
      </button>
    </div>
  );
}
