import { AlertTriangle, X } from 'lucide-react';
import { formatMoney, formatDateTime } from '../../utils/formatters.ts';
import type { Booking } from '../../types.ts';

interface CancelBookingModalProps {
  booking: Booking | null;
  open: boolean;
  loading: boolean;
  onClose: () => void;
  onConfirm: (booking: Booking) => void;
}

export default function CancelBookingModal({ booking, open, loading, onClose, onConfirm }: CancelBookingModalProps) {
  if (!open || !booking) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cancel-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-[#0D1426] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-500/15 text-rose-400 border border-rose-500/30">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <h2 id="cancel-modal-title" className="text-lg font-bold text-white">
                Cancel Reservation
              </h2>
              <p className="text-xs text-slate-400">This action cannot be undone</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/5 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 rounded-xl border border-slate-800 bg-slate-900/60 p-4 space-y-2 text-sm">
          <p className="font-semibold text-white">{booking.event?.name}</p>
          <p className="text-xs text-slate-400">{formatDateTime(booking.event?.dateTime)}</p>
          <div className="flex items-center justify-between pt-2 border-t border-slate-800 text-xs text-slate-300">
            <span>Tickets to restore: {booking.tickets}</span>
            <span className="font-bold text-white tabular-nums">{formatMoney(booking.totalPrice)}</span>
          </div>
        </div>

        <p className="mt-4 text-sm text-slate-300">
          Your {booking.tickets} seat(s) will be immediately released back to available event inventory.
        </p>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="rounded-xl border border-slate-700 px-4 py-2.5 text-sm font-semibold text-slate-200 hover:bg-white/5"
          >
            Keep Booking
          </button>
          <button
            type="button"
            onClick={() => onConfirm(booking)}
            disabled={loading}
            className="rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-rose-500 disabled:opacity-60"
          >
            {loading ? 'Cancelling...' : 'Confirm Cancellation'}
          </button>
        </div>
      </div>
    </div>
  );
}
