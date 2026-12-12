import { bookTicketsSchema, verifyPaymentSchema } from '../validators/booking.validator.js';
import {
  cancelBooking,
  cancelPendingPayment,
  confirmPayment,
  createPaymentOrder,
  getConfirmedBookingForTicketEmail,
  getMyBookings,
} from '../services/booking.service.js';
import { deliverTicketEmail } from '../services/ticket.service.js';

export function createBookingController(prisma, { paymentGateway, emailService }) {
  return {
    createPaymentOrder: async (req, res, next) => {
      try {
        const { tickets } = bookTicketsSchema.parse(req.body);
        const booking = await createPaymentOrder(
          prisma,
          paymentGateway,
          req.user.id,
          req.params.id,
          tickets
        );
        res.status(201).json({
          bookingId: booking.id,
          keyId: paymentGateway.getKeyId(),
          order: {
            id: booking.razorpayOrderId,
            amount: booking.totalPrice.mul(100).toNumber(),
            currency: 'INR',
            receipt: booking.id,
          },
          expiresAt: booking.paymentExpiresAt,
        });
      } catch (err) {
        next(err);
      }
    },

    verifyPayment: async (req, res, next) => {
      try {
        const input = verifyPaymentSchema.parse(req.body);
        const result = await confirmPayment(prisma, paymentGateway, req.user.id, {
          orderId: input.razorpay_order_id,
          paymentId: input.razorpay_payment_id,
          signature: input.razorpay_signature,
        });

        let emailSent = Boolean(result.booking.ticketEmailSentAt);
        try {
          const delivery = await deliverTicketEmail(prisma, emailService, result.booking);
          emailSent = delivery.sent;
        } catch (error) {
          console.error(`Ticket email failed for booking ${result.booking.id}:`, error.message);
        }

        res.status(200).json({
          booking: result.booking,
          emailSent,
          ...(!emailSent
            ? { message: 'Payment succeeded, but ticket email is not confirmed yet. Please retry from My Bookings.' }
            : {}),
        });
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

    cancelPendingPayment: async (req, res, next) => {
      try {
        const result = await cancelPendingPayment(prisma, req.user.id, req.params.id);
        res.status(200).json(result);
      } catch (err) {
        next(err);
      }
    },

    resendTicket: async (req, res, next) => {
      try {
        const booking = await getConfirmedBookingForTicketEmail(prisma, req.user.id, req.params.id);
        await emailService.sendTicketEmail({
          email: booking.user.email,
          name: booking.user.name,
          booking,
        });
        const updated = await prisma.booking.updateMany({
          where: { id: booking.id, status: 'CONFIRMED' },
          data: { ticketEmailSentAt: new Date(), ticketEmailClaimedAt: null },
        });
        if (updated.count !== 1) throw new Error('Ticket was sent but its delivery status could not be saved.');
        res.status(200).json({ message: 'Ticket details were sent to your email.' });
      } catch (err) {
        next(err);
      }
    },
  };
}
