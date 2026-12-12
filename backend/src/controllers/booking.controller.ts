import type { PrismaClient } from '@prisma/client';
import type { Request, RequestHandler } from 'express';
import { AppError } from '../utils/errors.js';
import { bookTicketsSchema } from '../validators/booking.validator.js';
import {
  bookTickets,
  cancelBooking,
  getMyBookings,
} from '../services/booking.service.js';

function requireId(req: Request): string {
  const id = req.params.id;
  if (!id) throw new AppError(400, 'Booking id is required.');
  return id;
}

interface BookingController {
  book: RequestHandler;
  myBookings: RequestHandler;
  cancel: RequestHandler;
}

export function createBookingController(prisma: PrismaClient): BookingController {
  return {
    book: async (req, res, next) => {
      try {
        if (!req.user) {
          throw new AppError(401, 'Authentication required.');
        }
        const { tickets } = bookTicketsSchema.parse(req.body);
        const booking = await bookTickets(prisma, req.user.id, requireId(req), tickets);
        res.status(201).json({ booking });
      } catch (err) {
        next(err);
      }
    },

    myBookings: async (req, res, next) => {
      try {
        if (!req.user) {
          throw new AppError(401, 'Authentication required.');
        }
        const bookings = await getMyBookings(prisma, req.user.id);
        res.status(200).json({ bookings });
      } catch (err) {
        next(err);
      }
    },

    cancel: async (req, res, next) => {
      try {
        if (!req.user) {
          throw new AppError(401, 'Authentication required.');
        }
        const booking = await cancelBooking(prisma, req.user.id, requireId(req));
        res.status(200).json({ booking });
      } catch (err) {
        next(err);
      }
    },
  };
}
