import crypto from 'node:crypto';
import { createApp } from '../../app.js';

export function createTestApp(options) {
  const codes = new Map();
  const sentTickets = [];
  const services = {
    emailService: {
      sendOtpEmail: async ({ email, purpose, otp }) => {
        codes.set(`${purpose}:${email}`, otp);
      },
      sendTicketEmail: async (message) => {
        sentTickets.push(message);
      },
    },
    paymentGateway: {
      getKeyId: () => 'rzp_test_fixture',
      createOrder: async ({ amount, currency, receipt }) => ({
        id: `order_${crypto.randomUUID()}`,
        amount,
        currency,
        receipt,
      }),
      verifyPaymentSignature: ({ signature }) => signature === 'valid-test-signature',
      verifyWebhookSignature: (_body, signature) => signature === 'valid-test-webhook-signature',
    },
    getOtp: (email, purpose) => codes.get(`${purpose}:${email}`),
    sentTickets,
  };
  const app = createApp({ ...options, ...services });
  app.locals.testServices = services;
  return app;
}

export async function registerWithOtp(app, agent, user) {
  const result = await agent.post('/api/auth/register').send(user);
  if (result.status !== 202) return result;
  return agent.post('/api/auth/verify-otp').send({
    email: user.email.toLowerCase(),
    purpose: 'REGISTER',
    otp: app.locals.testServices.getOtp(user.email.toLowerCase(), 'REGISTER'),
  });
}

export async function loginWithOtp(app, agent, credentials) {
  const result = await agent.post('/api/auth/login').send(credentials);
  if (result.status !== 202) return result;
  return agent.post('/api/auth/verify-otp').send({
    email: credentials.email.toLowerCase(),
    purpose: 'LOGIN',
    otp: app.locals.testServices.getOtp(credentials.email.toLowerCase(), 'LOGIN'),
  });
}

export async function bookPaidTickets(agent, eventId, tickets, csrfToken) {
  const orderResponse = await agent
    .post(`/api/events/${eventId}/payment-order`)
    .set('X-CSRF-Token', csrfToken)
    .send({ tickets });
  if (orderResponse.status !== 201) return orderResponse;

  const verification = await agent
    .post('/api/bookings/verify-payment')
    .set('X-CSRF-Token', csrfToken)
    .send({
      razorpay_order_id: orderResponse.body.order.id,
      razorpay_payment_id: `pay_${orderResponse.body.order.id}`,
      razorpay_signature: 'valid-test-signature',
    });
  if (verification.status === 200) verification.status = 201;
  return verification;
}
