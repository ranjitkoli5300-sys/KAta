import { Router } from 'express';
import { createEventController } from '../controllers/event.controller.js';
import { createBookingController } from '../controllers/booking.controller.js';

export function createEventRouter(prisma, authenticate, authorizeRoles) {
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
