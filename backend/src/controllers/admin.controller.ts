import type { PrismaClient } from '@prisma/client';
import type { RequestHandler } from 'express';
import { getAdminDashboard, getAllBookingsAdmin, getAllUsersAdmin } from '../services/admin.service.js';
import { listAllEventsAdmin } from '../services/event.service.js';

interface AdminController {
  dashboard: RequestHandler;
  events: RequestHandler;
  bookings: RequestHandler;
  users: RequestHandler;
}

export function createAdminController(prisma: PrismaClient): AdminController {
  return {
    dashboard: async (req, res, next) => {
      try {
        const data = await getAdminDashboard(prisma);
        res.status(200).json(data);
      } catch (err) {
        next(err);
      }
    },

    events: async (req, res, next) => {
      try {
        const events = await listAllEventsAdmin(prisma);
        res.status(200).json({ events });
      } catch (err) {
        next(err);
      }
    },

    bookings: async (req, res, next) => {
      try {
        const status = typeof req.query.status === 'string' ? req.query.status : undefined;
        const bookings = await getAllBookingsAdmin(prisma, { status });
        res.status(200).json({ bookings });
      } catch (err) {
        next(err);
      }
    },

    users: async (req, res, next) => {
      try {
        const users = await getAllUsersAdmin(prisma);
        res.status(200).json({ users });
      } catch (err) {
        next(err);
      }
    },
  };
}
