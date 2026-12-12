import { Prisma } from '@prisma/client';
import { AppError } from '../utils/errors.js';

const TX_OPTIONS = { maxWait: 10000, timeout: 15000 };

function assertBookableEvent(event, tickets) {
  if (!event || event.isDeleted) {
    throw new AppError(404, 'Event not found.');
  }
  if (new Date(event.dateTime) <= new Date()) {
    throw new AppError(400, 'Cannot book tickets for an event that has already started.');
  }
  if (event.availableSeats < tickets) {
    throw new AppError(400, `Insufficient seats available. Only ${event.availableSeats} seat(s) remaining.`);
  }
}

export async function bookTickets(prisma, userId, eventId, tickets) {
  await expirePendingBookings(prisma);

  return prisma.$transaction(async (tx) => {
    const rows = await tx.$queryRaw`
      SELECT id, "dateTime", "availableSeats", "isDeleted"
      FROM "events"
      WHERE id = ${eventId}
      FOR UPDATE
    `;
    const event = rows[0];
    assertBookableEvent(event, tickets);

    const updated = await tx.event.updateMany({
      where: {
        id: eventId,
        isDeleted: false,
        availableSeats: { gte: tickets },
      },
      data: { availableSeats: { decrement: tickets } },
    });
    if (updated.count !== 1) {
      throw new AppError(400, 'Insufficient seats available for this booking.');
    }

    return tx.booking.create({
      data: {
        userId,
        eventId,
        tickets,
        totalPrice: new Prisma.Decimal(0),
        status: 'CONFIRMED',
        bookedAt: new Date(),
      },
      include: { event: true },
    });
  }, TX_OPTIONS);
}

export async function expirePendingBookings(prisma, now = new Date()) {
  const expired = await prisma.booking.findMany({
    where: { status: 'PENDING_PAYMENT', paymentExpiresAt: { lte: now } },
  });
  let released = 0;

  for (const candidate of expired) {
    const wasReleased = await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`
        SELECT id FROM "bookings" WHERE id = ${candidate.id} FOR UPDATE
      `;
      const current = await tx.booking.findUnique({ where: { id: candidate.id } });
      if (
        !current ||
        current.status !== 'PENDING_PAYMENT' ||
        !current.paymentExpiresAt ||
        new Date(current.paymentExpiresAt) > now
      ) {
        return false;
      }

      const updated = await tx.booking.updateMany({
        where: { id: current.id, status: 'PENDING_PAYMENT' },
        data: { status: 'CANCELLED', cancelledAt: now, paymentExpiresAt: null },
      });
      if (updated.count !== 1) return false;

      await tx.event.update({
        where: { id: current.eventId },
        data: { availableSeats: { increment: current.tickets } },
      });
      return true;
    }, TX_OPTIONS);
    if (wasReleased) released += 1;
  }

  return released;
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

    if (booking.status !== 'CONFIRMED') {
      throw new AppError(400, 'This booking is not active.');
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
