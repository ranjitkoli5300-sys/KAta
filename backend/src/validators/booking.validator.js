import { z } from 'zod';

export const bookTicketsSchema = z.object({
  tickets: z
    .number({ invalid_type_error: 'Ticket quantity must be a whole number' })
    .int('Ticket quantity must be a whole number')
    .min(1, 'Minimum ticket quantity is 1')
    .max(50, 'Maximum 50 tickets per booking'),
});

export const verifyPaymentSchema = z.object({
  razorpay_order_id: z.string().trim().min(1),
  razorpay_payment_id: z.string().trim().min(1),
  razorpay_signature: z.string().trim().min(1),
});
