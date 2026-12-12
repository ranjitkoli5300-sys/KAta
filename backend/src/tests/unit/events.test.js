import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import { createFakePrisma } from '../helpers/fakePrisma.js';
import { bookTickets, createTestApp, loginWithPassword, registerWithPassword } from '../helpers/testServices.js';

describe('Event Management & Discovery API (TDD)', () => {
  let prisma;
  let app;
  let adminAgent;
  let adminCsrf;
  let userAgent;
  let userCsrf;

  const futureIso = (daysAhead = 10) => new Date(Date.now() + daysAhead * 86400000).toISOString();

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
    const adminLogin = await loginWithPassword(adminAgent, {
      email: 'admin@kata.test',
      password: 'AdminPass123!',
    });
    adminCsrf = adminLogin.body.csrfToken;

    userAgent = request.agent(app);
    const userReg = await registerWithPassword(userAgent, {
      name: 'Regular User',
      email: 'user@kata.test',
      password: 'UserPass123!',
    });
    userCsrf = userReg.body.csrfToken;
  });

  it('allows ADMIN to create an event', async () => {
    const res = await adminAgent
      .post('/api/events')
      .set('X-CSRF-Token', adminCsrf)
      .send({
        eventCode: 'KATA-001',
        name: 'KATA Tech Expo',
        description: 'Annual software engineering summit.',
        venue: 'Grand Hall, Mumbai',
        category: 'Technology',
        dateTime: futureIso(15),
        ticketPrice: '99.50',
        totalSeats: 150,
      });

    expect(res.status).toBe(201);
    expect(res.body.event).toMatchObject({
      eventCode: 'KATA-001',
      name: 'KATA Tech Expo',
      totalSeats: 150,
      availableSeats: 150,
    });
    expect(Number(res.body.event.ticketPrice)).toBe(99.5);
  });

  it('forbids normal USER from creating an event (403)', async () => {
    const res = await userAgent
      .post('/api/events')
      .set('X-CSRF-Token', userCsrf)
      .send({
        eventCode: 'KATA-002',
        name: 'Unauthorized Event',
        description: 'Should fail.',
        venue: 'Nowhere',
        category: 'Music',
        dateTime: futureIso(10),
        ticketPrice: '50.00',
        totalSeats: 100,
      });

    expect(res.status).toBe(403);
  });

  it('rejects duplicate event code with 409', async () => {
    const payload = {
      eventCode: 'KATA-DUP',
      name: 'First Event',
      description: 'First description',
      venue: 'Venue A',
      category: 'Music',
      dateTime: futureIso(10),
      ticketPrice: '40.00',
      totalSeats: 50,
    };

    await adminAgent.post('/api/events').set('X-CSRF-Token', adminCsrf).send(payload);
    const dupRes = await adminAgent
      .post('/api/events')
      .set('X-CSRF-Token', adminCsrf)
      .send({ ...payload, name: 'Second Event' });

    expect(dupRes.status).toBe(409);
  });

  it('allows ADMIN to update an event and rejects conflicting eventCode', async () => {
    const e1 = await adminAgent.post('/api/events').set('X-CSRF-Token', adminCsrf).send({
      eventCode: 'KATA-E1',
      name: 'Event One',
      description: 'Description One',
      venue: 'Hall A',
      category: 'Design',
      dateTime: futureIso(12),
      ticketPrice: '60.00',
      totalSeats: 100,
    });
    await adminAgent.post('/api/events').set('X-CSRF-Token', adminCsrf).send({
      eventCode: 'KATA-E2',
      name: 'Event Two',
      description: 'Description Two',
      venue: 'Hall B',
      category: 'Design',
      dateTime: futureIso(20),
      ticketPrice: '70.00',
      totalSeats: 100,
    });

    const updateRes = await adminAgent
      .put(`/api/events/${e1.body.event.id}`)
      .set('X-CSRF-Token', adminCsrf)
      .send({ name: 'Event One Updated', ticketPrice: '75.00' });

    expect(updateRes.status).toBe(200);
    expect(updateRes.body.event.name).toBe('Event One Updated');
    expect(Number(updateRes.body.event.ticketPrice)).toBe(75);

    const conflictRes = await adminAgent
      .put(`/api/events/${e1.body.event.id}`)
      .set('X-CSRF-Token', adminCsrf)
      .send({ eventCode: 'KATA-E2' });

    expect(conflictRes.status).toBe(409);
  });

  it('allows ADMIN to add seats with positive integer validation', async () => {
    const created = await adminAgent.post('/api/events').set('X-CSRF-Token', adminCsrf).send({
      eventCode: 'KATA-SEATS',
      name: 'Seat Test',
      description: 'Seats expansion test',
      venue: 'Arena',
      category: 'Sports',
      dateTime: futureIso(8),
      ticketPrice: '30.00',
      totalSeats: 50,
    });

    const badRes = await adminAgent
      .post(`/api/events/${created.body.event.id}/add-seats`)
      .set('X-CSRF-Token', adminCsrf)
      .send({ seats: -5 });
    expect(badRes.status).toBe(400);

    const okRes = await adminAgent
      .post(`/api/events/${created.body.event.id}/add-seats`)
      .set('X-CSRF-Token', adminCsrf)
      .send({ seats: 25 });
    expect(okRes.status).toBe(200);
    expect(okRes.body.event.totalSeats).toBe(75);
    expect(okRes.body.event.availableSeats).toBe(75);
  });

  it('archives event on delete when bookings exist so booking history is preserved, and hard-deletes when empty', async () => {
    const emptyEv = await adminAgent.post('/api/events').set('X-CSRF-Token', adminCsrf).send({
      eventCode: 'KATA-DEL-EMPTY',
      name: 'Empty Event',
      description: 'No bookings',
      venue: 'Hall X',
      category: 'Arts',
      dateTime: futureIso(10),
      ticketPrice: '20.00',
      totalSeats: 30,
    });

    const delEmpty = await adminAgent
      .delete(`/api/events/${emptyEv.body.event.id}`)
      .set('X-CSRF-Token', adminCsrf);
    expect(delEmpty.status).toBe(200);
    expect(delEmpty.body.archived).toBe(false);

    const bookedEv = await adminAgent.post('/api/events').set('X-CSRF-Token', adminCsrf).send({
      eventCode: 'KATA-DEL-BOOKED',
      name: 'Booked Event',
      description: 'Has bookings',
      venue: 'Hall Y',
      category: 'Arts',
      dateTime: futureIso(10),
      ticketPrice: '50.00',
      totalSeats: 30,
    });

    await bookTickets(userAgent, bookedEv.body.event.id, 2, userCsrf);

    const delBooked = await adminAgent
      .delete(`/api/events/${bookedEv.body.event.id}`)
      .set('X-CSRF-Token', adminCsrf);
    expect(delBooked.status).toBe(200);
    expect(delBooked.body.archived).toBe(true);

    const publicList = await request(app).get('/api/events');
    expect(publicList.body.events.some((e) => e.id === bookedEv.body.event.id)).toBe(false);

    const myBookings = await userAgent.get('/api/bookings/me');
    expect(myBookings.status).toBe(200);
    expect(myBookings.body.bookings).toHaveLength(1);
    expect(myBookings.body.bookings[0].event.name).toBe('Booked Event');
  });

  it('supports search and combined filters (name, venue, category, and date range)', async () => {
    await adminAgent.post('/api/events').set('X-CSRF-Token', adminCsrf).send({
      eventCode: 'KATA-S1',
      name: 'Neon Synth Night',
      description: 'Electronic music',
      venue: 'Brooklyn Warehouse',
      category: 'Music',
      dateTime: futureIso(5),
      ticketPrice: '45.00',
      totalSeats: 100,
    });
    await adminAgent.post('/api/events').set('X-CSRF-Token', adminCsrf).send({
      eventCode: 'KATA-S2',
      name: 'Cloud Architecture Con',
      description: 'Tech talks',
      venue: 'Austin Center',
      category: 'Technology',
      dateTime: futureIso(25),
      ticketPrice: '190.00',
      totalSeats: 200,
    });

    const byName = await request(app).get('/api/events/search?q=Synth');
    expect(byName.status).toBe(200);
    expect(byName.body.events).toHaveLength(1);
    expect(byName.body.events[0].eventCode).toBe('KATA-S1');

    const byVenue = await request(app).get('/api/events/search?venue=Austin');
    expect(byVenue.status).toBe(200);
    expect(byVenue.body.events).toHaveLength(1);
    expect(byVenue.body.events[0].eventCode).toBe('KATA-S2');

    const combined = await request(app).get(
      `/api/events/search?category=Music&startDate=${futureIso(1)}&endDate=${futureIso(10)}`
    );
    expect(combined.status).toBe(200);
    expect(combined.body.events).toHaveLength(1);
    expect(combined.body.events[0].eventCode).toBe('KATA-S1');
  });

  it('rejects invalid pagination and malformed ticket prices', async () => {
    expect((await request(app).get('/api/events?page=0')).status).toBe(400);

    const invalidPrice = await adminAgent
      .post('/api/events')
      .set('X-CSRF-Token', adminCsrf)
      .send({
        eventCode: 'KATA-BAD-PRICE',
        name: 'Invalid Price Event',
        description: 'Price validation test',
        venue: 'Hall',
        category: 'Music',
        dateTime: futureIso(),
        ticketPrice: '1.234',
        totalSeats: 10,
      });
    expect(invalidPrice.status).toBe(400);
  });

  it('filters by inclusive price range and rejects invalid or inverted ranges', async () => {
    await adminAgent.post('/api/events').set('X-CSRF-Token', adminCsrf).send({
      eventCode: 'KATA-PRICE-LOW',
      name: 'Lower Cost Event',
      description: 'Price filter test',
      venue: 'Hall One',
      category: 'Music',
      dateTime: futureIso(8),
      ticketPrice: '25.00',
      totalSeats: 10,
    });
    await adminAgent.post('/api/events').set('X-CSRF-Token', adminCsrf).send({
      eventCode: 'KATA-PRICE-HIGH',
      name: 'Higher Cost Event',
      description: 'Price filter test',
      venue: 'Hall Two',
      category: 'Music',
      dateTime: futureIso(9),
      ticketPrice: '125.00',
      totalSeats: 10,
    });

    const matches = await request(app).get('/api/events/search?minPrice=25.00&maxPrice=50.00');
    expect(matches.status).toBe(200);
    expect(matches.body.events.map((event) => event.eventCode)).toEqual(['KATA-PRICE-LOW']);

    expect((await request(app).get('/api/events/search?minPrice=100&maxPrice=20')).status).toBe(400);
    expect((await request(app).get('/api/events/search?minPrice=1.234')).status).toBe(400);
  });
});
