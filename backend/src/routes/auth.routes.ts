import { Router } from 'express';
import type { PrismaClient } from '@prisma/client';
import type { RequestHandler } from 'express';
import { createAuthController } from '../controllers/auth.controller.js';
import type { GoogleVerifier } from '../types.js';

export function createAuthRouter(
  prisma: PrismaClient,
  googleVerifier: GoogleVerifier,
  authenticate: RequestHandler
) {
  const router = Router();
  const controller = createAuthController(prisma, googleVerifier);

  router.get('/csrf-token', controller.getCsrfToken);
  router.post('/register', controller.register);
  router.post('/login', controller.login);
  router.post('/google', controller.googleLogin);
  router.get('/me', authenticate, controller.me);
  router.put('/profile', authenticate, controller.updateProfile);
  router.post('/logout', controller.logout);

  return router;
}
