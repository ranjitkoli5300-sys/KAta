import { AppError } from '../utils/errors.js';
import { calculateBookingTotal } from '../utils/money.js';
import { randomUUID } from 'node:crypto';

const TX_OPTIONS = { maxWait: 10000, timeout: 15000 };
const PAYMENT_HOLD_MS = 15 * 60 * 1000;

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

export async function createPaymentOrder(prisma, paymentGateway, userId, eventId, tickets) {
  await expirePendingBookings(prisma);

  const event = await prisma.event.findUnique({ where: { id: eventId } });
  assertBookableEvent(event, tickets);

  const totalPrice = calculateBookingTotal(event.ticketPrice, tickets);
  const amount = totalPrice.mul(100).toNumber();
  if (!Number.isSafeInteger(amount)) {
    throw new AppError(400, 'The booking amount is not supported.');
  }

  const bookingId = randomUUID();
  const paymentExpiresAt = new Date(Date.now() + PAYMENT_HOLD_MS);
  const order = await paymentGateway.createOrder({
    amount,
    currency: 'INR',
    receipt: bookingId,
    notes: { bookingId, eventId, userId },
  });

  return prisma.$transaction(async (tx) => {
    const rows = await tx.$queryRaw`
      SELECT id, name, "dateTime", "ticketPrice", "totalSeats", "availableSeats", "isDeleted"
      FROM "events"
      WHERE id = ${eventId}
      FOR UPDATE
    `;

    const lockedEvent = rows[0];
    assertBookableEvent(lockedEvent, tickets);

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

    return tx.booking.create({
      data: {
        id: bookingId,
        userId,
        eventId,
        tickets,
        totalPrice,
        status: 'PENDING_PAYMENT',
        razorpayOrderId: order.id,
        paymentExpiresAt,
      },
      include: { event: true, user: { select: { id: true, name: true, email: true } } },
    });
  }, TX_OPTIONS);
}

async function finalizePayment(prisma, userId, { orderId, paymentId }) {
  const booking = await prisma.booking.findUnique({
    where: { razorpayOrderId: orderId },
    include: { event: true, user: { select: { id: true, name: true, email: true } } },
  });
  if (!booking) throw new AppError(404, 'Payment order not found.');
  if (userId && booking.userId !== userId) {
    throw new AppError(403, 'You are not authorized to confirm this payment.');
  }

  if (booking.status === 'CONFIRMED') {
    if (booking.razorpayPaymentId !== paymentId) {
      throw new AppError(409, 'This order has already been paid with a different payment.');
    }
    return { booking, newlyConfirmed: false };
  }
  if (booking.status !== 'PENDING_PAYMENT') {
    throw new AppError(400, 'This payment order is no longer active.');
  }

  const now = new Date();
  if (!booking.paymentExpiresAt || new Date(booking.paymentExpiresAt) <= now) {
    await expirePendingBookings(prisma, now);
    throw new AppError(400, 'This payment order has expired. Please start a new booking.');
  }

  const confirmed = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`
      SELECT id FROM "bookings" WHERE id = ${booking.id} FOR UPDATE
    `;

    const current = await tx.booking.findUnique({
      where: { id: booking.id },
      include: { event: true, user: { select: { id: true, name: true, email: true } } },
    });
    if (current?.status === 'CONFIRMED' && current.razorpayPaymentId === paymentId) {
      return { booking: current, newlyConfirmed: false };
    }

    const updated = await tx.booking.updateMany({
      where: {
        id: booking.id,
        status: 'PENDING_PAYMENT',
        paymentExpiresAt: { gt: now },
      },
      data: {
        status: 'CONFIRMED',
        razorpayPaymentId: paymentId,
        paymentExpiresAt: null,
        bookedAt: now,
      },
    });
    if (updated.count !== 1) {
      throw new AppError(400, 'This payment order is no longer active.');
    }

    return {
      booking: await tx.booking.findUnique({
        where: { id: booking.id },
        include: { event: true, user: { select: { id: true, name: true, email: true } } },
      }),
      newlyConfirmed: true,
    };
  }, TX_OPTIONS);

  return confirmed;
}

export async function confirmPayment(prisma, paymentGateway, userId, { orderId, paymentId, signature }) {
  if (!paymentGateway.verifyPaymentSignature({ orderId, paymentId, signature })) {
    throw new AppError(400, 'Payment signature verification failed.');
  }
  return finalizePayment(prisma, userId, { orderId, paymentId });
}

export async function confirmPaymentFromWebhook(prisma, { orderId, paymentId }) {
  return finalizePayment(prisma, null, { orderId, paymentId });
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

export async function cancelPendingPayment(prisma, userId, bookingId) {
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`
      SELECT id FROM "bookings" WHERE id = ${bookingId} FOR UPDATE
    `;
    const booking = await tx.booking.findUnique({ where: { id: bookingId } });
    if (!booking) throw new AppError(404, 'Payment order not found.');
    if (booking.userId !== userId) {
      throw new AppError(403, 'You are not authorized to cancel this payment order.');
    }
    if (booking.status !== 'PENDING_PAYMENT') return { released: false };

    const updated = await tx.booking.updateMany({
      where: { id: bookingId, status: 'PENDING_PAYMENT' },
      data: { status: 'CANCELLED', cancelledAt: new Date(), paymentExpiresAt: null },
    });
    if (updated.count !== 1) return { released: false };

    await tx.event.update({
      where: { id: booking.eventId },
      data: { availableSeats: { increment: booking.tickets } },
    });
    return { released: true };
  }, TX_OPTIONS);
}

export async function getConfirmedBookingForTicketEmail(prisma, userId, bookingId) {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { event: true, user: { select: { id: true, name: true, email: true } } },
  });
  if (!booking) throw new AppError(404, 'Booking not found.');
  if (booking.userId !== userId) throw new AppError(403, 'You are not authorized to access this booking.');
  if (booking.status !== 'CONFIRMED') throw new AppError(400, 'Only paid bookings have ticket details.');
  return booking;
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
