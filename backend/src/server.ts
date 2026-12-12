import 'dotenv/config';
import { createApp } from './app.js';
import { getEnv } from './config/env.js';
import getPrisma from './config/prisma.js';
import { expirePendingBookings } from './services/booking.service.js';

const { port } = getEnv();
const prisma = getPrisma();
const app = createApp({ prisma });
const paymentCleanupTimer = setInterval(() => {
  expirePendingBookings(prisma).catch((err) => {
    console.error('Failed to release legacy pending reservations:', err);
  });
}, 60 * 1000);
paymentCleanupTimer.unref();

const server = app.listen(port, () => {
  console.log(`KATA API server listening on port ${port}`);
});

async function shutdown(signal: NodeJS.Signals) {
  console.log(`Received ${signal}, shutting down KATA API...`);
  clearInterval(paymentCleanupTimer);
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
