import { useState } from 'react';
import type { FormEvent } from 'react';
import { Plus, X } from 'lucide-react';
import type { Event } from '../../types.ts';

interface AddSeatsModalProps {
  event: Event | null;
  open: boolean;
  loading: boolean;
  onClose: () => void;
  onConfirm: (eventId: string, seats: number) => void;
}

export default function AddSeatsModal({ event, open, loading, onClose, onConfirm }: AddSeatsModalProps) {
  const [seats, setSeats] = useState('20');
  const [error, setError] = useState('');

  if (!open || !event) return null;

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const num = Number(seats);
    if (!Number.isInteger(num) || num < 1) {
      setError('Enter a positive whole number of seats.');
      return;
    }
    setError('');
    onConfirm(event.id, num);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-seats-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-[#0D1426] p-6 shadow-2xl">
        <div className="flex items-center justify-between">
          <h2 id="add-seats-title" className="text-lg font-bold text-white">
            Add Seats
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/5 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-2 text-sm text-slate-300">{event.name}</p>
        <p className="text-xs text-slate-400 tabular-nums">
          Current capacity: {event.availableSeats} available / {event.totalSeats} total
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="seats-to-add" className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
              Additional Seats
            </label>
            <input
              id="seats-to-add"
              type="number"
              min="1"
              step="1"
              value={seats}
              onChange={(e) => setSeats(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white tabular-nums"
            />
            {error && <p className="mt-1 text-xs text-rose-400">{error}</p>}
          </div>

          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="rounded-xl border border-slate-700 px-4 py-2 text-sm font-semibold text-slate-200 hover:bg-white/5"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-4 py-2 text-sm font-semibold text-white hover:from-blue-500 hover:to-violet-500 disabled:opacity-60"
            >
              <Plus className="h-4 w-4" />
              {loading ? 'Adding...' : 'Add Seats'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
