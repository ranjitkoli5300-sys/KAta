import type { Event } from '../types.ts';

export function formatMoney(amount: string | number | null | undefined) {
  const num = Number(amount || 0);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}

export function formatTicketPrice(amount: string | number | null | undefined) {
  return Number(amount || 0) === 0 ? 'Free' : formatMoney(amount);
}

export function formatDateTime(dateInput: string | number | Date | null | undefined) {
  if (!dateInput) return 'TBA';
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return 'TBA';
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export function formatShortDate(dateInput: string | number | Date | null | undefined) {
  if (!dateInput) return 'TBA';
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return 'TBA';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

export function isEventPast(dateInput: string | number | Date | null | undefined) {
  if (!dateInput) return false;
  return new Date(dateInput).getTime() <= Date.now();
}

export function isEventSoldOut(event: Pick<Event, 'availableSeats'> | null | undefined) {
  return !event || Number(event.availableSeats) <= 0;
}

export const EVENT_CATEGORIES = [
  'All',
  'Music',
  'Technology',
  'Design',
  'Business',
  'Arts',
  'Sports',
];
