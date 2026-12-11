import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import { createApp } from '../../app.js';
import { createFakePrisma } from '../helpers/fakePrisma.js';

describe('Admin Dashboard, Bookings & Users API (TDD)', () => {
  let prisma;
  let app;
  let adminAgent;
  let adminCsrf;
  let userAgent;
  let userCsrf;

  beforeEach(async () => {
    prisma = createFakePrisma();
    app = createApp({ prisma, googleVerifier: jest.fn() });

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
    const adminLogin = await adminAgent.post('/api/auth/login').send({
      email: 'admin@kata.test',
      password: 'AdminPass123!',
    });
    adminCsrf = adminLogin.body.csrfToken;

    userAgent = request.agent(app);
    const uReg = await userAgent.post('/api/auth/register').send({
      name: 'Customer One',
      email: 'cust@kata.test',
      password: 'UserPass123!',
    });
    userCsrf = uReg.body.csrfToken;
  });

  it('blocks normal USER from accessing /api/admin/dashboard, /api/admin/bookings, /api/admin/users', async () => {
    expect((await userAgent.get('/api/admin/dashboard')).status).toBe(403);
    expect((await userAgent.get('/api/admin/bookings')).status).toBe(403);
    expect((await userAgent.get('/api/admin/users')).status).toBe(403);
  });

  it('returns accurate dashboard metrics, revenue, upcoming events, and recent bookings for ADMIN', async () => {
    const ev = await adminAgent.post('/api/events').set('X-CSRF-Token', adminCsrf).send({
      eventCode: 'KATA-ADM-1',
      name: 'Admin Analytics Concert',
      description: 'Analytics test event',
      venue: 'Main Arena',
      category: 'Music',
      dateTime: new Date(Date.now() + 10 * 86400000).toISOString(),
      ticketPrice: '50.00',
      totalSeats: 100,
    });

    await userAgent
      .post(`/api/events/${ev.body.event.id}/book`)
      .set('X-CSRF-Token', userCsrf)
      .send({ tickets: 3 });

    const dash = await adminAgent.get('/api/admin/dashboard');
    expect(dash.status).toBe(200);
    expect(dash.body.stats).toMatchObject({
      totalEvents: 1,
      totalBookings: 1,
      confirmedBookings: 1,
      cancelledBookings: 0,
      totalUsers: 2,
      ticketsSold: 3,
      revenue: '150.00',
    });
    expect(dash.body.upcomingEvents).toHaveLength(1);
    expect(dash.body.recentBookings).toHaveLength(1);

    const usersRes = await adminAgent.get('/api/admin/users');
    expect(usersRes.status).toBe(200);
    expect(usersRes.body.users).toHaveLength(2);
    expect(usersRes.body.users.every((u) => u.password === undefined)).toBe(true);
  });
});
