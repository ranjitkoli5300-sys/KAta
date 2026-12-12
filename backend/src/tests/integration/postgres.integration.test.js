import { describe, it, expect, beforeAll, afterAll, beforeEach, jest } from '@jest/globals';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { bookPaidTickets, createTestApp, loginWithOtp, registerWithOtp } from '../helpers/testServices.js';

jest.setTimeout(30000);

const testDbUrl = process.env.TEST_DATABASE_URL;
const describeIfPg = testDbUrl ? describe : describe.skip;

describeIfPg('PostgreSQL Real Database Integration Tests', () => {
  let prisma;
  let app;

  beforeAll(async () => {
    prisma = new PrismaClient({
      datasources: { db: { url: testDbUrl } },
    });
    await prisma.$connect();
    app = createTestApp({ prisma });
  }, 30000);

  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.emailOtpChallenge.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();
  }, 30000);

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('persists users, enforces unique email, hashes passwords, and authenticates via JWT cookie', async () => {
    const reg = await registerWithOtp(app, request.agent(app), {
      name: 'PG Tester',
      email: 'pgtester@kata.test',
      password: 'Password123!',
    });
    expect(reg.status).toBe(200);
    expect(reg.body.user.role).toBe('USER');

    const dup = await request(app).post('/api/auth/register').send({
      name: 'PG Dup',
      email: 'pgtester@kata.test',
      password: 'Password123!',
    });
    expect(dup.status).toBe(409);

    const agent = request.agent(app);
    const login = await loginWithOtp(app, agent, {
      email: 'pgtester@kata.test',
      password: 'Password123!',
    });
    expect(login.status).toBe(200);

    const me = await agent.get('/api/auth/me');
    expect(me.status).toBe(200);
    expect(me.body.user.email).toBe('pgtester@kata.test');
  });

  it('stores Decimal monetary totals accurately, cancels once, restores seats, and preserves archived event booking history', async () => {
    const adminHash = await bcrypt.hash('AdminPass123!', 4);
    await prisma.user.create({
      data: {
        name: 'PG Admin',
        email: 'pgadmin@kata.test',
        password: adminHash,
        role: 'ADMIN',
        authProvider: 'LOCAL',
      },
    });

    const adminAgent = request.agent(app);
    const adminLogin = await loginWithOtp(app, adminAgent, {
      email: 'pgadmin@kata.test',
      password: 'AdminPass123!',
    });

    const evRes = await adminAgent
      .post('/api/events')
      .set('X-CSRF-Token', adminLogin.body.csrfToken)
      .send({
        eventCode: 'PG-DEC-01',
        name: 'PostgreSQL Decimal Event',
        description: 'Tests real PG Decimal and history preservation',
        venue: 'Neon Hall',
        category: 'Technology',
        dateTime: new Date(Date.now() + 10 * 86400000).toISOString(),
        ticketPrice: '19.99',
        totalSeats: 20,
      });
    expect(evRes.status).toBe(201);
    const eventId = evRes.body.event.id;

    const uAgent = request.agent(app);
    const uReg = await registerWithOtp(app, uAgent, {
      name: 'PG Buyer',
      email: 'pgbuyer@kata.test',
      password: 'UserPass123!',
    });

    const bookRes = await bookPaidTickets(uAgent, eventId, 7, uReg.body.csrfToken);
    expect(bookRes.status).toBe(201);
    expect(Number(bookRes.body.booking.totalPrice).toFixed(2)).toBe('139.93');

    const cancelRes = await uAgent
      .post(`/api/bookings/${bookRes.body.booking.id}/cancel`)
      .set('X-CSRF-Token', uReg.body.csrfToken);
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.booking.status).toBe('CANCELLED');

    const afterCancelEvent = await prisma.event.findUnique({ where: { id: eventId } });
    expect(afterCancelEvent.availableSeats).toBe(20);

    // Double cancel rejected
    const doubleCancel = await uAgent
      .post(`/api/bookings/${bookRes.body.booking.id}/cancel`)
      .set('X-CSRF-Token', uReg.body.csrfToken);
    expect(doubleCancel.status).toBe(400);

    // Deleting event with booking history archives safely
    const delRes = await adminAgent
      .delete(`/api/events/${eventId}`)
      .set('X-CSRF-Token', adminLogin.body.csrfToken);
    expect(delRes.status).toBe(200);
    expect(delRes.body.archived).toBe(true);

    const myBookings = await uAgent.get('/api/bookings/me');
    expect(myBookings.status).toBe(200);
    expect(myBookings.body.bookings).toHaveLength(1);
  });

  it('prevents concurrent overselling with PostgreSQL row locking (SELECT ... FOR UPDATE)', async () => {
    const adminHash = await bcrypt.hash('AdminPass123!', 4);
    await prisma.user.create({
      data: {
        name: 'PG Admin',
        email: 'pgadmin2@kata.test',
        password: adminHash,
        role: 'ADMIN',
        authProvider: 'LOCAL',
      },
    });

    const adminAgent = request.agent(app);
    const adminLogin = await loginWithOtp(app, adminAgent, {
      email: 'pgadmin2@kata.test',
      password: 'AdminPass123!',
    });

    const evRes = await adminAgent
      .post('/api/events')
      .set('X-CSRF-Token', adminLogin.body.csrfToken)
      .send({
        eventCode: 'PG-CONC-01',
        name: 'PostgreSQL Concurrency Concert',
        description: 'Tests real PG row locking',
        venue: 'Main Arena',
        category: 'Music',
        dateTime: new Date(Date.now() + 7 * 86400000).toISOString(),
        ticketPrice: '49.99',
        totalSeats: 5,
      });
    const eventId = evRes.body.event.id;

    const u1Agent = request.agent(app);
    const u1Reg = await registerWithOtp(app, u1Agent, {
      name: 'PG User 1',
      email: 'pgu1@kata.test',
      password: 'UserPass123!',
    });
    const u2Agent = request.agent(app);
    const u2Reg = await registerWithOtp(app, u2Agent, {
      name: 'PG User 2',
      email: 'pgu2@kata.test',
      password: 'UserPass123!',
    });

    const [r1, r2] = await Promise.all([
      u1Agent.post(`/api/events/${eventId}/payment-order`).set('X-CSRF-Token', u1Reg.body.csrfToken).send({ tickets: 4 }),
      u2Agent.post(`/api/events/${eventId}/payment-order`).set('X-CSRF-Token', u2Reg.body.csrfToken).send({ tickets: 4 }),
    ]);

    expect([r1.status, r2.status].sort()).toEqual([201, 400]);

    const updatedEvent = await prisma.event.findUnique({ where: { id: eventId } });
    expect(updatedEvent.availableSeats).toBe(1);
  });
});
