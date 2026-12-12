import express from 'express';
import type { PrismaClient } from '@prisma/client';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { getEnv } from './config/env.js';
import getPrisma from './config/prisma.js';
import { createGoogleVerifier } from './utils/googleAuth.js';
import { createAuthMiddleware } from './middleware/auth.middleware.js';
import { csrfProtection } from './middleware/csrf.middleware.js';
import { notFoundHandler, errorHandler } from './middleware/error.middleware.js';
import { createAuthRouter } from './routes/auth.routes.js';
import { createEventRouter } from './routes/event.routes.js';
import { createBookingRouter } from './routes/booking.routes.js';
import { createAdminRouter } from './routes/admin.routes.js';
import type { GoogleVerifier } from './types.js';

interface AppOptions {
  prisma?: PrismaClient;
  googleVerifier?: GoogleVerifier;
}

export function createApp(options: AppOptions = {}) {
  const prisma = options.prisma || getPrisma();
  const googleVerifier = options.googleVerifier || createGoogleVerifier();
  const { frontendUrl } = getEnv();

  const app = express();
  app.set('trust proxy', 1);

  app.use(
    helmet({
      crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
    })
  );

  const allowedOrigins = frontendUrl
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
          callback(null, true);
        } else {
          callback(new Error('CORS policy: origin not allowed'));
        }
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());
  app.use(csrfProtection);

  app.get('/api/health', (req, res) => {
    res.status(200).json({ status: 'ok', service: 'KATA API' });
  });

  const { authenticate, authorizeRoles } = createAuthMiddleware(prisma);

  app.use('/api/auth', createAuthRouter(prisma, googleVerifier, authenticate));
  app.use('/api/events', createEventRouter(prisma, authenticate, authorizeRoles));
  app.use('/api/bookings', createBookingRouter(prisma, authenticate));
  app.use('/api/admin', createAdminRouter(prisma, authenticate, authorizeRoles));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

export default createApp;
