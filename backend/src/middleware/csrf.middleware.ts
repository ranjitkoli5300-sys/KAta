import crypto from 'crypto';
import type { RequestHandler } from 'express';
import { AppError } from '../utils/errors.js';
import { CSRF_COOKIE_NAME, TOKEN_COOKIE_NAME } from '../utils/jwt.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);
const CSRF_EXEMPT_PATHS = new Set([
  '/api/auth/login',
  '/api/auth/register',
  '/api/auth/google',
]);

export const csrfProtection: RequestHandler = (req, res, next) => {
  if (SAFE_METHODS.has(req.method) || CSRF_EXEMPT_PATHS.has(req.path)) {
    return next();
  };

  // Enforce CSRF check whenever an authenticated session cookie is present.
  const hasSessionCookie = Boolean(req.cookies?.[TOKEN_COOKIE_NAME]);
  if (!hasSessionCookie) {
    return next();
  }

  const cookieToken = req.cookies?.[CSRF_COOKIE_NAME];
  const headerToken = req.headers['x-csrf-token'];

  if (!cookieToken || typeof headerToken !== 'string') {
    return next(new AppError(403, 'Invalid or missing CSRF token.'));
  }

  const a = Buffer.from(cookieToken);
  const b = Buffer.from(headerToken);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return next(new AppError(403, 'Invalid or missing CSRF token.'));
  }

  return next();
}
