import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import { createFakePrisma } from '../helpers/fakePrisma.js';
import { createTestApp, loginWithOtp, registerWithOtp } from '../helpers/testServices.js';

describe('Authentication & Google OAuth API (TDD)', () => {
  let prisma;
  let mockGoogleVerifier;
  let app;

  beforeEach(() => {
    prisma = createFakePrisma();
    mockGoogleVerifier = jest.fn();
    app = createTestApp({ prisma, googleVerifier: mockGoogleVerifier });
  });

  it('registers a new user with default USER role and never exposes password hash', async () => {
    const agent = request.agent(app);
    const res = await registerWithOtp(app, agent, {
      name: 'Aarav Mehta',
      email: 'aarav@example.com',
      password: 'Password123!',
      role: 'ADMIN', // must be ignored
    });

    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({
      name: 'Aarav Mehta',
      email: 'aarav@example.com',
      role: 'USER',
      authProvider: 'LOCAL',
    });
    expect(res.body.user.password).toBeUndefined();
    expect(res.headers['set-cookie']).toBeDefined();
    expect(res.headers['set-cookie'].some((c) => c.startsWith('kata_token='))).toBe(true);
  });

  it('creates a local account only after a valid emailed OTP is verified', async () => {
    const email = 'otp-register@example.com';
    const challenge = await request(app).post('/api/auth/register').send({
      name: 'OTP User',
      email,
      password: 'Password123!',
    });

    expect(challenge.status).toBe(202);
    expect(prisma._store.users).toHaveLength(0);
    expect(challenge.headers['set-cookie']).toBeUndefined();

    const otp = app.locals.testServices.getOtp(email, 'REGISTER');
    const invalid = await request(app).post('/api/auth/verify-otp').send({
      email,
      purpose: 'REGISTER',
      otp: otp === '000000' ? '000001' : '000000',
    });
    expect(invalid.status).toBe(400);
    expect(prisma._store.users).toHaveLength(0);

    const verified = await request(app).post('/api/auth/verify-otp').send({
      email,
      purpose: 'REGISTER',
      otp,
    });
    expect(verified.status).toBe(200);
    expect(verified.body.user.email).toBe(email);
    expect(prisma._store.users).toHaveLength(1);
  });

  it('rejects duplicate email registration with 409', async () => {
    await registerWithOtp(app, request.agent(app), {
      name: 'Aarav',
      email: 'dup@example.com',
      password: 'Password123!',
    });

    const res = await request(app).post('/api/auth/register').send({
      name: 'Aarav Two',
      email: 'DUP@example.com',
      password: 'Password123!',
    });

    expect(res.status).toBe(409);
  });

  it('logs in existing user with valid email and password', async () => {
    await registerWithOtp(app, request.agent(app), {
      name: 'Maya Patel',
      email: 'maya@example.com',
      password: 'Password123!',
    });

    const res = await loginWithOtp(app, request.agent(app), {
      email: 'maya@example.com',
      password: 'Password123!',
    });

    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe('maya@example.com');
    expect(res.body.user.password).toBeUndefined();
    expect(res.headers['set-cookie'].some((c) => c.startsWith('kata_token='))).toBe(true);
  });

  it('rejects login with invalid password', async () => {
    await registerWithOtp(app, request.agent(app), {
      name: 'Maya Patel',
      email: 'maya@example.com',
      password: 'Password123!',
    });

    const res = await request(app).post('/api/auth/login').send({
      email: 'maya@example.com',
      password: 'WrongPassword!',
    });

    expect(res.status).toBe(401);
  });

  it('returns 401 on GET /api/auth/me when token is missing', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });

  it('returns 401 on GET /api/auth/me when JWT is invalid', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Cookie', ['kata_token=invalid.jwt.token']);
    expect(res.status).toBe(401);
  });

  it('registers a new user via Google OAuth with default USER role', async () => {
    mockGoogleVerifier.mockResolvedValue({
      sub: 'google-sub-101',
      email: 'googleuser@example.com',
      email_verified: true,
      name: 'Google User',
      picture: 'https://example.com/avatar.png',
    });

    const res = await request(app).post('/api/auth/google').send({
      credential: 'valid-google-id-token',
    });

    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({
      email: 'googleuser@example.com',
      name: 'Google User',
      role: 'USER',
      authProvider: 'GOOGLE',
      profileImage: 'https://example.com/avatar.png',
    });
    expect(res.headers['set-cookie'].some((c) => c.startsWith('kata_token='))).toBe(true);
  });

  it('authenticates existing Google user on subsequent Google login', async () => {
    mockGoogleVerifier.mockResolvedValue({
      sub: 'google-sub-202',
      email: 'repeat@example.com',
      email_verified: true,
      name: 'Repeat User',
      picture: 'https://example.com/pic.png',
    });

    await request(app).post('/api/auth/google').send({ credential: 'tok-1' });
    const res = await request(app).post('/api/auth/google').send({ credential: 'tok-2' });

    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe('repeat@example.com');
    expect(prisma._store.users).toHaveLength(1);
  });

  it('rejects invalid Google ID token with 401', async () => {
    mockGoogleVerifier.mockRejectedValue(new Error('Invalid Google ID token'));

    const res = await request(app).post('/api/auth/google').send({
      credential: 'bad-token',
    });

    expect(res.status).toBe(401);
  });

  it('rejects unverified Google email with 403', async () => {
    mockGoogleVerifier.mockResolvedValue({
      sub: 'google-sub-unverified',
      email: 'unverified@example.com',
      email_verified: false,
      name: 'Unverified User',
    });

    const res = await request(app).post('/api/auth/google').send({
      credential: 'unverified-token',
    });

    expect(res.status).toBe(403);
    expect(prisma._store.users).toHaveLength(0);
  });

  it('links Google login to existing LOCAL account as BOTH without overwriting ADMIN role and keeps local login working', async () => {
    const hash = await bcrypt.hash('AdminSecret123!', 4);
    await prisma.user.create({
      data: {
        name: 'KATA Admin',
        email: 'admin@kataevents.com',
        password: hash,
        role: 'ADMIN',
        authProvider: 'LOCAL',
      },
    });

    mockGoogleVerifier.mockResolvedValue({
      sub: 'google-admin-sub',
      email: 'admin@kataevents.com',
      email_verified: true,
      name: 'KATA Admin',
      picture: 'https://example.com/admin.png',
    });

    const googleRes = await request(app).post('/api/auth/google').send({ credential: 'admin-google-tok' });
    expect(googleRes.status).toBe(200);
    expect(googleRes.body.user.role).toBe('ADMIN');
    expect(googleRes.body.user.authProvider).toBe('BOTH');

    // Local login still works
    const localRes = await loginWithOtp(app, request.agent(app), {
      email: 'admin@kataevents.com',
      password: 'AdminSecret123!',
    });
    expect(localRes.status).toBe(200);
    expect(localRes.body.user.role).toBe('ADMIN');
  });

  it('never allows Google OAuth to create a new ADMIN account', async () => {
    mockGoogleVerifier.mockResolvedValue({
      sub: 'google-new-sub',
      email: 'aspiring-admin@example.com',
      email_verified: true,
      name: 'Aspiring Admin',
    });

    const res = await request(app).post('/api/auth/google').send({
      credential: 'tok',
      role: 'ADMIN',
    });

    expect(res.status).toBe(200);
    expect(res.body.user.role).toBe('USER');
  });

  it('logs out authenticated user and clears cookie', async () => {
    const agent = request.agent(app);
    const reg = await registerWithOtp(app, agent, {
      name: 'Logout User',
      email: 'logout@example.com',
      password: 'Password123!',
    });

    const csrfToken = reg.body.csrfToken;
    const logoutRes = await agent
      .post('/api/auth/logout')
      .set('X-CSRF-Token', csrfToken);

    expect(logoutRes.status).toBe(200);

    const meRes = await agent.get('/api/auth/me');
    expect(meRes.status).toBe(401);
  });
});
