import { Router } from 'express';
import { createAuthController } from '../controllers/auth.controller.js';

export function createAuthRouter(prisma, googleVerifier, authenticate, emailService) {
  const router = Router();
  const controller = createAuthController(prisma, googleVerifier, emailService);

  router.get('/csrf-token', controller.getCsrfToken);
  router.post('/register', controller.register);
  router.post('/login', controller.login);
  router.post('/resend-otp', controller.resendOtp);
  router.post('/verify-otp', controller.verifyOtp);
  router.post('/google', controller.googleLogin);
  router.get('/me', authenticate, controller.me);
  router.put('/profile', authenticate, controller.updateProfile);
  router.post('/logout', controller.logout);

  return router;
}
