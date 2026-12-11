import React from 'react';
import { Printer, X, MessageCircle, MessageSquare } from 'lucide-react';
import { formatDateIN, formatINR } from '../utils/format';

export function buildSlipShareText(collection) {
  const farmerName = collection.farmer?.name || collection.farmerCode;
  return [
    `SMART DAIRY (Lohra, Harnaut)`,
    `Receipt: ${collection.slipNumber}`,
    `Date: ${formatDateIN(collection.date)} (${collection.session})`,
    `Farmer: ${farmerName} (${collection.farmerCode})`,
    `Milk: ${collection.litres} Ltr | Fat: ${collection.fat}% | SNF: ${collection.snf}%`,
    `Rate: Rs ${collection.rate}/L | Total: Rs ${collection.amount}`,
    collection.status === 'cancelled' ? `STATUS: CANCELLED (${collection.cancelReason})` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

export default function CollectionSlipModal({ collection, onClose }) {
  if (!collection) return null;

  const farmerName = collection.farmer?.name || collection.farmerCode;
  const village = collection.farmer?.village || '';
  const mobile = String(collection.farmer?.mobile || '').replace(/\D/g, '').slice(-10);
  const timeStr = collection.entryTime
    ? new Date(collection.entryTime).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
    : '';

  const shareText = encodeURIComponent(buildSlipShareText(collection));
  const whatsappUrl = mobile ? `https://wa.me/91${mobile}?text=${shareText}` : `https://wa.me/?text=${shareText}`;
  const smsUrl = mobile ? `sms:+91${mobile}?body=${shareText}` : `sms:?body=${shareText}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl border border-slate-200">
        <div className="mb-4 flex items-center justify-between no-print">
          <h3 className="text-base font-bold text-slate-900">Collection Receipt (Parchi)</h3>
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
          {collection.status === 'cancelled' && (
            <div className="mb-3 rounded-lg border-2 border-red-600 bg-red-50 py-1.5 text-center text-sm font-extrabold tracking-widest text-red-700">
              CANCELLED
            </div>
          )}

          <div className="border-b border-dashed border-slate-300 pb-3 text-center">
            <div className="text-lg font-extrabold tracking-wide">SMART DAIRY</div>
            <div className="text-[11px] font-semibold text-slate-600">
              Lohra, Harnaut • Owner: Aakash Kumar (8217602336)
            </div>
            <div className="text-xs text-slate-500">Milk Collection Receipt</div>
            <div className="mt-1 text-xs font-bold">{collection.slipNumber}</div>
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
              <span className="text-slate-600">Quantity (Litre):</span>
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

        <div className="mt-4 grid grid-cols-3 gap-2 no-print">
          <button
            type="button"
            onClick={() => window.print()}
            className="flex items-center justify-center gap-1.5 rounded-xl bg-[#0F5132] px-3 py-2.5 text-xs font-bold text-white hover:bg-emerald-800"
          >
            <Printer className="h-4 w-4" />
            Print
          </button>
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"
          >
            <MessageCircle className="h-4 w-4" />
            WhatsApp
          </a>
          <a
            href={smsUrl}
            className="flex items-center justify-center gap-1.5 rounded-xl bg-slate-800 px-3 py-2.5 text-xs font-bold text-white hover:bg-slate-900"
          >
            <MessageSquare className="h-4 w-4" />
            SMS
          </a>
        </div>
      </div>
    </div>
  );
}
