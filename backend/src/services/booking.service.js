import { AppError } from '../utils/errors.js';
import { calculateBookingTotal } from '../utils/money.js';

const TX_OPTIONS = { maxWait: 10000, timeout: 15000 };

export async function bookTickets(prisma, userId, eventId, tickets) {
  return prisma.$transaction(async (tx) => {
    // Acquire row-level lock on event row in PostgreSQL to prevent concurrent overselling
    const rows = await tx.$queryRaw`
      SELECT id, name, "dateTime", "ticketPrice", "totalSeats", "availableSeats", "isDeleted"
      FROM "events"
      WHERE id = ${eventId}
      FOR UPDATE
    `;

    const event = rows[0];
    if (!event || event.isDeleted) {
      throw new AppError(404, 'Event not found.');
    }

    if (new Date(event.dateTime) <= new Date()) {
      throw new AppError(400, 'Cannot book tickets for an event that has already started.');
    }

    if (event.availableSeats < tickets) {
      throw new AppError(
        400,
        `Insufficient seats available. Only ${event.availableSeats} seat(s) remaining.`
      );
    }

    // Atomic conditional seat decrement guard
    const updated = await tx.event.updateMany({
      where: {
        id: eventId,
        isDeleted: false,
        availableSeats: { gte: tickets },
      },
      data: {
        availableSeats: { decrement: tickets },
      },
    });

    if (updated.count !== 1) {
      throw new AppError(400, 'Insufficient seats available for this booking.');
    }

    const totalPrice = calculateBookingTotal(event.ticketPrice, tickets);

    const booking = await tx.booking.create({
      data: {
        userId,
        eventId,
        tickets,
        totalPrice,
        status: 'CONFIRMED',
      },
      include: { event: true },
    });

    return booking;
  }, TX_OPTIONS);
}

export async function getMyBookings(prisma, userId) {
  return prisma.booking.findMany({
    where: { userId },
    include: { event: true },
    orderBy: { bookedAt: 'desc' },
  });
}

export async function cancelBooking(prisma, userId, bookingId) {
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`
      SELECT id, "userId", "eventId", tickets, status
      FROM "bookings"
      WHERE id = ${bookingId}
      FOR UPDATE
    `;

    const booking = await tx.booking.findUnique({
      where: { id: bookingId },
      include: { event: true },
    });

    if (!booking) {
      throw new AppError(404, 'Booking not found.');
    }

    if (booking.userId !== userId) {
      throw new AppError(403, 'You are not authorized to cancel this booking.');
    }

    if (booking.status === 'CANCELLED') {
      throw new AppError(400, 'This booking has already been cancelled.');
    }

    if (new Date(booking.event.dateTime) <= new Date()) {
      throw new AppError(400, 'Cannot cancel a booking after the event has started.');
    }

    const updated = await tx.booking.updateMany({
      where: {
        id: bookingId,
        status: 'CONFIRMED',
      },
      data: {
        status: 'CANCELLED',
        cancelledAt: new Date(),
      },
    });

    if (updated.count !== 1) {
      throw new AppError(400, 'This booking has already been cancelled.');
    }

    await tx.event.update({
      where: { id: booking.eventId },
      data: {
        availableSeats: { increment: booking.tickets },
      },
    });

    return tx.booking.findUnique({
      where: { id: bookingId },
      include: { event: true },
    });
  }, TX_OPTIONS);
}
