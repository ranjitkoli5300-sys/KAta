import crypto from 'crypto';
import type { CookieOptions, Response } from 'express';
import type { JwtPayload, SignOptions } from 'jsonwebtoken';
import jwt from 'jsonwebtoken';
import { getEnv } from '../config/env.js';
import type { AuthTokenPayload } from '../types.js';

export const TOKEN_COOKIE_NAME = 'kata_token';
export const CSRF_COOKIE_NAME = 'kata_csrf';

export function signJwt(payload: AuthTokenPayload): string {
  const { jwtSecret, jwtExpiresIn } = getEnv();
  return jwt.sign(payload, jwtSecret, { expiresIn: jwtExpiresIn as SignOptions['expiresIn'] });
}

export function verifyJwt(token: string): AuthTokenPayload {
  const { jwtSecret } = getEnv();
  const decoded = jwt.verify(token, jwtSecret);
  if (
    typeof decoded === 'string' ||
    typeof decoded.userId !== 'string' ||
    (decoded.role !== 'USER' && decoded.role !== 'ADMIN')
  ) {
    throw new jwt.JsonWebTokenError('Invalid authentication payload.');
  }
  return decoded as AuthTokenPayload & JwtPayload;
}

export function generateCsrfToken() {
  return crypto.randomBytes(32).toString('hex');
}

function getCookieOptions(httpOnly: boolean): CookieOptions {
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

export function setAuthCookies(res: Response, token: string): string {
  const csrfToken = generateCsrfToken();
  res.cookie(TOKEN_COOKIE_NAME, token, getCookieOptions(true));
  res.cookie(CSRF_COOKIE_NAME, csrfToken, getCookieOptions(false));
  return csrfToken;
}

export function setCsrfCookie(res: Response): string {
  const csrfToken = generateCsrfToken();
  res.cookie(CSRF_COOKIE_NAME, csrfToken, getCookieOptions(false));
  return csrfToken;
}

export function clearAuthCookies(res: Response): void {
  const { nodeEnv } = getEnv();
  const isProd = nodeEnv === 'production';
  const clearOpts: CookieOptions = {
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    path: '/',
  };
  res.clearCookie(TOKEN_COOKIE_NAME, { ...clearOpts, httpOnly: true });
  res.clearCookie(CSRF_COOKIE_NAME, { ...clearOpts, httpOnly: false });
}
