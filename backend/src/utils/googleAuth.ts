import { OAuth2Client } from 'google-auth-library';
import { getEnv } from '../config/env.js';
import { AppError } from './errors.js';
import type { GoogleVerifier } from '../types.js';

const VALID_ISSUERS = new Set(['accounts.google.com', 'https://accounts.google.com']);

export function createGoogleVerifier(clientIdOverride?: string): GoogleVerifier {
  const client = new OAuth2Client(clientIdOverride || getEnv().googleClientId);

  return async function verifyGoogleIdToken(credential: string) {
    const audience = clientIdOverride || getEnv().googleClientId;
    if (!audience) {
      throw new AppError(500, 'Google OAuth is not configured on the server.');
    }

    let ticket;
    try {
      ticket = await client.verifyIdToken({
        idToken: credential,
        audience,
      });
    } catch {
      throw new AppError(401, 'Invalid or expired Google credential.');
    }

    const payload = ticket.getPayload();
    if (!payload || !VALID_ISSUERS.has(payload.iss)) {
      throw new AppError(401, 'Invalid Google token issuer.');
    }

    return payload;
  };
}
