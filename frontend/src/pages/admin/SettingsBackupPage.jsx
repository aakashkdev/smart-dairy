import React, { useEffect, useState } from 'react';
import { Download, Upload, Database, ShieldAlert, KeyRound, CheckCircle2, AlertCircle } from 'lucide-react';
import { apiRequest } from '../../api/client';
import ConfirmModal from '../../components/ConfirmModal';

export default function SettingsBackupPage() {
  const [status, setStatus] = useState(null);
  const [logs, setLogs] = useState([]);
  const [msg, setMsg] = useState({ type: '', text: '' });

  // Restore
  const [restorePayload, setRestorePayload] = useState(null);
  const [restoreConfirm, setRestoreConfirm] = useState(false);
  const [restoring, setRestoring] = useState(false);

  // Admin password change
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const loadAll = async () => {
    const [sRes, lRes] = await Promise.all([
      apiRequest('/backup/system-status'),
      apiRequest('/backup/audit-logs'),
    ]);
    setStatus(sRes);
    setLogs(lRes.logs);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleDownloadBackup = async () => {
    setMsg({ type: '', text: '' });
    try {
      const payload = await apiRequest('/backup/export');
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `smart-dairy-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setMsg({ type: 'success', text: 'Complete database backup file download ho gayi.' });
      loadAll();
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    }
  };

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        setRestorePayload(parsed);
        setRestoreConfirm(true);
      } catch {
        setMsg({ type: 'error', text: 'Invalid JSON backup file.' });
      }
    };
    reader.readAsText(file);
  };

  const handleConfirmRestore = async () => {
    setRestoring(true);
    try {
      const res = await apiRequest('/backup/restore', {
        method: 'POST',
        body: restorePayload,
      });
      setMsg({ type: 'success', text: res.message });
      setRestoreConfirm(false);
      setRestorePayload(null);
      loadAll();
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
      setRestoreConfirm(false);
    } finally {
      setRestoring(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setMsg({ type: '', text: '' });
    try {
      const res = await apiRequest('/auth/change-pin', {
        method: 'POST',
        body: { currentPassword, newPassword },
      });
      setMsg({ type: 'success', text: res.message });
      setCurrentPassword('');
      setNewPassword('');
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Database Backup, Security & Audit Logs</h1>
        <p className="text-sm text-slate-500">
          Regular database backup download karein, restore test karein aur har change ka audit log dekhein
        </p>
      </div>

      {msg.text && (
        <div
          className={`flex items-center gap-2 rounded-xl border p-3.5 text-sm font-semibold ${
            msg.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-red-200 bg-red-50 text-red-700'
          }`}
        >
          {msg.type === 'success' ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
          {msg.text}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Backup & Restore Card */}
        <div className="rounded-2xl bg-white p-6 border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-extrabold text-slate-900">
              <Database className="h-5 w-5 text-blue-600" />
              Database Backup & Restore
            </div>
            {status && (
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                  status.replicaSetEnabled
                    ? 'bg-emerald-100 text-emerald-700'
                    : 'bg-amber-100 text-amber-800'
                }`}
              >
                {status.replicaSetEnabled ? 'ReplicaSet TX Active' : 'Standalone MongoDB'}
              </span>
            )}
          </div>

          {status?.counts && (
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="rounded-xl bg-slate-50 p-3">
                <span className="text-slate-500">Farmers</span>
                <div className="text-lg font-extrabold">{status.counts.farmers}</div>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <span className="text-slate-500">Collections</span>
                <div className="text-lg font-extrabold">{status.counts.collections}</div>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <span className="text-slate-500">Ledger Entries</span>
                <div className="text-lg font-extrabold">{status.counts.ledgers}</div>
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={handleDownloadBackup}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white hover:bg-blue-700"
            >
              <Download className="h-4 w-4" /> Download Backup (.json)
            </button>

            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50">
              <Upload className="h-4 w-4 text-amber-600" /> Restore from JSON
              <input type="file" accept=".json" onChange={handleFileSelect} className="hidden" />
            </label>
          </div>
        </div>

        {/* Admin Password */}
        <form
          onSubmit={handlePasswordChange}
          className="rounded-2xl bg-white p-6 border border-slate-200 shadow-xs space-y-4"
        >
          <div className="flex items-center gap-2 font-extrabold text-slate-900">
            <KeyRound className="h-5 w-5 text-blue-600" />
            Admin Password Badlein
          </div>
          <input
            type="password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            placeholder="Current Password"
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
          />
          <input
            type="password"
            required
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="New Password (min 6 characters)"
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
          />
          <button
            type="submit"
            className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-slate-800"
          >
            Update Admin Password
          </button>
        </form>
      </div>

      {/* Audit Logs */}
      <div className="rounded-2xl bg-white border border-slate-200 shadow-xs overflow-hidden">
        <div className="flex items-center gap-2 border-b border-slate-100 px-5 py-4 font-bold text-slate-900">
          <ShieldAlert className="h-5 w-5 text-blue-600" />
          Audit Trail (Kisne, Kab, Kya Badla)
        </div>
        <div className="max-h-96 overflow-y-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 font-bold uppercase text-slate-500 sticky top-0">
              <tr>
                <th className="px-4 py-3">Time</th>
                <th className="px-4 py-3">Actor</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.map((l) => (
                <tr key={l._id}>
                  <td className="px-4 py-2.5 whitespace-nowrap text-slate-500">
                    {new Date(l.createdAt).toLocaleString('en-IN')}
                  </td>
                  <td className="px-4 py-2.5 font-semibold">
                    {l.actorName} ({l.actorRole})
                  </td>
                  <td className="px-4 py-2.5 font-bold text-blue-700">{l.action}</td>
                  <td className="px-4 py-2.5 font-mono text-[11px] text-slate-600">
                    {JSON.stringify(l.details)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmModal
        open={restoreConfirm}
        variant="danger"
        title="Confirm Database Restore"
        message="Warning: Restore karne par abhi ka current farmer/collection/ledger data backup file se replace ho jayega."
        details={
          restorePayload?.data
            ? [
                { label: 'Backup Date', value: restorePayload.exportedAt || 'Unknown' },
                { label: 'Farmers', value: restorePayload.data.farmers?.length || 0 },
                { label: 'Collections', value: restorePayload.data.collections?.length || 0 },
              ]
            : []
        }
        confirmLabel="Yes, Restore Backup"
        loading={restoring}
        onConfirm={handleConfirmRestore}
        onCancel={() => setRestoreConfirm(false)}
      />
    </div>
  );
}
