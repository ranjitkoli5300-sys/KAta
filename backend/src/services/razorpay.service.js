import { createHmac, timingSafeEqual } from 'node:crypto';
import Razorpay from 'razorpay';
import { getEnv } from '../config/env.js';
import { AppError } from '../utils/errors.js';

function getClient() {
  const { razorpayKeyId, razorpayKeySecret } = getEnv();
  if (!razorpayKeyId || !razorpayKeySecret) {
    throw new AppError(503, 'Razorpay is not configured on the server.');
  }
  return new Razorpay({ key_id: razorpayKeyId, key_secret: razorpayKeySecret });
}

function safeSignatureEquals(received, expected) {
  if (typeof received !== 'string' || !/^[a-f0-9]{64}$/i.test(received)) return false;
  const receivedBytes = Buffer.from(received, 'hex');
  const expectedBytes = Buffer.from(expected, 'hex');
  return receivedBytes.length === expectedBytes.length && timingSafeEqual(receivedBytes, expectedBytes);
}

export function createRazorpayService() {
  return {
    getKeyId: () => getEnv().razorpayKeyId,
    createOrder: (data) => getClient().orders.create(data),
    verifyPaymentSignature: ({ orderId, paymentId, signature }) => {
      const { razorpayKeySecret } = getEnv();
      if (!razorpayKeySecret) throw new AppError(503, 'Razorpay is not configured on the server.');
      const expected = createHmac('sha256', razorpayKeySecret)
        .update(`${orderId}|${paymentId}`)
        .digest('hex');
      return safeSignatureEquals(signature, expected);
    },
    verifyWebhookSignature: (body, signature) => {
      const { razorpayWebhookSecret } = getEnv();
      if (!razorpayWebhookSecret) {
        throw new AppError(503, 'Razorpay webhooks are not configured on the server.');
      }
      const expected = createHmac('sha256', razorpayWebhookSecret).update(body).digest('hex');
      return safeSignatureEquals(signature, expected);
    },
  };
}
