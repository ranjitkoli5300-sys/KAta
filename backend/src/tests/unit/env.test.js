import { describe, it, expect, afterEach } from '@jest/globals';
import { getEnv } from '../../config/env.js';

const originalEnv = {
  NODE_ENV: process.env.NODE_ENV,
  JWT_SECRET: process.env.JWT_SECRET,
  FRONTEND_URL: process.env.FRONTEND_URL,
  PORT: process.env.PORT,
  BCRYPT_SALT_ROUNDS: process.env.BCRYPT_SALT_ROUNDS,
};

afterEach(() => {
  for (const [key, value] of Object.entries(originalEnv)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

describe('Environment configuration', () => {
  it('rejects a missing or default production JWT secret', () => {
    process.env.NODE_ENV = 'production';
    process.env.FRONTEND_URL = 'https://kata.example';
    process.env.BCRYPT_SALT_ROUNDS = '12';
    delete process.env.JWT_SECRET;

    expect(() => getEnv()).toThrow(/JWT_SECRET/);

    process.env.JWT_SECRET = 'kata-dev-secret-change-in-production';
    expect(() => getEnv()).toThrow(/JWT_SECRET/);
  });

  it('rejects an unsafe bcrypt cost in production', () => {
    process.env.NODE_ENV = 'production';
    process.env.JWT_SECRET = 'a-unique-production-secret-with-more-than-32-characters';
    process.env.FRONTEND_URL = 'https://kata.example';
    process.env.BCRYPT_SALT_ROUNDS = '4';

    expect(() => getEnv()).toThrow(/BCRYPT_SALT_ROUNDS/);
  });

  it('accepts a configured production secret and frontend origin', () => {
    process.env.NODE_ENV = 'production';
    process.env.JWT_SECRET = 'a-unique-production-secret-with-more-than-32-characters';
    process.env.FRONTEND_URL = 'https://kata.example';
    process.env.BCRYPT_SALT_ROUNDS = '12';

    expect(getEnv()).toMatchObject({
      nodeEnv: 'production',
      jwtSecret: process.env.JWT_SECRET,
      frontendUrl: 'https://kata.example',
    });
  });
});
