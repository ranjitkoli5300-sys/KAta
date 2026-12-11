import { z } from 'zod';

const priceField = z
  .union([z.number(), z.string()])
  .transform((v) => String(v).trim())
  .refine(
    (v) => /^\d+(\.\d{1,2})?$/.test(v) && Number(v) >= 0,
    'Ticket price must be a non-negative amount with up to 2 decimal places'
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
  ticketPrice: priceField,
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
    ticketPrice: priceField.optional(),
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
