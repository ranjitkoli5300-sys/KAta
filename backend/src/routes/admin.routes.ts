import { Router } from 'express';
import type { PrismaClient, Role } from '@prisma/client';
import type { RequestHandler } from 'express';
import { createAdminController } from '../controllers/admin.controller.js';

export function createAdminRouter(
  prisma: PrismaClient,
  authenticate: RequestHandler,
  authorizeRoles: (...allowedRoles: Role[]) => RequestHandler
) {
  const router = Router();
  const controller = createAdminController(prisma);

  router.use(authenticate, authorizeRoles('ADMIN'));

  router.get('/dashboard', controller.dashboard);
  router.get('/events', controller.events);
  router.get('/bookings', controller.bookings);
  router.get('/users', controller.users);

  return router;
}
