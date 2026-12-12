import { AppError } from '../utils/errors.js';
import { confirmPaymentFromWebhook } from '../services/booking.service.js';
import { deliverTicketEmail } from '../services/ticket.service.js';

export function createPaymentWebhookController(prisma, paymentGateway, emailService) {
  return async (req, res, next) => {
    try {
      const signature = req.get('x-razorpay-signature');
      if (!paymentGateway.verifyWebhookSignature(req.body, signature)) {
        return res.status(400).json({ error: 'Invalid Razorpay webhook signature.' });
      }

      let payload;
      try {
        payload = JSON.parse(req.body.toString('utf8'));
      } catch {
        throw new AppError(400, 'Invalid Razorpay webhook payload.');
      }
      if (!payload || typeof payload !== 'object') {
        throw new AppError(400, 'Invalid Razorpay webhook payload.');
      }

      if (payload.event !== 'payment.captured') {
        return res.status(200).json({ received: true });
      }

      const payment = payload.payload?.payment?.entity;
      if (!payment?.order_id || !payment?.id) {
        throw new AppError(400, 'Razorpay payment details are missing from the webhook.');
      }

      const result = await confirmPaymentFromWebhook(prisma, {
        orderId: payment.order_id,
        paymentId: payment.id,
      });

      await deliverTicketEmail(prisma, emailService, result.booking);

      return res.status(200).json({ received: true });
    } catch (err) {
      return next(err);
    }
  };
}
