import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import type { SubmitHandler } from 'react-hook-form';
import { X } from 'lucide-react';
import { EVENT_CATEGORIES } from '../../utils/formatters.ts';
import type { Event, EventFormValues } from '../../types.ts';

const eventFormSchema = z.object({
  eventCode: z.string().trim().min(2, 'Event code is required').max(40),
  name: z.string().trim().min(2, 'Event name is required').max(150),
  description: z.string().trim().min(5, 'Description must be at least 5 characters').max(3000),
  venue: z.string().trim().min(2, 'Venue is required').max(200),
  category: z.string().trim().min(2, 'Category is required'),
  dateTime: z.string().min(1, 'Date and time is required'),
  ticketPrice: z.coerce
    .number()
    .finite()
    .min(0, 'Ticket price cannot be negative')
    .max(99999999.99, 'Ticket price is too large')
    .refine((value) => Math.abs(value * 100 - Math.round(value * 100)) < 1e-8, 'Use up to 2 decimal places'),
  totalSeats: z.coerce.number().int('Must be a whole number').min(1, 'At least 1 seat required'),
  image: z.string().trim().url('Enter a valid URL').or(z.literal('')).optional(),
});

function toDateTimeLocal(iso: string) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(
    d.getMinutes()
  )}`;
}

interface EventFormModalProps {
  open: boolean;
  initialEvent: Event | null;
  loading: boolean;
  onClose: () => void;
  onSubmit: (values: EventFormValues) => void;
}

export default function EventFormModal({ open, initialEvent, loading, onClose, onSubmit }: EventFormModalProps) {
  const isEditing = Boolean(initialEvent);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<z.infer<typeof eventFormSchema>>({
    resolver: zodResolver(eventFormSchema),
    defaultValues: {
      eventCode: '',
      name: '',
      description: '',
      venue: '',
      category: 'Music',
      dateTime: '',
      ticketPrice: 0,
      totalSeats: 100,
      image: '',
    },
  });

  useEffect(() => {
    if (open) {
      if (initialEvent) {
        reset({
          eventCode: initialEvent.eventCode || '',
          name: initialEvent.name || '',
          description: initialEvent.description || '',
          venue: initialEvent.venue || '',
          category: initialEvent.category || 'Music',
          dateTime: toDateTimeLocal(initialEvent.dateTime),
          ticketPrice: Number(initialEvent.ticketPrice),
          totalSeats: initialEvent.totalSeats || 100,
          image: initialEvent.image || '',
        });
      } else {
        reset({
          eventCode: '',
          name: '',
          description: '',
          venue: '',
          category: 'Music',
          dateTime: '',
          ticketPrice: 0,
          totalSeats: 100,
          image: '',
        });
      }
    }
  }, [open, initialEvent, reset]);

  if (!open) return null;

  const submitForm: SubmitHandler<z.infer<typeof eventFormSchema>> = (values) => {
    onSubmit({
      ...values,
      dateTime: new Date(values.dateTime).toISOString(),
      totalSeats: Number(values.totalSeats),
    });
  };

  const categories = EVENT_CATEGORIES.filter((c) => c !== 'All');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-modal-title"
    >
      <div className="my-8 w-full max-w-2xl rounded-2xl border border-slate-800 bg-[#0D1426] p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <h2 id="event-modal-title" className="text-xl font-bold text-white">
            {isEditing ? 'Edit Event' : 'Create New Event'}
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

        <form onSubmit={handleSubmit(submitForm)} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="ev-code" className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                Event Code
              </label>
              <input
                id="ev-code"
                {...register('eventCode')}
                placeholder="KATA-TECH-01"
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white placeholder-slate-500"
              />
              {errors.eventCode && <p className="mt-1 text-xs text-rose-400">{errors.eventCode.message}</p>}
            </div>

            <div>
              <label htmlFor="ev-category" className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                Category
              </label>
              <select
                id="ev-category"
                {...register('category')}
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              {errors.category && <p className="mt-1 text-xs text-rose-400">{errors.category.message}</p>}
            </div>
          </div>

          <div>
            <label htmlFor="ev-name" className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
              Event Name
            </label>
            <input
              id="ev-name"
              {...register('name')}
              placeholder="KATA Global Design Summit"
              className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white placeholder-slate-500"
            />
            {errors.name && <p className="mt-1 text-xs text-rose-400">{errors.name.message}</p>}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="ev-venue" className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                Venue
              </label>
              <input
                id="ev-venue"
                {...register('venue')}
                placeholder="Moscone Center, San Francisco"
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white placeholder-slate-500"
              />
              {errors.venue && <p className="mt-1 text-xs text-rose-400">{errors.venue.message}</p>}
            </div>

            <div>
              <label htmlFor="ev-datetime" className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                Date & Time
              </label>
              <input
                id="ev-datetime"
                type="datetime-local"
                {...register('dateTime')}
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white"
              />
              {errors.dateTime && <p className="mt-1 text-xs text-rose-400">{errors.dateTime.message}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="ev-price" className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                Ticket Price (INR)
              </label>
              <input
                id="ev-price"
                type="number"
                min="0"
                max="99999999.99"
                step="0.01"
                {...register('ticketPrice')}
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white tabular-nums"
              />
              {errors.ticketPrice && <p className="mt-1 text-xs text-rose-400">{errors.ticketPrice.message}</p>}
            </div>
            <div>
              <label htmlFor="ev-seats" className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                Total Seats
              </label>
              <input
                id="ev-seats"
                type="number"
                min="1"
                {...register('totalSeats')}
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white tabular-nums"
              />
              {errors.totalSeats && <p className="mt-1 text-xs text-rose-400">{errors.totalSeats.message}</p>}
            </div>
            <p className="self-end pb-3 text-xs text-slate-400">
              Bookings confirm instantly. No payment is collected.
            </p>
          </div>

          <div>
            <label htmlFor="ev-image" className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
              Banner Image URL (Optional)
            </label>
            <input
              id="ev-image"
              {...register('image')}
              placeholder="https://images.unsplash.com/..."
              className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white placeholder-slate-500"
            />
            {errors.image && <p className="mt-1 text-xs text-rose-400">{errors.image.message}</p>}
          </div>

          <div>
            <label htmlFor="ev-desc" className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
              Description
            </label>
            <textarea
              id="ev-desc"
              rows={3}
              {...register('description')}
              placeholder="Describe the experience, lineup, and schedule..."
              className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white placeholder-slate-500"
            />
            {errors.description && <p className="mt-1 text-xs text-rose-400">{errors.description.message}</p>}
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="rounded-xl border border-slate-700 px-4 py-2.5 text-sm font-semibold text-slate-200 hover:bg-white/5"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white hover:from-blue-500 hover:to-violet-500 disabled:opacity-60"
            >
              {loading ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Event'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
