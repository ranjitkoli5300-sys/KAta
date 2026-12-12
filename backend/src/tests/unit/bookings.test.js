import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import { createFakePrisma } from '../helpers/fakePrisma.js';
import { bookPaidTickets, createTestApp, loginWithOtp, registerWithOtp } from '../helpers/testServices.js';
import { expirePendingBookings } from '../../services/booking.service.js';

jest.setTimeout(30000);

describe('Bookings, Transactional Seat Safety & Cancellation API (TDD)', () => {
  let prisma;
  let app;
  let adminAgent;
  let adminCsrf;
  let user1Agent;
  let user1Csrf;
  let user2Agent;
  let user2Csrf;
  let upcomingEvent;

  beforeEach(async () => {
    prisma = createFakePrisma();
    app = createTestApp({ prisma, googleVerifier: jest.fn() });

    const adminHash = await bcrypt.hash('AdminPass123!', 4);
    await prisma.user.create({
      data: {
        name: 'Admin KATA',
        email: 'admin@kata.test',
        password: adminHash,
        role: 'ADMIN',
        authProvider: 'LOCAL',
      },
    });

    adminAgent = request.agent(app);
    const adminLogin = await loginWithOtp(app, adminAgent, {
      email: 'admin@kata.test',
      password: 'AdminPass123!',
    });
    adminCsrf = adminLogin.body.csrfToken;

    user1Agent = request.agent(app);
    const u1 = await registerWithOtp(app, user1Agent, {
      name: 'User One',
      email: 'u1@kata.test',
      password: 'UserPass123!',
    });
    user1Csrf = u1.body.csrfToken;

    user2Agent = request.agent(app);
    const u2 = await registerWithOtp(app, user2Agent, {
      name: 'User Two',
      email: 'u2@kata.test',
      password: 'UserPass123!',
    });
    user2Csrf = u2.body.csrfToken;

    const evRes = await adminAgent.post('/api/events').set('X-CSRF-Token', adminCsrf).send({
      eventCode: 'KATA-BOOK-01',
      name: 'KATA Symphony Live',
      description: 'Live orchestral experience',
      venue: 'Royal Concert Hall',
      category: 'Music',
      dateTime: new Date(Date.now() + 14 * 86400000).toISOString(),
      ticketPrice: '19.99',
      totalSeats: 10,
    });
    upcomingEvent = evRes.body.event;
  });

  it('books tickets, calculates exact decimal totalPrice, and decrements availableSeats', async () => {
    const res = await bookPaidTickets(user1Agent, upcomingEvent.id, 7, user1Csrf);

    expect(res.status).toBe(201);
    expect(res.body.booking.tickets).toBe(7);
    expect(Number(res.body.booking.totalPrice).toFixed(2)).toBe('139.93');
    expect(res.body.booking.status).toBe('CONFIRMED');
    expect(res.body.emailSent).toBe(true);
    expect(app.locals.testServices.sentTickets[0]).toMatchObject({
      email: 'u1@kata.test',
      booking: { tickets: 7, event: { name: 'KATA Symphony Live' } },
    });

    const ev = await request(app).get(`/api/events/${upcomingEvent.id}`);
    expect(ev.body.event.availableSeats).toBe(3);
  });

  it('does not confirm or email a booking when the Razorpay signature is invalid', async () => {
    const order = await user1Agent
      .post(`/api/events/${upcomingEvent.id}/payment-order`)
      .set('X-CSRF-Token', user1Csrf)
      .send({ tickets: 2 });
    expect(order.status).toBe(201);

    const verify = await user1Agent
      .post('/api/bookings/verify-payment')
      .set('X-CSRF-Token', user1Csrf)
      .send({
        razorpay_order_id: order.body.order.id,
        razorpay_payment_id: 'pay_invalid',
        razorpay_signature: 'invalid-signature',
      });

    expect(verify.status).toBe(400);
    expect(prisma._store.bookings[0].status).toBe('PENDING_PAYMENT');
    expect(app.locals.testServices.sentTickets).toHaveLength(0);

    const cancel = await user1Agent
      .post(`/api/bookings/${order.body.bookingId}/cancel-pending-payment`)
      .set('X-CSRF-Token', user1Csrf);
    expect(cancel.status).toBe(200);
    expect(cancel.body.released).toBe(true);
  });

  it('confirms captured payments and emails tickets from a signed Razorpay webhook', async () => {
    const order = await user1Agent
      .post(`/api/events/${upcomingEvent.id}/payment-order`)
      .set('X-CSRF-Token', user1Csrf)
      .send({ tickets: 1 });
    expect(order.status).toBe(201);

    const body = JSON.stringify({
      event: 'payment.captured',
      payload: {
        payment: {
          entity: { id: 'pay_webhook', order_id: order.body.order.id },
        },
      },
    });
    const invalidWebhook = await request(app)
      .post('/api/payments/razorpay/webhook')
      .set('Content-Type', 'application/json')
      .set('x-razorpay-signature', 'invalid-signature')
      .send(body);
    expect(invalidWebhook.status).toBe(400);

    const webhook = await request(app)
      .post('/api/payments/razorpay/webhook')
      .set('Content-Type', 'application/json')
      .set('x-razorpay-signature', 'valid-test-webhook-signature')
      .send(body);

    expect(webhook.status).toBe(200);
    expect(prisma._store.bookings[0].status).toBe('CONFIRMED');
    expect(app.locals.testServices.sentTickets).toHaveLength(1);

    const duplicateWebhook = await request(app)
      .post('/api/payments/razorpay/webhook')
      .set('Content-Type', 'application/json')
      .set('x-razorpay-signature', 'valid-test-webhook-signature')
      .send(body);
    expect(duplicateWebhook.status).toBe(200);
    expect(app.locals.testServices.sentTickets).toHaveLength(1);

    const verifyAfterWebhook = await user1Agent
      .post('/api/bookings/verify-payment')
      .set('X-CSRF-Token', user1Csrf)
      .send({
        razorpay_order_id: order.body.order.id,
        razorpay_payment_id: 'pay_webhook',
        razorpay_signature: 'valid-test-signature',
      });
    expect(verifyAfterWebhook.status).toBe(200);
    expect(verifyAfterWebhook.body.emailSent).toBe(true);
    expect(app.locals.testServices.sentTickets).toHaveLength(1);
  });

  it('releases seats when a pending payment reservation expires', async () => {
    const order = await user1Agent
      .post(`/api/events/${upcomingEvent.id}/payment-order`)
      .set('X-CSRF-Token', user1Csrf)
      .send({ tickets: 3 });
    expect(order.status).toBe(201);

    prisma._store.bookings[0].paymentExpiresAt = new Date(Date.now() - 1000);
    const released = await expirePendingBookings(prisma);

    expect(released).toBe(1);
    expect(prisma._store.bookings[0].status).toBe('CANCELLED');
    const event = await request(app).get(`/api/events/${upcomingEvent.id}`);
    expect(event.body.event.availableSeats).toBe(10);
  });

  it('rejects zero, negative, and decimal ticket quantities without changing seats', async () => {
    for (const badQty of [0, -2, 1.5]) {
      const res = await bookPaidTickets(user1Agent, upcomingEvent.id, badQty, user1Csrf);
      expect(res.status).toBe(400);
    }

    const ev = await request(app).get(`/api/events/${upcomingEvent.id}`);
    expect(ev.body.event.availableSeats).toBe(10);
  });

  it('rejects booking when insufficient seats remain without altering availableSeats', async () => {
    const res = await bookPaidTickets(user1Agent, upcomingEvent.id, 11, user1Csrf);

    expect(res.status).toBe(400);
    const ev = await request(app).get(`/api/events/${upcomingEvent.id}`);
    expect(ev.body.event.availableSeats).toBe(10);
  });

  it('rejects booking for an event that has already started', async () => {
    const pastEv = await prisma.event.create({
      data: {
        eventCode: 'KATA-PAST-01',
        name: 'Past Event',
        description: 'Already started',
        venue: 'Old Hall',
        category: 'Arts',
        dateTime: new Date(Date.now() - 3600000),
        ticketPrice: '25.00',
        totalSeats: 20,
        availableSeats: 20,
      },
    });

    const res = await bookPaidTickets(user1Agent, pastEv.id, 1, user1Csrf);

    expect(res.status).toBe(400);
  });

  it('returns only own bookings on GET /api/bookings/me and rejects unauthenticated access', async () => {
    const unauth = await request(app).get('/api/bookings/me');
    expect(unauth.status).toBe(401);

    await bookPaidTickets(user1Agent, upcomingEvent.id, 2, user1Csrf);

    await bookPaidTickets(user2Agent, upcomingEvent.id, 3, user2Csrf);

    const u1Bookings = await user1Agent.get('/api/bookings/me');
    expect(u1Bookings.status).toBe(200);
    expect(u1Bookings.body.bookings).toHaveLength(1);
    expect(u1Bookings.body.bookings[0].tickets).toBe(2);
  });

  it('allows booking owner to cancel before event start and restores seats exactly once', async () => {
    const booked = await bookPaidTickets(user1Agent, upcomingEvent.id, 4, user1Csrf);

    const bookingId = booked.body.booking.id;

    const cancelRes = await user1Agent
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('X-CSRF-Token', user1Csrf);
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.booking.status).toBe('CANCELLED');

    const evAfter = await request(app).get(`/api/events/${upcomingEvent.id}`);
    expect(evAfter.body.event.availableSeats).toBe(10);

    // Double cancellation must be rejected and must NOT restore seats again
    const doubleCancel = await user1Agent
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('X-CSRF-Token', user1Csrf);
    expect(doubleCancel.status).toBe(400);

    const evAfterDouble = await request(app).get(`/api/events/${upcomingEvent.id}`);
    expect(evAfterDouble.body.event.availableSeats).toBe(10);
  });

  it('forbids another user from cancelling someone else booking (403)', async () => {
    const booked = await bookPaidTickets(user1Agent, upcomingEvent.id, 2, user1Csrf);

    const res = await user2Agent
      .post(`/api/bookings/${booked.body.booking.id}/cancel`)
      .set('X-CSRF-Token', user2Csrf);
    expect(res.status).toBe(403);
  });

  it('rejects cancellation after the event has started', async () => {
    const soonEv = await prisma.event.create({
      data: {
        eventCode: 'KATA-SOON',
        name: 'Started Event',
        description: 'Started',
        venue: 'Hall',
        category: 'Tech',
        dateTime: new Date(Date.now() + 60000),
        ticketPrice: '50.00',
        totalSeats: 10,
        availableSeats: 10,
      },
    });

    const booked = await bookPaidTickets(user1Agent, soonEv.id, 2, user1Csrf);

    // Move event date into the past
    await prisma.event.update({
      where: { id: soonEv.id },
      data: { dateTime: new Date(Date.now() - 1000) },
    });

    const cancelRes = await user1Agent
      .post(`/api/bookings/${booked.body.booking.id}/cancel`)
      .set('X-CSRF-Token', user1Csrf);
    expect(cancelRes.status).toBe(400);
  });

  it('prevents concurrent booking overselling when multiple users race for remaining seats', async () => {
    const results = await Promise.all([
      bookPaidTickets(user1Agent, upcomingEvent.id, 6, user1Csrf),
      bookPaidTickets(user2Agent, upcomingEvent.id, 6, user2Csrf),
    ]);

    const statuses = results.map((r) => r.status).sort();
    expect(statuses).toEqual([201, 400]);

    const ev = await request(app).get(`/api/events/${upcomingEvent.id}`);
    expect(ev.body.event.availableSeats).toBe(4);
  });
});
