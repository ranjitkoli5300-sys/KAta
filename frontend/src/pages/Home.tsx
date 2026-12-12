import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, ArrowRight, Sparkles, ShieldCheck, Zap, Calendar } from 'lucide-react';
import api, { getApiErrorMessage } from '../services/api.ts';
import EventCard from '../components/events/EventCard.tsx';
import { EVENT_CATEGORIES, formatDateTime, formatTicketPrice } from '../utils/formatters.ts';
import { toast } from 'sonner';
import type { Event } from '../types.ts';

export default function Home() {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      try {
        const params: { limit: number; category?: string } = { limit: 6 };
        if (selectedCategory !== 'All') params.category = selectedCategory;
        const res = await api.get<{ events: Event[] }>('/events', { params });
        if (active) setEvents(res.data.events || []);
      } catch (err) {
        if (active) {
          setEvents([]);
          toast.error(getApiErrorMessage(err, 'Unable to load upcoming events.'));
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [selectedCategory]);

  const handleHeroSearch = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const query = searchTerm.trim();
    navigate(query ? `/events?q=${encodeURIComponent(query)}` : '/events');
  };

  const featuredEvent = events[0] || null;

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-800/80 bg-[#080D1B]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-32 right-0 h-[420px] w-[520px] rounded-full bg-gradient-to-br from-blue-600/20 to-violet-600/20 blur-3xl"
        />
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7 space-y-6">
              <span className="inline-flex items-center gap-2 rounded-full border border-blue-500/30 bg-blue-500/10 px-3.5 py-1 text-xs font-semibold text-blue-300">
                <Sparkles className="h-3.5 w-3.5" />
                KATA · Discover Events. Book Experiences.
              </span>

              <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl leading-[1.08]">
                Live moments, reserved with{' '}
                <span className="kata-gradient-text">zero friction.</span>
              </h1>

              <p className="max-w-xl text-base sm:text-lg text-slate-300 leading-relaxed">
                Explore curated concerts, design summits, and tech gatherings with live seat inventory and instant booking protection.
              </p>

              <form onSubmit={handleHeroSearch} className="flex flex-col sm:flex-row gap-3 max-w-xl pt-1">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search events by name or venue..."
                    aria-label="Search events"
                    className="w-full min-h-[48px] rounded-xl border border-slate-700/90 bg-slate-900/90 pl-10 pr-4 text-sm text-white placeholder-slate-400 focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-6 text-sm font-semibold text-white shadow-kata-glow hover:from-blue-500 hover:to-violet-500 active:scale-[0.98] transition whitespace-nowrap"
                >
                  <span>Explore Events</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            </div>

            <div className="lg:col-span-5">
              {featuredEvent ? (
                <Link
                  to={`/events/${featuredEvent.id}`}
                  className="block group overflow-hidden rounded-2xl border border-slate-800 bg-[#0D1426] shadow-2xl hover:border-blue-500/40 transition"
                >
                  <div className="relative h-60 overflow-hidden bg-slate-900">
                    {featuredEvent.image ? (
                      <img
                        src={featuredEvent.image}
                        alt={featuredEvent.name}
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center bg-gradient-to-br from-blue-900/40 to-violet-900/40">
                        <span className="text-4xl font-extrabold tracking-widest text-white/15">KATA</span>
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0D1426] via-[#0D1426]/20 to-transparent" />
                    <span className="absolute top-4 left-4 rounded-lg bg-violet-600/90 px-3 py-1 text-xs font-bold text-white">
                      Featured Event
                    </span>
                  </div>
                  <div className="p-6">
                    <div className="flex items-center justify-between text-xs text-blue-300 font-semibold">
                      <span>{featuredEvent.category}</span>
                      <span className="tabular-nums">{featuredEvent.availableSeats} seats left</span>
                    </div>
                    <h2 className="mt-2 text-xl font-bold text-white group-hover:text-blue-300 transition">
                      {featuredEvent.name}
                    </h2>
                    <div className="mt-3 flex items-center justify-between text-sm text-slate-300">
                      <span className="inline-flex items-center gap-1.5 text-xs text-slate-400">
                        <Calendar className="h-4 w-4 text-blue-400" />
                        {formatDateTime(featuredEvent.dateTime)}
                      </span>
                      <span className="font-bold text-white tabular-nums">
                        {formatTicketPrice(featuredEvent.ticketPrice)}
                      </span>
                    </div>
                  </div>
                </Link>
              ) : (
                <div className="rounded-2xl border border-slate-800 bg-[#0D1426] p-8 space-y-5">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-500/15 text-blue-400">
                      <ShieldCheck className="h-6 w-6" />
                    </div>
                    <div>
                      <h2 className="text-base font-bold text-white">Concurrency-Safe Seating</h2>
                      <p className="text-xs text-slate-400">Row-locked PostgreSQL transactions prevent overselling.</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-500/15 text-violet-400">
                      <Zap className="h-6 w-6" />
                    </div>
                    <div>
                      <h2 className="text-base font-bold text-white">Instant Cancellations</h2>
                      <p className="text-xs text-slate-400">Cancel eligible bookings anytime before kickoff.</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Categories & Upcoming Events */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Upcoming Events
            </h2>
            <p className="mt-1.5 text-sm text-slate-400">
              Browse live inventory across our curated categories.
            </p>
          </div>

          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Event categories">
            {EVENT_CATEGORIES.map((category) => {
              const active = selectedCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => setSelectedCategory(category)}
                  className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                    active
                      ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white shadow-sm'
                      : 'border border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-700 hover:text-white'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>
        </div>

        {loading ? (
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-96 animate-pulse rounded-2xl border border-slate-800 bg-[#0D1426]"
              />
            ))}
          </div>
        ) : events.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-slate-800 bg-[#0D1426]/60 p-12 text-center">
            <h3 className="text-lg font-bold text-white">No upcoming events in this category</h3>
            <p className="mt-1 text-sm text-slate-400">
              Try another category or explore all listed events.
            </p>
            <Link
              to="/events"
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-slate-900 hover:bg-slate-200 transition"
            >
              View All Events
            </Link>
          </div>
        ) : (
          <>
            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {events.map((event) => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>
            <div className="mt-10 flex justify-center">
              <Link
                to="/events"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-6 py-3 text-sm font-semibold text-white hover:bg-slate-800 transition"
              >
                <span>Browse Full Event Catalog</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
