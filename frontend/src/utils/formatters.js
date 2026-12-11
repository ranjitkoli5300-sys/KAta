export function formatMoney(amount) {
  const num = Number(amount || 0);
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}

export function formatDateTime(dateInput) {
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

export function formatShortDate(dateInput) {
  if (!dateInput) return 'TBA';
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return 'TBA';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

export function isEventPast(dateInput) {
  if (!dateInput) return false;
  return new Date(dateInput).getTime() <= Date.now();
}

export function isEventSoldOut(event) {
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
