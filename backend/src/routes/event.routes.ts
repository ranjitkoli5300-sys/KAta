import { Router } from 'express';
import type { PrismaClient, Role } from '@prisma/client';
import type { RequestHandler } from 'express';
import { createEventController } from '../controllers/event.controller.js';
import { createBookingController } from '../controllers/booking.controller.js';

export function createEventRouter(
  prisma: PrismaClient,
  authenticate: RequestHandler,
  authorizeRoles: (...allowedRoles: Role[]) => RequestHandler
) {
  const router = Router();
  const eventController = createEventController(prisma);
  const bookingController = createBookingController(prisma);

  router.get('/', eventController.listUpcoming);
  router.get('/search', eventController.search);
  router.get('/:id', eventController.getById);

  router.post('/', authenticate, authorizeRoles('ADMIN'), eventController.create);
  router.put('/:id', authenticate, authorizeRoles('ADMIN'), eventController.update);
  router.delete('/:id', authenticate, authorizeRoles('ADMIN'), eventController.remove);
  router.post('/:id/add-seats', authenticate, authorizeRoles('ADMIN'), eventController.addSeats);

  router.post('/:id/book', authenticate, bookingController.book);

  return router;
}
