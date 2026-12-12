import { bookTicketsSchema } from '../validators/booking.validator.js';
import {
  bookTickets,
  cancelBooking,
  getMyBookings,
} from '../services/booking.service.js';

export function createBookingController(prisma) {
  return {
    book: async (req, res, next) => {
      try {
        const { tickets } = bookTicketsSchema.parse(req.body);
        const booking = await bookTickets(prisma, req.user.id, req.params.id, tickets);
        res.status(201).json({ booking });
      } catch (err) {
        next(err);
      }
    },

    myBookings: async (req, res, next) => {
      try {
        const bookings = await getMyBookings(prisma, req.user.id);
        res.status(200).json({ bookings });
      } catch (err) {
        next(err);
      }
    },

    cancel: async (req, res, next) => {
      try {
        const booking = await cancelBooking(prisma, req.user.id, req.params.id);
        res.status(200).json({ booking });
      } catch (err) {
        next(err);
      }
    },
  };
}
