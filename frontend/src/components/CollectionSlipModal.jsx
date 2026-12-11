import React from 'react';
import { Printer, X } from 'lucide-react';
import { formatDateIN, formatINR } from '../utils/format';

export default function CollectionSlipModal({ collection, onClose }) {
  if (!collection) return null;

  const farmerName = collection.farmer?.name || collection.farmerCode;
  const village = collection.farmer?.village || '';
  const timeStr = collection.entryTime
    ? new Date(collection.entryTime).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
    : '';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl border border-slate-200">
        <div className="mb-4 flex items-center justify-between no-print">
          <h3 className="text-base font-bold text-slate-900">Collection Slip (Parchi)</h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Printable slip area */}
        <div className="rounded-xl border-2 border-dashed border-slate-300 bg-white p-4 font-mono text-sm text-slate-900">
          <div className="border-b border-dashed border-slate-300 pb-3 text-center">
            <div className="text-lg font-extrabold tracking-wide">SMART DAIRY</div>
            <div className="text-[11px] font-semibold text-slate-600">
              Lohra, Harnaut • Owner: Aakash Kumar (8217602336)
            </div>
            <div className="text-xs text-slate-500">Milk Collection Receipt</div>
            <div className="mt-1 text-xs font-semibold">Slip: {collection.slipNumber}</div>
          </div>

          <div className="mt-3 space-y-1.5 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500">Date:</span>
              <span className="font-semibold">
                {formatDateIN(collection.date)} {timeStr ? `(${timeStr})` : ''}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Session:</span>
              <span className="font-semibold">{collection.session}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Farmer Code:</span>
              <span className="font-bold">{collection.farmerCode}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Name:</span>
              <span className="font-semibold">{farmerName}</span>
            </div>
            {village && (
              <div className="flex justify-between">
                <span className="text-slate-500">Village:</span>
                <span>{village}</span>
              </div>
            )}
          </div>

          <div className="my-3 border-y border-dashed border-slate-300 py-3 space-y-1.5 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-600">Quantity (Doodh):</span>
              <span className="font-bold">{collection.litres} Ltr</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Fat %:</span>
              <span className="font-semibold">{collection.fat}%</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">SNF %:</span>
              <span className="font-semibold">{collection.snf}%</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Applied Rate:</span>
              <span className="font-semibold">{formatINR(collection.rate)} / Ltr</span>
            </div>
          </div>

          <div className="flex items-center justify-between text-base font-extrabold">
            <span>TOTAL AMOUNT</span>
            <span>{formatINR(collection.amount)}</span>
          </div>

          {collection.status === 'cancelled' && (
            <div className="mt-3 rounded bg-red-50 p-2 text-center text-xs font-bold text-red-700">
              CANCELLED: {collection.cancelReason}
            </div>
          )}

          <div className="mt-4 text-center text-[11px] text-slate-400">
            Dhanyawad! Apne mobile portal par hisaab dekhein.
          </div>
        </div>

        <div className="mt-5 flex gap-2 no-print">
          <button
            type="button"
            onClick={() => window.print()}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700"
          >
            <Printer className="h-4 w-4" />
            Print Slip
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-300 px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
