import { createApp } from '../../app.js';

export function createTestApp(options) {
  return createApp(options);
}

export function registerWithPassword(agent, user) {
  return agent.post('/api/auth/register').send(user);
}

export function loginWithPassword(agent, credentials) {
  return agent.post('/api/auth/login').send(credentials);
}

export function bookFreeTickets(agent, eventId, tickets, csrfToken) {
  return agent
    .post(`/api/events/${eventId}/book`)
    .set('X-CSRF-Token', csrfToken)
    .send({ tickets });
}
