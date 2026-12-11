import { getAdminDashboard, getAllBookingsAdmin, getAllUsersAdmin } from '../services/admin.service.js';
import { listAllEventsAdmin } from '../services/event.service.js';

export function createAdminController(prisma) {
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
        const bookings = await getAllBookingsAdmin(prisma, req.query);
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
