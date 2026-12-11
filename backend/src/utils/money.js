import { Prisma } from '@prisma/client';

/**
 * Multiplies a ticket price by a positive integer ticket count using Prisma.Decimal
 * to eliminate IEEE-754 binary floating-point rounding drift.
 */
export function calculateBookingTotal(ticketPrice, tickets) {
  const price = new Prisma.Decimal(ticketPrice);
  return price.mul(tickets);
}

/**
 * Formats a Decimal, string, or number monetary value to fixed 2-decimal string.
 */
export function formatCurrency(amount) {
  return new Prisma.Decimal(amount).toFixed(2);
}
