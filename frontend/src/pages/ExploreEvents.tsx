import { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, RotateCcw } from 'lucide-react';
import api, { getApiErrorMessage } from '../services/api.ts';
import { toast } from 'sonner';
import EventCard from '../components/events/EventCard.tsx';
import { EVENT_CATEGORIES } from '../utils/formatters.ts';
import type { Event } from '../types.ts';

export default function ExploreEvents() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [q, setQ] = useState(searchParams.get('q') || '');
  const [venue, setVenue] = useState(searchParams.get('venue') || '');
  const [category, setCategory] = useState(searchParams.get('category') || 'All');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [minPrice, setMinPrice] = useState(searchParams.get('minPrice') || '');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') || '');
  const [sortBy, setSortBy] = useState('dateTime');
  const [order, setOrder] = useState('asc');
  const [page, setPage] = useState(1);

  const [events, setEvents] = useState<Event[]>([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);

  const fetchEvents = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string | number> = { page, limit: 9, sortBy, order };
      if (q.trim()) params.q = q.trim();
      if (venue.trim()) params.venue = venue.trim();
      if (category !== 'All') params.category = category;
      if (startDate) params.startDate = new Date(`${startDate}T00:00:00`).toISOString();
      if (endDate) params.endDate = new Date(`${endDate}T23:59:59.999`).toISOString();
      if (minPrice) params.minPrice = minPrice;
      if (maxPrice) params.maxPrice = maxPrice;

      const res = await api.get<{ events: Event[]; pagination: typeof pagination }>('/events/search', { params });
      setEvents(res.data.events || []);
      setPagination(res.data.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Unable to load events.'));
    } finally {
      setLoading(false);
    }
  }, [page, sortBy, order, q, venue, category, startDate, endDate]);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  const handleApply = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setPage(1);
    const nextParams: Record<string, string> = {};
    if (q.trim()) nextParams.q = q.trim();
    if (category !== 'All') nextParams.category = category;
    if (venue.trim()) nextParams.venue = venue.trim();
    if (startDate) nextParams.startDate = new Date(`${startDate}T00:00:00`).toISOString();
    if (endDate) nextParams.endDate = new Date(`${endDate}T23:59:59.999`).toISOString();
    if (minPrice) nextParams.minPrice = minPrice;
    if (maxPrice) nextParams.maxPrice = maxPrice;
    setSearchParams(nextParams);
  };

  const handleReset = () => {
    setQ('');
    setVenue('');
    setCategory('All');
    setStartDate('');
    setEndDate('');
    setMinPrice('');
    setMaxPrice('');
    setSortBy('dateTime');
    setOrder('asc');
    setPage(1);
    setSearchParams({});
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-extrabold tracking-tight text-white">Explore Events</h1>
        <p className="text-sm text-slate-400">
          Find KATA experiences by name, venue, category, date, and ticket price.
        </p>
      </div>

      <form
        onSubmit={handleApply}
        className="mt-6 rounded-2xl border border-slate-800 bg-[#0D1426] p-5 space-y-4"
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
          <div className="md:col-span-2">
            <label htmlFor="search-q" className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              Search Name or Keyword
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                id="search-q"
                type="text"
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setPage(1);
                }}
                placeholder="Concert, Summit, Design..."
                className="w-full rounded-xl border border-slate-700 bg-slate-900 pl-10 pr-3.5 py-2.5 text-sm text-white placeholder-slate-500"
              />
            </div>
          </div>

          <div>
            <label htmlFor="search-venue" className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              Venue
            </label>
            <input
              id="search-venue"
              type="text"
              value={venue}
              onChange={(e) => {
                setVenue(e.target.value);
                setPage(1);
              }}
              placeholder="City or venue..."
              className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white placeholder-slate-500"
            />
          </div>

          <div>
            <label htmlFor="search-category" className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              Category
            </label>
            <select
              id="search-category"
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white"
            >
              {EVENT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label htmlFor="filter-start" className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              From Date
            </label>
            <input
              id="filter-start"
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white"
            />
          </div>

          <div>
            <label htmlFor="filter-end" className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              To Date
            </label>
            <input
              id="filter-end"
              type="date"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white"
            />
          </div>

          <div>
            <label htmlFor="filter-sort" className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              Sort By
            </label>
            <select
              id="filter-sort"
              value={`${sortBy}:${order}`}
              onChange={(e) => {
                const [f, o] = e.target.value.split(':');
                setSortBy(f || 'dateTime');
                setOrder(o || 'asc');
                setPage(1);
              }}
              className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white"
            >
              <option value="dateTime:asc">Date: Soonest First</option>
              <option value="dateTime:desc">Date: Latest First</option>
              <option value="name:asc">Name: A to Z</option>
            </select>
          </div>
          <div>
            <label htmlFor="filter-min-price" className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              Min Price (INR)
            </label>
            <input
              id="filter-min-price"
              type="number"
              min="0"
              step="0.01"
              value={minPrice}
              onChange={(e) => {
                setMinPrice(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white"
            />
          </div>
          <div>
            <label htmlFor="filter-max-price" className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              Max Price (INR)
            </label>
            <input
              id="filter-max-price"
              type="number"
              min="0"
              step="0.01"
              value={maxPrice}
              onChange={(e) => {
                setMaxPrice(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800/80">
          <p className="text-xs text-slate-400 inline-flex items-center gap-1.5">
            <SlidersHorizontal className="h-3.5 w-3.5 text-blue-400" />
            <span>{pagination.total} matching event(s)</span>
          </p>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-300 hover:bg-white/5 hover:text-white transition"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Filters
          </button>
        </div>
      </form>

      {loading ? (
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-96 animate-pulse rounded-2xl border border-slate-800 bg-[#0D1426]" />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-800 bg-[#0D1426]/60 p-12 text-center">
          <h2 className="text-lg font-bold text-white">No events matched your filters</h2>
          <p className="mt-1 text-sm text-slate-400">Try clearing a date or price constraint.</p>
          <button
            type="button"
            onClick={handleReset}
            className="mt-5 rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-slate-900 hover:bg-slate-200 transition"
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <>
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {events.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>

          {pagination.totalPages > 1 && (
            <div className="mt-10 flex items-center justify-center gap-3">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-xl border border-slate-700 px-4 py-2 text-sm font-semibold text-slate-200 hover:bg-white/5 disabled:opacity-40"
              >
                Previous
              </button>
              <span className="text-sm text-slate-400 tabular-nums">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <button
                type="button"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="rounded-xl border border-slate-700 px-4 py-2 text-sm font-semibold text-slate-200 hover:bg-white/5 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
