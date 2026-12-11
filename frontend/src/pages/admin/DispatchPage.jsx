import React, { useEffect, useState } from 'react';
import { Truck, AlertTriangle, CheckCircle2, ShieldCheck, X } from 'lucide-react';
import { apiRequest } from '../../api/client';
import { formatDateIN, todayStr } from '../../utils/format';

export default function DispatchPage() {
  const [date, setDate] = useState(todayStr());
  const [session, setSession] = useState('Morning');
  const [dispatchedLitres, setDispatchedLitres] = useState('');
  const [receivedLitres, setReceivedLitres] = useState('');
  const [vehicleNumber, setVehicleNumber] = useState('BR01SD4521');
  const [tankerDetails, setTankerDetails] = useState('');
  const [receiptNumber, setReceiptNumber] = useState('');
  const [mismatchNote, setMismatchNote] = useState('');

  const [dispatches, setDispatches] = useState([]);
  const [liveCollected, setLiveCollected] = useState(null);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [saving, setSaving] = useState(false);

  // Verify modal
  const [verifyTarget, setVerifyTarget] = useState(null);
  const [verifyReceived, setVerifyReceived] = useState('');
  const [verifyNote, setVerifyNote] = useState('');

  const loadDispatches = async (d = date) => {
    const res = await apiRequest(`/dispatches?date=${d}`);
    setDispatches(res.dispatches);
    setLiveCollected(res.liveCollected);
  };

  useEffect(() => {
    loadDispatches(date);
  }, [date]);

  const collectedForSession = liveCollected ? liveCollected[session] || 0 : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMsg({ type: '', text: '' });
    try {
      const res = await apiRequest('/dispatches', {
        method: 'POST',
        body: {
          date,
          session,
          dispatchedLitres: Number(dispatchedLitres),
          receivedLitres: receivedLitres !== '' ? Number(receivedLitres) : null,
          vehicleNumber,
          tankerDetails,
          receiptNumber,
          mismatchNote,
        },
      });
      setMsg({
        type: res.dispatch.status === 'flagged' ? 'warning' : 'success',
        text: res.message,
      });
      setDispatchedLitres('');
      setReceivedLitres('');
      setReceiptNumber('');
      setMismatchNote('');
      loadDispatches(date);
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setSaving(false);
    }
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    try {
      const res = await apiRequest(`/dispatches/${verifyTarget._id}/verify`, {
        method: 'PATCH',
        body: {
          receivedLitres: verifyReceived !== '' ? Number(verifyReceived) : null,
          mismatchNote: verifyNote,
          markVerified: true,
        },
      });
      setMsg({ type: 'success', text: res.message });
      setVerifyTarget(null);
      loadDispatches(date);
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Sudha Dairy Dispatch</h1>
          <p className="text-sm text-slate-500">
            Morning aur Evening dispatch record karein; collected vs dispatched mismatch jaanch ke liye flag hoga
          </p>
        </div>

        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold"
        />
      </div>

      {msg.text && (
        <div
          className={`flex items-center gap-2 rounded-xl border p-3.5 text-sm font-semibold ${
            msg.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : msg.type === 'warning'
              ? 'border-amber-200 bg-amber-50 text-amber-800'
              : 'border-red-200 bg-red-50 text-red-700'
          }`}
        >
          {msg.type === 'success' ? <CheckCircle2 className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
          {msg.text}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl bg-white p-5 sm:p-6 border border-slate-200 shadow-xs space-y-4 lg:col-span-5"
        >
          <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
            {['Morning', 'Evening'].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSession(s)}
                className={`rounded-lg py-2 text-sm font-bold ${
                  session === s ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-600'
                }`}
              >
                {s} Dispatch
              </button>
            ))}
          </div>

          <div className="rounded-xl bg-blue-50 p-3.5 border border-blue-200 flex items-center justify-between text-sm">
            <span className="font-semibold text-blue-900">Collected ({session}):</span>
            <span className="text-lg font-extrabold text-blue-700">{collectedForSession} Ltr</span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">
                Dispatched Litres *
              </label>
              <input
                type="number"
                step="0.1"
                min="0"
                required
                value={dispatchedLitres}
                onChange={(e) => setDispatchedLitres(e.target.value)}
                placeholder={String(collectedForSession)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-base font-bold"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">
                Sudha Received (Ltr)
              </label>
              <input
                type="number"
                step="0.1"
                min="0"
                value={receivedLitres}
                onChange={(e) => setReceivedLitres(e.target.value)}
                placeholder="Optional"
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-base font-bold"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">Vehicle / Tanker No</label>
              <input
                type="text"
                value={vehicleNumber}
                onChange={(e) => setVehicleNumber(e.target.value.toUpperCase())}
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-semibold uppercase"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">Receipt No (Optional)</label>
              <input
                type="text"
                value={receiptNumber}
                onChange={(e) => setReceiptNumber(e.target.value)}
                placeholder="SDH-..."
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-600">Tanker Details / Note</label>
            <input
              type="text"
              value={tankerDetails}
              onChange={(e) => setTankerDetails(e.target.value)}
              placeholder="e.g. Sudha Milk Van Route 2"
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
            />
          </div>

          {dispatchedLitres !== '' && Math.abs(Number(dispatchedLitres) - collectedForSession) > 0.01 && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-semibold text-amber-800">
              Difference: {(Number(dispatchedLitres) - collectedForSession).toFixed(2)} Ltr. Save karne par yeh jaanch ke liye FLAG hoga.
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-3.5 text-base font-bold text-white hover:bg-blue-700"
          >
            <Truck className="h-5 w-5" />
            {saving ? 'Saving...' : 'Record Sudha Dispatch'}
          </button>
        </form>

        {/* History Table */}
        <div className="rounded-2xl bg-white border border-slate-200 shadow-xs overflow-hidden lg:col-span-7">
          <div className="border-b border-slate-100 px-5 py-4 font-bold text-slate-900">
            Dispatch History ({formatDateIN(date)})
          </div>
          {dispatches.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              Is date par koi dispatch record nahi mila.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs font-bold uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Session</th>
                    <th className="px-4 py-3">Collected</th>
                    <th className="px-4 py-3">Dispatched</th>
                    <th className="px-4 py-3">Received</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {dispatches.map((d) => (
                    <tr key={d._id} className={d.status === 'flagged' ? 'bg-red-50/40' : ''}>
                      <td className="px-4 py-3">
                        <div className="font-bold text-slate-900">{d.session}</div>
                        <div className="text-xs text-slate-500">{d.vehicleNumber || '—'}</div>
                      </td>
                      <td className="px-4 py-3">{d.collectedLitresSnapshot} L</td>
                      <td className="px-4 py-3 font-bold">{d.dispatchedLitres} L</td>
                      <td className="px-4 py-3">
                        {d.receivedLitres !== null && d.receivedLitres !== undefined
                          ? `${d.receivedLitres} L`
                          : 'Pending'}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                            d.status === 'flagged'
                              ? 'bg-red-100 text-red-700'
                              : d.status === 'verified'
                              ? 'bg-blue-100 text-blue-700'
                              : 'bg-emerald-100 text-emerald-700'
                          }`}
                        >
                          {d.status.toUpperCase()}
                        </span>
                        {d.mismatchNote && (
                          <div className="mt-1 text-[11px] text-slate-600">{d.mismatchNote}</div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setVerifyTarget(d);
                            setVerifyReceived(
                              d.receivedLitres !== null && d.receivedLitres !== undefined
                                ? String(d.receivedLitres)
                                : String(d.dispatchedLitres)
                            );
                            setVerifyNote(d.mismatchNote || '');
                          }}
                          className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-blue-50 hover:text-blue-700"
                        >
                          <ShieldCheck className="h-3.5 w-3.5" /> Verify / Update
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {verifyTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-lg font-extrabold text-slate-900">
                Verify Sudha Dispatch ({verifyTarget.session})
              </h3>
              <button type="button" onClick={() => setVerifyTarget(null)}>
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>
            <form onSubmit={handleVerify} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-600">
                  Sudha Dairy Received Litres
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  value={verifyReceived}
                  onChange={(e) => setVerifyReceived(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-600">
                  Verification / Mismatch Note *
                </label>
                <textarea
                  required
                  rows={3}
                  value={verifyNote}
                  onChange={(e) => setVerifyNote(e.target.value)}
                  placeholder="Jaanch ke baad ka note likhein (e.g. Sample testing + spillage verified)"
                  className="w-full rounded-xl border border-slate-300 p-3 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setVerifyTarget(null)}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-blue-600 px-5 py-2 text-sm font-bold text-white"
                >
                  Mark Verified
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
