import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function seedAdmin() {
  const adminName = process.env.ADMIN_NAME || 'KATA Admin';
  const adminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || '';

  if (!adminEmail || !adminPassword) {
    throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD environment variables are required to seed the admin account.');
  }

  const saltRounds = Number(process.env.BCRYPT_SALT_ROUNDS || 12);
  const hashedPassword = await bcrypt.hash(adminPassword, saltRounds);

  const existing = await prisma.user.findUnique({ where: { email: adminEmail } });

  if (existing) {
    await prisma.user.update({
      where: { id: existing.id },
      data: {
        name: adminName,
        password: hashedPassword,
        role: 'ADMIN',
        authProvider: existing.googleId ? 'BOTH' : 'LOCAL',
      },
    });
    console.log(`Updated existing admin user: ${adminEmail}`);
  } else {
    await prisma.user.create({
      data: {
        name: adminName,
        email: adminEmail,
        password: hashedPassword,
        role: 'ADMIN',
        authProvider: 'LOCAL',
      },
    });
    console.log(`Created admin user: ${adminEmail}`);
  }
}

async function seedSampleEvents() {
  const now = Date.now();
  const day = 24 * 60 * 60 * 1000;

  const sampleEvents = [
    {
      eventCode: 'KATA-TECH-2027-01',
      name: 'KATA Global Systems Summit 2027',
      description:
        'Flagship engineering conference covering distributed architectures, edge databases, and resilient cloud design.',
      venue: 'Moscone Center West, San Francisco',
      category: 'Technology',
      dateTime: new Date(now + 21 * day),
      ticketPrice: '149.00',
      totalSeats: 400,
      availableSeats: 400,
      image: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1200&q=80',
    },
    {
      eventCode: 'KATA-MUSIC-2027-02',
      name: 'Midnight Resonance Electronic Live',
      description:
        'An immersive spatial-audio concert featuring modular synthesizers and synchronized architectural light design.',
      venue: 'Printworks Arena, London',
      category: 'Music',
      dateTime: new Date(now + 35 * day),
      ticketPrice: '85.50',
      totalSeats: 650,
      availableSeats: 650,
      image: 'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?auto=format&fit=crop&w=1200&q=80',
    },
    {
      eventCode: 'KATA-DESIGN-2027-03',
      name: 'Typographic Futures & Product Craft',
      description:
        'Hands-on workshops and design critiques led by principal product designers and design-system architects.',
      venue: 'Kraftwerk Hall, Berlin',
      category: 'Design',
      dateTime: new Date(now + 48 * day),
      ticketPrice: '120.00',
      totalSeats: 220,
      availableSeats: 220,
      image: 'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?auto=format&fit=crop&w=1200&q=80',
    },
    {
      eventCode: 'KATA-BIZ-2027-04',
      name: 'Founders Capital & Product Forum',
      description:
        'Closed-door fireside conversations on sustainable SaaS economics, B2B distribution, and global expansion.',
      venue: 'Pier 27 Pavilion, New York',
      category: 'Business',
      dateTime: new Date(now + 60 * day),
      ticketPrice: '210.00',
      totalSeats: 180,
      availableSeats: 180,
      image: 'https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&w=1200&q=80',
    },
    {
      eventCode: 'KATA-ARTS-2027-05',
      name: 'Nocturne Digital Art Biennale',
      description:
        'Curated exhibition of generative sculpture, projection mapping, and interactive acoustic installations.',
      venue: 'Mori Art Pavilion, Tokyo',
      category: 'Arts',
      dateTime: new Date(now + 75 * day),
      ticketPrice: '45.00',
      totalSeats: 300,
      availableSeats: 300,
      image: 'https://images.unsplash.com/photo-1518998053901-5348d3961a04?auto=format&fit=crop&w=1200&q=80',
    },
    {
      eventCode: 'KATA-SPORT-2027-06',
      name: 'Metro Night Criterion & Endurance Expo',
      description:
        'Floodlit urban cycling showcase paired with sports performance diagnostics and athlete Q&A.',
      venue: 'Olympic Velodrome, Sydney',
      category: 'Sports',
      dateTime: new Date(now + 90 * day),
      ticketPrice: '64.99',
      totalSeats: 500,
      availableSeats: 500,
      image: 'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=1200&q=80',
    },
  ];

  for (const event of sampleEvents) {
    await prisma.event.upsert({
      where: { eventCode: event.eventCode },
      update: {},
      create: event,
    });
  }
  console.log(`Seeded ${sampleEvents.length} sample upcoming events.`);
}

async function main() {
  await seedAdmin();
  if (process.env.SEED_SAMPLE_EVENTS === 'true') {
    await seedSampleEvents();
  }
}

main()
  .catch((error) => {
    console.error('Seed error:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
