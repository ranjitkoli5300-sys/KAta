import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { getEnv } from '../config/env.js';

export const TOKEN_COOKIE_NAME = 'kata_token';
export const CSRF_COOKIE_NAME = 'kata_csrf';

export function signJwt(payload) {
  const { jwtSecret, jwtExpiresIn } = getEnv();
  return jwt.sign(payload, jwtSecret, { expiresIn: jwtExpiresIn });
}

export function verifyJwt(token) {
  const { jwtSecret } = getEnv();
  return jwt.verify(token, jwtSecret);
}

export function generateCsrfToken() {
  return crypto.randomBytes(32).toString('hex');
}

function getCookieOptions(httpOnly) {
  const { nodeEnv } = getEnv();
  const isProd = nodeEnv === 'production';
  return {
    httpOnly,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    path: '/',
    maxAge: 24 * 60 * 60 * 1000,
  };
}

export function setAuthCookies(res, token) {
  const csrfToken = generateCsrfToken();
  res.cookie(TOKEN_COOKIE_NAME, token, getCookieOptions(true));
  res.cookie(CSRF_COOKIE_NAME, csrfToken, getCookieOptions(false));
  return csrfToken;
}

export function setCsrfCookie(res) {
  const csrfToken = generateCsrfToken();
  res.cookie(CSRF_COOKIE_NAME, csrfToken, getCookieOptions(false));
  return csrfToken;
}

export function clearAuthCookies(res) {
  const { nodeEnv } = getEnv();
  const isProd = nodeEnv === 'production';
  const clearOpts = {
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    path: '/',
  };
  res.clearCookie(TOKEN_COOKIE_NAME, { ...clearOpts, httpOnly: true });
  res.clearCookie(CSRF_COOKIE_NAME, { ...clearOpts, httpOnly: false });
}
