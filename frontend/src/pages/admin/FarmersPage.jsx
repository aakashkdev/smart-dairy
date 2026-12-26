import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  UserPlus,
  Edit3,
  KeyRound,
  BookOpen,
  IndianRupee,
  X,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { apiRequest } from '../../api/client';
import { getBalanceBadge, todayStr } from '../../utils/format';
import { TableSkeleton } from '../../components/Skeleton';

export default function FarmersPage() {
  const [farmers, setFarmers] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState({ type: '', text: '' });

  // Add/Edit modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    farmerCode: '',
    name: '',
    mobile: '',
    village: '',
    openingBalance: '0',
    openingBalanceType: 'due', // 'due' | 'advance'
    openingBalanceDate: todayStr(),
    openingBalanceRemark: '',
    temporaryPin: '1234',
    isActive: true,
    identityVerified: true,
  });

  // PIN Reset modal
  const [pinModal, setPinModal] = useState(null); // farmer object
  const [newTempPin, setNewTempPin] = useState('1234');

  const fetchFarmers = async (q = search) => {
    setLoading(true);
    try {
      const res = await apiRequest(`/farmers?search=${encodeURIComponent(q)}`);
      setFarmers(res.farmers);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFarmers('');
  }, []);

  const openAdd = () => {
    setEditing(null);
    setForm({
      farmerCode: '',
      name: '',
      mobile: '',
      village: '',
      openingBalance: '0',
      openingBalanceType: 'due',
      openingBalanceDate: todayStr(),
      openingBalanceRemark: '',
      temporaryPin: '',
      isActive: true,
      identityVerified: true,
    });
    setModalOpen(true);
  };

  const openEdit = (f) => {
    setEditing(f);
    setForm({
      farmerCode: f.farmerCode,
      name: f.name,
      mobile: f.mobile || '',
      village: f.village,
      openingBalance: String(Math.abs(f.openingBalance || 0)),
      openingBalanceType: (f.openingBalance || 0) < 0 ? 'advance' : 'due',
      openingBalanceDate: f.openingBalanceDate || f.joinedOn || todayStr(),
      openingBalanceRemark: f.openingBalanceRemark || '',
      temporaryPin: '',
      isActive: f.isActive,
      identityVerified: Boolean(f.mobile),
    });
    setModalOpen(true);
  };

  const handleSaveFarmer = async (e) => {
    e.preventDefault();
    setBanner({ type: '', text: '' });
    try {
      if (editing) {
        const res = await apiRequest(`/farmers/${editing._id}`, {
          method: 'PUT',
          body: {
            name: form.name,
            mobile: form.mobile,
            village: form.village,
            isActive: form.isActive,
            identityVerified: form.identityVerified,
          },
        });
        setBanner({ type: 'success', text: res.message });
      } else {
        const absBal = Math.abs(Number(form.openingBalance || 0));
        const signedBal = form.openingBalanceType === 'advance' ? -absBal : absBal;
        const res = await apiRequest('/farmers', {
          method: 'POST',
          body: {
            farmerCode: form.farmerCode,
            name: form.name,
            mobile: form.mobile,
            village: form.village,
            openingBalance: signedBal,
            openingBalanceDate: form.openingBalanceDate,
            openingBalanceRemark: form.openingBalanceRemark,
            temporaryPin: form.temporaryPin,
          },
        });
        setBanner({ type: 'success', text: res.message });
      }
      setModalOpen(false);
      fetchFarmers();
    } catch (err) {
      setBanner({ type: 'error', text: err.message });
    }
  };

  const handleResetPin = async (e) => {
    e.preventDefault();
    try {
      const res = await apiRequest(`/farmers/${pinModal._id}/pin`, {
        method: 'POST',
        body: { temporaryPin: newTempPin },
      });
      setBanner({ type: 'success', text: res.message });
      setPinModal(null);
      fetchFarmers();
    } catch (err) {
      setBanner({ type: 'error', text: err.message });
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Farmers Master</h1>
          <p className="text-sm text-slate-500">
            Farmer Code, opening balance aur portal PIN manage karein
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-blue-700"
        >
          <UserPlus className="h-4 w-4" /> Add New Farmer
        </button>
      </div>

      {banner.text && (
        <div
          className={`flex items-center justify-between gap-2 rounded-xl border p-3.5 text-sm font-semibold ${
            banner.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-red-200 bg-red-50 text-red-700'
          }`}
        >
          <div className="flex items-center gap-2">
            {banner.type === 'success' ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
            <span>{banner.text}</span>
          </div>
          <button type="button" onClick={() => setBanner({ type: '', text: '' })}>
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Search bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          fetchFarmers(search);
        }}
        className="flex gap-2"
      >
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-3 h-5 w-5 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              fetchFarmers(e.target.value);
            }}
            placeholder="Farmer Code (e.g. F012), Name, Mobile ya Village search karein..."
            className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-11 pr-4 text-sm focus:border-blue-500 focus:outline-hidden"
          />
        </div>
      </form>

      {/* Table */}
      <div className="rounded-2xl bg-white border border-slate-200 shadow-xs overflow-hidden">
        {loading ? (
          <TableSkeleton rows={5} />
        ) : farmers.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">Koi farmer nahi mila.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Code</th>
                  <th className="px-4 py-3">Name & Village</th>
                  <th className="px-4 py-3">Mobile</th>
                  <th className="px-4 py-3">Account Linking</th>
                  <th className="px-4 py-3">Balance</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {farmers.map((f) => {
                  const badge = getBalanceBadge(f.currentBalance);
                  return (
                    <tr key={f._id} className={`hover:bg-slate-50 ${!f.isActive ? 'opacity-60' : ''}`}>
                      <td className="px-4 py-3 font-extrabold text-blue-700">{f.farmerCode}</td>
                      <td className="px-4 py-3">
                        <div className="font-bold text-slate-900">
                          {f.name}{' '}
                          {!f.isActive && (
                            <span className="ml-1 rounded bg-slate-200 px-1.5 py-0.5 text-[10px] text-slate-600">
                              INACTIVE
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-500">{f.village}</div>
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        {f.mobile || <span className="text-xs italic text-amber-700">Not Registered</span>}
                      </td>
                      <td className="px-4 py-3">
                        {f.accountStatus === 'locked' ? (
                          <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-bold text-red-700">
                            Locked
                          </span>
                        ) : f.accountStatus === 'no_mobile' ? (
                          <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800">
                            No Mobile (Admin Help)
                          </span>
                        ) : f.accountStatus === 'unlinked' ? (
                          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                            Unlinked (OTP Ready)
                          </span>
                        ) : f.accountStatus === 'temp_pin' ? (
                          <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800">
                            Linked (Temp PIN)
                          </span>
                        ) : (
                          <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
                            Linked & Active
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-bold ${badge.className}`}>
                          {badge.text}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1.5">
                          <Link
                            to={`/admin/payments?code=${f.farmerCode}`}
                            title="Make Payment"
                            className="rounded-lg bg-emerald-50 p-2 text-emerald-700 hover:bg-emerald-100"
                          >
                            <IndianRupee className="h-4 w-4" />
                          </Link>
                          <Link
                            to={`/admin/ledger?code=${f.farmerCode}`}
                            title="View Ledger"
                            className="rounded-lg bg-blue-50 p-2 text-blue-700 hover:bg-blue-100"
                          >
                            <BookOpen className="h-4 w-4" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => {
                              setPinModal(f);
                              setNewTempPin('1234');
                            }}
                            title="Set / Reset PIN"
                            className="rounded-lg bg-amber-50 p-2 text-amber-700 hover:bg-amber-100"
                          >
                            <KeyRound className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEdit(f)}
                            title="Edit Farmer"
                            className="rounded-lg bg-slate-100 p-2 text-slate-700 hover:bg-slate-200"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add/Edit Farmer Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 overflow-y-auto">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-extrabold text-slate-900">
                {editing ? `Edit Farmer (${editing.farmerCode})` : 'Naya Farmer Add Karein'}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-700">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveFarmer} className="space-y-4">
              {!editing && (
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600">
                    Unique Farmer Code *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.farmerCode}
                    onChange={(e) => setForm({ ...form, farmerCode: e.target.value.toUpperCase() })}
                    placeholder="e.g. F015"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-bold uppercase"
                  />
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600">
                    Mobile (10 digits, Optional if none)
                  </label>
                  <input
                    type="tel"
                    value={form.mobile}
                    onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                    placeholder="10-digit mobile"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-600">Village *</label>
                <input
                  type="text"
                  required
                  value={form.village}
                  onChange={(e) => setForm({ ...form, village: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>

              {!editing ? (
                <>
                  <div className="rounded-xl bg-slate-50 p-4 border border-slate-200 space-y-3">
                    <div className="text-xs font-extrabold uppercase text-slate-600">
                      Opening Balance (Pichhla Due ya Advance)
                    </div>
                    <div className="grid gap-3 sm:grid-cols-3">
                      <select
                        value={form.openingBalanceType}
                        onChange={(e) => setForm({ ...form, openingBalanceType: e.target.value })}
                        className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold"
                      >
                        <option value="due">Due (Dairy ko dena hai)</option>
                        <option value="advance">Advance (Farmer ko diya hai)</option>
                      </select>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={form.openingBalance}
                        onChange={(e) => setForm({ ...form, openingBalance: e.target.value })}
                        placeholder="Amount ₹"
                        className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-bold"
                      />
                      <input
                        type="date"
                        value={form.openingBalanceDate}
                        onChange={(e) => setForm({ ...form, openingBalanceDate: e.target.value })}
                        className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                      />
                    </div>
                    <input
                      type="text"
                      value={form.openingBalanceRemark}
                      onChange={(e) => setForm({ ...form, openingBalanceRemark: e.target.value })}
                      placeholder="Remark (e.g. Purane register ka hisaab)"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-600">
                      Temporary Portal PIN (4–6 digits, Optional)
                    </label>
                    <input
                      type="text"
                      value={form.temporaryPin}
                      onChange={(e) => setForm({ ...form, temporaryPin: e.target.value })}
                      placeholder="e.g. 1234"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                </>
              ) : (
                <div className="space-y-2.5 rounded-xl bg-slate-50 p-3.5 border border-slate-200">
                  <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={form.isActive}
                      onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                      className="h-4 w-4 rounded"
                    />
                    Farmer Active hai
                  </label>
                  <label className="flex items-center gap-2 text-xs font-semibold text-blue-800">
                    <input
                      type="checkbox"
                      checked={form.identityVerified}
                      onChange={(e) => setForm({ ...form, identityVerified: e.target.checked })}
                      className="h-4 w-4 rounded"
                    />
                    Farmer identity verified by Admin (for mobile number update)
                  </label>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-700"
                >
                  {editing ? 'Update Farmer' : 'Save Farmer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reset PIN Modal */}
      {pinModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl">
            <h3 className="text-lg font-extrabold text-slate-900">
              Reset PIN — {pinModal.farmerCode}
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              {pinModal.name} ke liye naya temporary PIN set karein. Account lock bhi khul jayega.
            </p>
            <form onSubmit={handleResetPin} className="mt-4 space-y-4">
              <input
                type="text"
                required
                value={newTempPin}
                onChange={(e) => setNewTempPin(e.target.value)}
                placeholder="4–6 digit temporary PIN"
                className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-base font-bold"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPinModal(null)}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-amber-600 px-4 py-2 text-sm font-bold text-white hover:bg-amber-700"
                >
                  Save Temporary PIN
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
