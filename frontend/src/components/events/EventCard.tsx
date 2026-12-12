import { Link } from 'react-router-dom';
import { Calendar, MapPin, Users, ArrowRight } from 'lucide-react';
import { formatDateTime, formatTicketPrice, isEventPast, isEventSoldOut } from '../../utils/formatters.ts';
import type { Event } from '../../types.ts';

export default function EventCard({ event }: { event: Event }) {
  const past = isEventPast(event.dateTime);
  const soldOut = isEventSoldOut(event);
  const lowSeats = !soldOut && event.availableSeats <= Math.max(5, Math.floor(event.totalSeats * 0.15));

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-800/90 bg-[#0D1426] shadow-kata-card transition duration-300 hover:-translate-y-1 hover:border-blue-500/40">
      <div className="relative h-48 w-full overflow-hidden bg-gradient-to-br from-navy-800 via-indigo-950 to-violet-950">
        {event.image ? (
          <img
            src={event.image}
            alt={event.name}
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-blue-900/40 via-slate-900 to-violet-900/40">
            <span className="text-3xl font-extrabold tracking-widest text-white/15">KATA</span>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0D1426] via-transparent to-transparent" />
        <div className="absolute top-3 left-3 flex items-center gap-2">
          <span className="rounded-lg bg-[#070B16]/85 px-2.5 py-1 text-xs font-semibold text-blue-300 backdrop-blur-sm border border-blue-500/25">
            {event.category}
          </span>
        </div>
        <div className="absolute top-3 right-3">
          {past ? (
            <span className="rounded-lg bg-slate-900/90 px-2.5 py-1 text-xs font-semibold text-slate-300 border border-slate-700">
              Ended
            </span>
          ) : soldOut ? (
            <span className="rounded-lg bg-rose-950/90 px-2.5 py-1 text-xs font-semibold text-rose-300 border border-rose-500/40">
              Sold Out
            </span>
          ) : lowSeats ? (
            <span className="rounded-lg bg-amber-950/90 px-2.5 py-1 text-xs font-semibold text-amber-300 border border-amber-500/40">
              {event.availableSeats} left
            </span>
          ) : (
            <span className="rounded-lg bg-emerald-950/85 px-2.5 py-1 text-xs font-semibold text-emerald-300 border border-emerald-500/35">
              Available
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-lg font-bold text-white leading-snug line-clamp-2 group-hover:text-blue-300 transition-colors">
            {event.name}
          </h3>
          <span className="shrink-0 rounded-lg bg-white/5 px-2.5 py-1 text-sm font-bold text-white tabular-nums border border-slate-700/70">
            {formatTicketPrice(event.ticketPrice)}
          </span>
        </div>

        <div className="mt-4 space-y-2 text-xs text-slate-300">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-blue-400 shrink-0" />
            <span className="truncate">{formatDateTime(event.dateTime)}</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-violet-400 shrink-0" />
            <span className="truncate">{event.venue}</span>
          </div>
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-emerald-400 shrink-0" />
            <span className="tabular-nums">
              {event.availableSeats} / {event.totalSeats} seats available
            </span>
          </div>
        </div>

        <div className="mt-5 pt-4 border-t border-slate-800/80 flex items-center gap-2.5">
          <Link
            to={`/events/${event.id}`}
            className="flex-1 inline-flex items-center justify-center rounded-xl border border-slate-700 bg-slate-900/70 px-3 py-2.5 text-xs font-semibold text-slate-200 hover:bg-slate-800 hover:text-white transition"
          >
            View Details
          </Link>
          <Link
            to={`/events/${event.id}`}
            aria-disabled={past || soldOut}
            className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-semibold transition ${
              past || soldOut
                ? 'bg-slate-800 text-slate-500 cursor-not-allowed pointer-events-none'
                : 'bg-gradient-to-r from-blue-600 to-violet-600 text-white hover:from-blue-500 hover:to-violet-500 active:scale-[0.98]'
            }`}
          >
            <span>{past ? 'Ended' : soldOut ? 'Sold Out' : 'Book'}</span>
            {!past && !soldOut && <ArrowRight className="h-3.5 w-3.5" />}
          </Link>
        </div>
      </div>
    </article>
  );
}
