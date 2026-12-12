export interface AppEnvironment {
  nodeEnv: string;
  port: number;
  jwtSecret: string;
  jwtExpiresIn: string;
  bcryptSaltRounds: number;
  frontendUrl: string;
  googleClientId: string;
}

export function getEnv(): AppEnvironment {
  const nodeEnv = process.env.NODE_ENV || 'development';
  const jwtSecret = process.env.JWT_SECRET?.trim() || '';
  const port = Number(process.env.PORT || 5000);
  const bcryptSaltRounds = Number(process.env.BCRYPT_SALT_ROUNDS || 12);
  const frontendUrl = process.env.FRONTEND_URL?.trim() || '';

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be an integer between 1 and 65535.');
  }

  if (!Number.isInteger(bcryptSaltRounds) || bcryptSaltRounds < 4 || bcryptSaltRounds > 31) {
    throw new Error('BCRYPT_SALT_ROUNDS must be an integer between 4 and 31.');
  }
  if (nodeEnv === 'production' && bcryptSaltRounds < 10) {
    throw new Error('BCRYPT_SALT_ROUNDS must be at least 10 in production.');
  }

  if (
    nodeEnv === 'production' &&
    (jwtSecret.length < 32 || jwtSecret === 'kata-dev-secret-change-in-production')
  ) {
    throw new Error('Set JWT_SECRET to a unique random value of at least 32 characters in production.');
  }

  if (nodeEnv === 'production' && !frontendUrl) {
    throw new Error('Set FRONTEND_URL to the deployed frontend origin in production.');
  }

  return {
    nodeEnv,
    port,
    jwtSecret: jwtSecret || 'kata-dev-secret-change-in-production',
    jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1d',
    bcryptSaltRounds,
    frontendUrl: frontendUrl || 'http://localhost:5173',
    googleClientId: process.env.GOOGLE_CLIENT_ID || '',
  };
}
