import 'dotenv/config';
import { createApp } from './app.js';
import { getEnv } from './config/env.js';
import getPrisma from './config/prisma.js';

const { port } = getEnv();
const prisma = getPrisma();
const app = createApp({ prisma });

const server = app.listen(port, () => {
  console.log(`KATA API server listening on port ${port}`);
});

async function shutdown(signal) {
  console.log(`Received ${signal}, shutting down KATA API...`);
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
