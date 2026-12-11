import { Router } from 'express';
import { createBookingController } from '../controllers/booking.controller.js';

export function createBookingRouter(prisma, authenticate) {
  const router = Router();
  const controller = createBookingController(prisma);

  router.get('/me', authenticate, controller.myBookings);
  router.post('/:id/cancel', authenticate, controller.cancel);

  return router;
}
