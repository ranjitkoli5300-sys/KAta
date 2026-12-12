import { Router } from 'express';
import { createBookingController } from '../controllers/booking.controller.js';

export function createBookingRouter(prisma, authenticate, dependencies) {
  const router = Router();
  const controller = createBookingController(prisma, dependencies);

  router.get('/me', authenticate, controller.myBookings);
  router.post('/verify-payment', authenticate, controller.verifyPayment);
  router.post('/:id/cancel-pending-payment', authenticate, controller.cancelPendingPayment);
  router.post('/:id/cancel', authenticate, controller.cancel);
  router.post('/:id/resend-ticket', authenticate, controller.resendTicket);

  return router;
}
