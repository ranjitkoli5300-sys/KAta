import { describe, it, expect, beforeAll, afterAll, beforeEach } from '@jest/globals';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { createApp } from '../../app.js';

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
    app = createApp({ prisma });
  });

  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('prevents concurrent overselling with PostgreSQL row locking (SELECT ... FOR UPDATE)', async () => {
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
    const adminLogin = await adminAgent.post('/api/auth/login').send({
      email: 'pgadmin@kata.test',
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
    const u1Reg = await u1Agent.post('/api/auth/register').send({
      name: 'PG User 1',
      email: 'pgu1@kata.test',
      password: 'UserPass123!',
    });
    const u2Agent = request.agent(app);
    const u2Reg = await u2Agent.post('/api/auth/register').send({
      name: 'PG User 2',
      email: 'pgu2@kata.test',
      password: 'UserPass123!',
    });

    const [r1, r2] = await Promise.all([
      u1Agent.post(`/api/events/${eventId}/book`).set('X-CSRF-Token', u1Reg.body.csrfToken).send({ tickets: 4 }),
      u2Agent.post(`/api/events/${eventId}/book`).set('X-CSRF-Token', u2Reg.body.csrfToken).send({ tickets: 4 }),
    ]);

    expect([r1.status, r2.status].sort()).toEqual([201, 400]);

    const updatedEvent = await prisma.event.findUnique({ where: { id: eventId } });
    expect(updatedEvent.availableSeats).toBe(1);
  });
});
