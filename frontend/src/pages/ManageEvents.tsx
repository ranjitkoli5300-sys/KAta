import { useEffect, useState } from 'react';
import { Plus, Search, Pencil, Trash2, Armchair } from 'lucide-react';
import { toast } from 'sonner';
import api, { getApiErrorMessage } from '../services/api.ts';
import EventFormModal from '../components/admin/EventFormModal.tsx';
import AddSeatsModal from '../components/admin/AddSeatsModal.tsx';
import { formatDateTime, formatTicketPrice } from '../utils/formatters.ts';
import type { Event, EventFormValues } from '../types.ts';

export default function ManageEvents() {
  const [events, setEvents] = useState<Event[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const [formOpen, setFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<Event | null>(null);
  const [saving, setSaving] = useState(false);

  const [seatEvent, setSeatEvent] = useState<Event | null>(null);
  const [addingSeats, setAddingSeats] = useState(false);

  const loadEvents = async () => {
    setLoading(true);
    try {
      const res = await api.get<{ events: Event[] }>('/admin/events');
      setEvents(res.data.events || []);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to load events.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEvents();
  }, []);

  const handleSaveEvent = async (payload: EventFormValues) => {
    setSaving(true);
    try {
      if (editingEvent) {
        const res = await api.put<{ event: Event }>(`/events/${editingEvent.id}`, payload);
        setEvents((prev) => prev.map((e) => (e.id === editingEvent.id ? res.data.event : e)));
        toast.success('Event updated successfully.');
      } else {
        const res = await api.post<{ event: Event }>('/events', payload);
        setEvents((prev) => [res.data.event, ...prev]);
        toast.success('Event created successfully.');
      }
      setFormOpen(false);
      setEditingEvent(null);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to save event.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteEvent = async (event: Event) => {
    if (!window.confirm(`Delete or archive "${event.name}"? Existing bookings will always be preserved.`)) {
      return;
    }
    try {
      const res = await api.delete(`/events/${event.id}`);
      setEvents((prev) => prev.filter((e) => e.id !== event.id));
      toast.success(res.data.message || 'Event removed.');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Unable to delete event.'));
    }
  };

  const handleAddSeats = async (eventId: string, seats: number) => {
    setAddingSeats(true);
    try {
      const res = await api.post<{ event: Event }>(`/events/${eventId}/add-seats`, { seats });
      setEvents((prev) => prev.map((e) => (e.id === eventId ? res.data.event : e)));
      toast.success(`Added ${seats} seat(s).`);
      setSeatEvent(null);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to add seats.'));
    } finally {
      setAddingSeats(false);
    }
  };

  const filtered = events.filter((ev) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      ev.name.toLowerCase().includes(q) ||
      ev.eventCode.toLowerCase().includes(q) ||
      ev.venue.toLowerCase().includes(q) ||
      ev.category.toLowerCase().includes(q)
    );
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white">Manage Events</h1>
          <p className="mt-1 text-sm text-slate-400">
            Create, edit, expand seating, or safely archive KATA events.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingEvent(null);
            setFormOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white hover:from-blue-500 hover:to-violet-500 transition self-start"
        >
          <Plus className="h-4 w-4" />
          Add Event
        </button>
      </div>

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by code, name, venue, or category..."
          aria-label="Search managed events"
          className="w-full rounded-xl border border-slate-700 bg-slate-900 pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-500"
        />
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-[#0D1426]">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-800 text-xs uppercase tracking-wider text-slate-400">
              <th className="p-4">Code</th>
              <th className="p-4">Event</th>
              <th className="p-4">Category</th>
              <th className="p-4">Date & Time</th>
              <th className="p-4">Admission</th>
              <th className="p-4">Seats</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70">
            {loading ? (
              <tr>
                <td colSpan={7} className="p-8 text-center text-slate-400">
                  Loading events...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-8 text-center text-slate-400">
                  No matching events found.
                </td>
              </tr>
            ) : (
              filtered.map((ev) => (
                <tr key={ev.id} className="hover:bg-white/[0.02]">
                  <td className="p-4 font-mono text-xs text-blue-300">{ev.eventCode}</td>
                  <td className="p-4">
                    <p className="font-semibold text-white">{ev.name}</p>
                    <p className="text-xs text-slate-400">{ev.venue}</p>
                  </td>
                  <td className="p-4 text-slate-300">{ev.category}</td>
                  <td className="p-4 text-xs text-slate-300">{formatDateTime(ev.dateTime)}</td>
                  <td className="p-4 font-semibold text-emerald-300">{formatTicketPrice(ev.ticketPrice)}</td>
                  <td className="p-4 tabular-nums text-slate-200">
                    {ev.availableSeats} / {ev.totalSeats}
                  </td>
                  <td className="p-4">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setSeatEvent(ev)}
                        title="Add Seats"
                        className="inline-flex items-center gap-1 rounded-lg border border-blue-500/30 bg-blue-500/10 px-2.5 py-1.5 text-xs font-semibold text-blue-300 hover:bg-blue-500/20"
                      >
                        <Armchair className="h-3.5 w-3.5" />
                        +Seats
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingEvent(ev);
                          setFormOpen(true);
                        }}
                        title="Edit Event"
                        className="rounded-lg border border-slate-700 p-1.5 text-slate-300 hover:bg-white/5 hover:text-white"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteEvent(ev)}
                        title="Delete Event"
                        className="rounded-lg border border-rose-500/30 p-1.5 text-rose-300 hover:bg-rose-500/15"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <EventFormModal
        open={formOpen}
        initialEvent={editingEvent}
        loading={saving}
        onClose={() => {
          setFormOpen(false);
          setEditingEvent(null);
        }}
        onSubmit={handleSaveEvent}
      />

      <AddSeatsModal
        event={seatEvent}
        open={Boolean(seatEvent)}
        loading={addingSeats}
        onClose={() => setSeatEvent(null)}
        onConfirm={handleAddSeats}
      />
    </div>
  );
}
