import { z } from 'zod';

const moneySchema = z.preprocess(
  (value) => (typeof value === 'number' && Number.isFinite(value) ? String(value) : value),
  z
    .string()
    .trim()
    .regex(/^\d{1,8}(?:\.\d{1,2})?$/, 'Ticket price must be a non-negative amount with up to 2 decimal places')
    .transform(Number)
);

const optionalMoneyQuerySchema = z.preprocess(
  (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
  moneySchema.optional()
);

const optionalPositiveIntegerQuerySchema = z.preprocess(
  (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
  z.coerce.number().int().min(1).optional()
);

const optionalDateQuerySchema = z.preprocess(
  (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
  z.coerce.date().optional()
);

export const upcomingEventsQuerySchema = z.object({
  category: z.string().trim().max(60).optional(),
  page: optionalPositiveIntegerQuerySchema,
  limit: z.preprocess(
    (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
    z.coerce.number().int().min(1).max(50).optional()
  ),
  sortBy: z.enum(['dateTime', 'name', 'createdAt']).optional(),
  order: z.enum(['asc', 'desc']).optional(),
});

export const eventSearchQuerySchema = z
  .object({
    q: z.string().trim().max(200).optional(),
    venue: z.string().trim().max(200).optional(),
    category: z.string().trim().max(60).optional(),
    startDate: optionalDateQuerySchema,
    endDate: optionalDateQuerySchema,
    minPrice: optionalMoneyQuerySchema,
    maxPrice: optionalMoneyQuerySchema,
    page: optionalPositiveIntegerQuerySchema,
    limit: z.preprocess(
      (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
      z.coerce.number().int().min(1).max(50).optional()
    ),
    sortBy: z.enum(['dateTime', 'name', 'createdAt']).optional(),
    order: z.enum(['asc', 'desc']).optional(),
    includePast: z.enum(['true', 'false']).optional(),
  })
  .refine(
    ({ minPrice, maxPrice }) => minPrice === undefined || maxPrice === undefined || minPrice <= maxPrice,
    { message: 'Minimum price cannot exceed maximum price', path: ['minPrice'] }
  )
  .refine(
    ({ startDate, endDate }) => startDate === undefined || endDate === undefined || startDate <= endDate,
    { message: 'Start date cannot be after end date', path: ['startDate'] }
  );

export const createEventSchema = z.object({
  eventCode: z
    .string()
    .trim()
    .min(2, 'Event code must be at least 2 characters')
    .max(40)
    .transform((v) => v.toUpperCase()),
  name: z.string().trim().min(2, 'Event name is required').max(150),
  description: z.string().trim().min(5, 'Description must be at least 5 characters').max(3000),
  venue: z.string().trim().min(2, 'Venue is required').max(200),
  category: z.string().trim().min(2, 'Category is required').max(60),
  dateTime: z.coerce.date({ invalid_type_error: 'Valid event date and time is required' }),
  ticketPrice: moneySchema,
  totalSeats: z.coerce.number().int('Total seats must be a whole number').min(1, 'Total seats must be at least 1'),
  image: z.string().trim().url('Image must be a valid URL').or(z.literal('')).optional(),
});

export const updateEventSchema = z
  .object({
    eventCode: z
      .string()
      .trim()
      .min(2)
      .max(40)
      .transform((v) => v.toUpperCase())
      .optional(),
    name: z.string().trim().min(2).max(150).optional(),
    description: z.string().trim().min(5).max(3000).optional(),
    venue: z.string().trim().min(2).max(200).optional(),
    category: z.string().trim().min(2).max(60).optional(),
    dateTime: z.coerce.date().optional(),
    ticketPrice: moneySchema.optional(),
    totalSeats: z.coerce.number().int().min(1).optional(),
    image: z.string().trim().url().or(z.literal('')).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided to update the event',
  });

export const addSeatsSchema = z.object({
  seats: z
    .number({ invalid_type_error: 'Seats must be a positive integer' })
    .int('Seats must be a whole number')
    .min(1, 'Must add at least 1 seat'),
});
