import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, MapPin, Ticket, XCircle, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';
import api, { getApiErrorMessage } from '../services/api.ts';
import CancelBookingModal from '../components/bookings/CancelBookingModal.tsx';
import { formatMoney, formatDateTime, isEventPast } from '../utils/formatters.ts';
import type { Booking } from '../types.ts';

export default function MyBookings() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const loadBookings = async () => {
    setLoading(true);
    try {
      const res = await api.get<{ bookings: Booking[] }>('/bookings/me');
      setBookings(res.data.bookings || []);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Unable to load your bookings.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBookings();
  }, []);

  const handleConfirmCancel = async (booking: Booking) => {
    setCancelling(true);
    try {
      const res = await api.post<{ booking: Booking }>(`/bookings/${booking.id}/cancel`);
      setBookings((prev) =>
        prev.map((item) => (item.id === booking.id ? res.data.booking : item))
      );
      toast.success('Booking cancelled and seats restored.');
      setSelectedBooking(null);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to cancel booking.'));
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white">My Bookings</h1>
          <p className="mt-1 text-sm text-slate-400">
            Track your reservations and booking values. Amounts are recorded; no payment is collected.
          </p>
        </div>
        <Link
          to="/events"
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-4 py-2.5 text-sm font-semibold text-white hover:from-blue-500 hover:to-violet-500 transition self-start"
        >
          <span>Discover More Events</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {loading ? (
        <div className="mt-8 space-y-4">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-36 animate-pulse rounded-2xl border border-slate-800 bg-[#0D1426]" />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-slate-800 bg-[#0D1426]/60 p-12 text-center">
          <Ticket className="mx-auto h-10 w-10 text-slate-500" />
          <h2 className="mt-4 text-lg font-bold text-white">No bookings yet</h2>
          <p className="mt-1 text-sm text-slate-400">
            Explore upcoming events on KATA and reserve your first seat.
          </p>
          <Link
            to="/events"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-slate-900"
          >
            Explore Events
          </Link>
        </div>
      ) : (
        <div className="mt-8 space-y-4">
          {bookings.map((booking) => {
            const event = booking.event;
            const isConfirmed = booking.status === 'CONFIRMED';
            const isPending = booking.status === 'PENDING_PAYMENT';
            const started = isEventPast(event?.dateTime);
            const canCancel = isConfirmed && !started;

            return (
              <div
                key={booking.id}
                className="rounded-2xl border border-slate-800 bg-[#0D1426] p-5 sm:p-6 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between"
              >
                <div className="space-y-3 flex-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span
                      className={`rounded-lg px-2.5 py-1 text-xs font-bold uppercase tracking-wider ${
                        isConfirmed
                          ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                          : isPending
                          ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                          : 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                      }`}
                    >
                      {isPending ? 'PENDING PAYMENT' : booking.status}
                    </span>
                    <span className="font-mono text-xs text-slate-400">
                      Booking ID: {booking.id.slice(0, 8).toUpperCase()}
                    </span>
                    {event?.eventCode && (
                      <span className="font-mono text-xs text-blue-300 bg-blue-500/10 px-2 py-0.5 rounded border border-blue-500/20">
                        {event.eventCode}
                      </span>
                    )}
                  </div>

                  <div>
                    <Link
                      to={`/events/${event?.id ?? ''}`}
                      className="text-xl font-bold text-white hover:text-blue-300 transition"
                    >
                      {event?.name || 'Event'}
                    </Link>
                    <div className="mt-2 flex flex-wrap gap-4 text-xs text-slate-300">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-4 w-4 text-blue-400" />
                        {formatDateTime(event?.dateTime)}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-4 w-4 text-violet-400" />
                        {event?.venue}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-6 border-t border-slate-800 pt-4 lg:border-t-0 lg:pt-0">
                  <div>
                    <p className="text-xs text-slate-400">Tickets</p>
                    <p className="text-base font-bold text-white tabular-nums">{booking.tickets}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-400">Booking amount</p>
                    <p className="text-base font-bold text-white tabular-nums">
                      {Number(booking.totalPrice) === 0 ? 'Free' : formatMoney(booking.totalPrice)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-400">Booked On</p>
                    <p className="text-xs font-medium text-slate-300">{formatDateTime(booking.bookedAt)}</p>
                  </div>

                  {isConfirmed && (
                    <>
                      <button
                        type="button"
                        disabled={!canCancel}
                        onClick={() => setSelectedBooking(booking)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 disabled:opacity-40 disabled:cursor-not-allowed transition"
                      >
                        <XCircle className="h-4 w-4" />
                        {started ? 'Event Started' : 'Cancel Booking'}
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <CancelBookingModal
        booking={selectedBooking}
        open={Boolean(selectedBooking)}
        loading={cancelling}
        onClose={() => setSelectedBooking(null)}
        onConfirm={handleConfirmCancel}
      />
    </div>
  );
}
