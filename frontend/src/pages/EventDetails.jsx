import { useEffect, useState } from 'react';
import { useParams, useNavigate, useLocation, Link } from 'react-router-dom';
import { Calendar, MapPin, Users, Tag, Minus, Plus, ArrowLeft, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import api, { getApiErrorMessage } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { ENV } from '../utils/env.js';
import { formatMoney, formatDateTime, isEventPast, isEventSoldOut } from '../utils/formatters.js';

function loadRazorpayScript() {
  if (window.Razorpay) return Promise.resolve(true);

  return new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => {
      script.remove();
      resolve(false);
    };
    document.body.appendChild(script);
  });
}

export default function EventDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tickets, setTickets] = useState(1);
  const [bookingLoading, setBookingLoading] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      try {
        const res = await api.get(`/events/${id}`);
        if (active) setEvent(res.data.event);
      } catch (err) {
        if (active) {
          toast.error(getApiErrorMessage(err, 'Event could not be loaded.'));
          setEvent(null);
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="h-96 animate-pulse rounded-2xl border border-slate-800 bg-[#0D1426]" />
      </div>
    );
  }

  if (!event) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h1 className="text-2xl font-bold text-white">Event Not Found</h1>
        <p className="mt-2 text-sm text-slate-400">This event may have been removed or archived.</p>
        <Link
          to="/events"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Explore Events
        </Link>
      </div>
    );
  }

  const past = isEventPast(event.dateTime);
  const soldOut = isEventSoldOut(event);
  const bookingDisabled = past || soldOut || bookingLoading;
  const maxSelectable = Math.min(50, Math.max(1, event.availableSeats));
  const computedTotal = (Number(event.ticketPrice) * tickets).toFixed(2);

  const handleBookNow = async () => {
    if (!user) {
      toast.info('Please sign in to complete your ticket reservation.');
      navigate('/login', { state: { from: location } });
      return;
    }

    setBookingLoading(true);
    let order;
    let reservationCancelled = false;
    let paymentResolved = false;
    const releaseReservation = async () => {
      if (!order?.bookingId || reservationCancelled) return;
      await api.post(`/bookings/${order.bookingId}/cancel-pending-payment`);
      reservationCancelled = true;
    };

    try {
      const res = await api.post(`/events/${event.id}/payment-order`, { tickets });
      order = res.data;
      if (!ENV.RAZORPAY_KEY_ID || ENV.RAZORPAY_KEY_ID !== order.keyId) {
        await releaseReservation();
        throw new Error('Razorpay key is missing or does not match the backend configuration.');
      }

      const loaded = await loadRazorpayScript();
      if (!loaded) {
        await releaseReservation();
        throw new Error('Razorpay Checkout could not be loaded. Please try again.');
      }

      const checkout = new window.Razorpay({
        key: order.keyId,
        amount: order.order.amount,
        currency: order.order.currency,
        name: 'KATA Events',
        description: `${tickets} ticket(s) for ${event.name}`,
        order_id: order.order.id,
        prefill: { name: user.name, email: user.email },
        notes: { bookingId: order.bookingId, eventCode: event.eventCode },
        handler: async (paymentResponse) => {
          paymentResolved = true;
          setBookingLoading(true);
          try {
            const verified = await api.post('/bookings/verify-payment', paymentResponse);
            if (!verified.data.emailSent) {
              toast.error(verified.data.message || 'Payment succeeded, but ticket email could not be sent.');
            } else {
              toast.success(`Payment confirmed. Ticket details were emailed to you.`);
            }
            navigate('/my-bookings');
          } catch (err) {
            toast.error(getApiErrorMessage(err, 'Payment could not be verified. Contact support with your payment ID.'));
          } finally {
            setBookingLoading(false);
          }
        },
        modal: {
          ondismiss: async () => {
            if (!paymentResolved && order?.bookingId) {
              try {
                await releaseReservation();
              } catch (err) {
                toast.error(getApiErrorMessage(err, 'Could not release the reserved seats.'));
              }
            }
            setBookingLoading(false);
          },
        },
        theme: { color: '#4f46e5' },
      });

      checkout.on('payment.failed', async (failure) => {
        paymentResolved = true;
        try {
          await releaseReservation();
        } catch (err) {
          toast.error(getApiErrorMessage(err, 'Could not release the reserved seats.'));
        }
        toast.error(failure.error?.description || 'Payment failed. Please try again.');
        setBookingLoading(false);
      });

      checkout.open();
    } catch (err) {
      if (order?.bookingId && !reservationCancelled) {
        try {
          await releaseReservation();
        } catch (cleanupError) {
          toast.error(
            `${getApiErrorMessage(cleanupError, 'Seat release failed.')}. The reservation expires automatically after 15 minutes.`
          );
        }
      }
      toast.error(getApiErrorMessage(err, 'Unable to complete booking.'));
    } finally {
      setBookingLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to="/events"
        className="inline-flex items-center gap-2 text-sm font-medium text-slate-400 hover:text-white transition"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Events
      </Link>

      <div className="mt-6 overflow-hidden rounded-2xl border border-slate-800 bg-[#0D1426] shadow-2xl">
        <div className="relative h-72 sm:h-96 w-full bg-gradient-to-br from-navy-800 to-violet-950">
          {event.image ? (
            <img src={event.image} alt={event.name} className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full items-center justify-center bg-gradient-to-br from-blue-900/40 to-violet-900/40">
              <span className="text-5xl font-extrabold tracking-widest text-white/15">KATA</span>
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#0D1426] via-[#0D1426]/40 to-transparent" />
          <div className="absolute bottom-6 left-6 right-6 flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-lg bg-blue-600/90 px-3 py-1 text-xs font-bold text-white">
                  {event.category}
                </span>
                <span className="rounded-lg bg-slate-900/90 px-3 py-1 font-mono text-xs text-slate-300 border border-slate-700">
                  {event.eventCode}
                </span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
                {event.name}
              </h1>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-8 p-6 sm:p-8 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 flex items-start gap-3">
                <Calendar className="h-5 w-5 text-blue-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Date & Time</p>
                  <p className="mt-1 text-sm font-semibold text-white">{formatDateTime(event.dateTime)}</p>
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 flex items-start gap-3">
                <MapPin className="h-5 w-5 text-violet-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Venue</p>
                  <p className="mt-1 text-sm font-semibold text-white">{event.venue}</p>
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 flex items-start gap-3">
                <Tag className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Ticket Price</p>
                  <p className="mt-1 text-sm font-bold text-white tabular-nums">
                    {formatMoney(event.ticketPrice)} per ticket
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 flex items-start gap-3">
                <Users className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Availability</p>
                  <p className="mt-1 text-sm font-semibold text-white tabular-nums">
                    {event.availableSeats} of {event.totalSeats} seats remaining
                  </p>
                </div>
              </div>
            </div>

            <div>
              <h2 className="text-lg font-bold text-white">About this event</h2>
              <p className="mt-2 text-sm sm:text-base text-slate-300 leading-relaxed whitespace-pre-line">
                {event.description}
              </p>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 space-y-5">
              <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                <span className="text-sm font-semibold text-slate-300">Price per ticket</span>
                <span className="text-2xl font-extrabold text-white tabular-nums">
                  {formatMoney(event.ticketPrice)}
                </span>
              </div>

              <div>
                <span className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                  Select Tickets
                </span>
                <div className="flex items-center justify-between rounded-xl border border-slate-700 bg-slate-950 p-2">
                  <button
                    type="button"
                    aria-label="Decrease tickets"
                    disabled={tickets <= 1 || past || soldOut}
                    onClick={() => setTickets((t) => Math.max(1, t - 1))}
                    className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-800 bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-40"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="text-lg font-bold text-white tabular-nums" data-testid="ticket-count">
                    {tickets}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase tickets"
                    disabled={tickets >= maxSelectable || past || soldOut}
                    onClick={() => setTickets((t) => Math.min(maxSelectable, t + 1))}
                    className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-800 bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-40"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between rounded-xl bg-white/5 px-4 py-3 border border-slate-800">
                <span className="text-sm font-medium text-slate-300">Total Amount</span>
                <span data-testid="booking-total" className="text-2xl font-extrabold text-blue-300 tabular-nums">
                  {formatMoney(computedTotal)}
                </span>
              </div>

              <button
                type="button"
                disabled={bookingDisabled}
                onClick={handleBookNow}
                className="w-full min-h-[48px] rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-5 py-3 text-sm font-bold text-white shadow-kata-glow hover:from-blue-500 hover:to-violet-500 active:scale-[0.98] transition disabled:cursor-not-allowed disabled:from-slate-800 disabled:to-slate-800 disabled:text-slate-500 disabled:shadow-none"
              >
                {past
                  ? 'Event Has Already Started'
                  : soldOut
                  ? 'Sold Out'
                  : bookingLoading
                  ? 'Confirming Reservation...'
                  : user
                  ? 'Book Now'
                  : 'Sign In to Book'}
              </button>

              <p className="flex items-center justify-center gap-2 text-xs text-slate-400">
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                        Secure Razorpay checkout · Seat held for 15 minutes
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
