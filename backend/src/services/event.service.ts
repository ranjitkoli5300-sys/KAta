import { Prisma } from '@prisma/client';
import type { PrismaClient } from '@prisma/client';
import type { z } from 'zod';
import { AppError } from '../utils/errors.js';
import {
  createEventSchema,
  eventSearchQuerySchema,
  upcomingEventsQuerySchema,
  updateEventSchema,
} from '../validators/event.validator.js';

type SortField = 'dateTime' | 'name' | 'createdAt';
type UpcomingEventsQuery = z.infer<typeof upcomingEventsQuerySchema>;
type EventSearchQuery = z.infer<typeof eventSearchQuerySchema>;
const TX_OPTIONS = { maxWait: 10000, timeout: 15000 };

function isSortField(value: string): value is SortField {
  return value === 'dateTime' || value === 'name' || value === 'createdAt';
}

function buildOrderBy(sortBy = 'dateTime', order = 'asc'): Prisma.EventOrderByWithRelationInput {
  const field: SortField = isSortField(sortBy) ? sortBy : 'dateTime';
  const dir = order === 'desc' ? 'desc' : 'asc';
  return { [field]: dir };
}

export async function listUpcomingEvents(prisma: PrismaClient, query: UpcomingEventsQuery = {}) {
  const page = query.page ?? 1;
  const limit = query.limit ?? 9;
  const skip = (page - 1) * limit;

  const where: Prisma.EventWhereInput = {
    isDeleted: false,
    dateTime: { gte: new Date() },
  };

  if (query.category && query.category !== 'All') {
    where.category = { equals: query.category, mode: 'insensitive' };
  }

  const orderBy = buildOrderBy(query.sortBy, query.order);

  const [events, total] = await Promise.all([
    prisma.event.findMany({ where, orderBy, skip, take: limit }),
    prisma.event.count({ where }),
  ]);

  return {
    events,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function searchEvents(prisma: PrismaClient, query: EventSearchQuery = {}) {
  const page = query.page ?? 1;
  const limit = query.limit ?? 12;
  const skip = (page - 1) * limit;

  const where: Prisma.EventWhereInput = {
    isDeleted: false,
  };

  const dateTimeFilter: Prisma.DateTimeFilter = {};
  if (query.includePast !== 'true') dateTimeFilter.gte = new Date();

  if (query.q && query.q.trim()) {
    const term = query.q.trim();
    where.OR = [
      { name: { contains: term, mode: 'insensitive' } },
      { venue: { contains: term, mode: 'insensitive' } },
      { description: { contains: term, mode: 'insensitive' } },
      { eventCode: { contains: term, mode: 'insensitive' } },
    ];
  }

  if (query.venue && query.venue.trim()) {
    where.venue = { contains: query.venue.trim(), mode: 'insensitive' };
  }

  if (query.category && query.category !== 'All') {
    where.category = { equals: query.category.trim(), mode: 'insensitive' };
  }

  if (query.startDate) dateTimeFilter.gte = query.startDate;
  if (query.endDate) dateTimeFilter.lte = query.endDate;
  if (Object.keys(dateTimeFilter).length) where.dateTime = dateTimeFilter;

  const ticketPriceFilter: Prisma.DecimalFilter = {};
  if (query.minPrice !== undefined) ticketPriceFilter.gte = new Prisma.Decimal(query.minPrice);
  if (query.maxPrice !== undefined) ticketPriceFilter.lte = new Prisma.Decimal(query.maxPrice);
  if (Object.keys(ticketPriceFilter).length) where.ticketPrice = ticketPriceFilter;

  const orderBy = buildOrderBy(query.sortBy, query.order);

  const [events, total] = await Promise.all([
    prisma.event.findMany({ where, orderBy, skip, take: limit }),
    prisma.event.count({ where }),
  ]);

  return {
    events,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function listAllEventsAdmin(prisma: PrismaClient) {
  return prisma.event.findMany({
    where: { isDeleted: false },
    orderBy: { dateTime: 'asc' },
  });
}

export async function getEventById(prisma: PrismaClient, id: string) {
  const event = await prisma.event.findUnique({ where: { id } });
  if (!event || event.isDeleted) {
    throw new AppError(404, 'Event not found.');
  }
  return event;
}

export async function createEvent(prisma: PrismaClient, data: z.infer<typeof createEventSchema>) {
  const existing = await prisma.event.findUnique({ where: { eventCode: data.eventCode } });
  if (existing) {
    throw new AppError(409, `Event code "${data.eventCode}" already exists.`);
  }

  return prisma.event.create({
    data: {
      eventCode: data.eventCode,
      name: data.name,
      description: data.description,
      venue: data.venue,
      category: data.category,
      dateTime: data.dateTime,
      ticketPrice: new Prisma.Decimal(data.ticketPrice),
      totalSeats: data.totalSeats,
      availableSeats: data.totalSeats,
      image: data.image || null,
    },
  });
}

export async function updateEvent(prisma: PrismaClient, id: string, data: z.infer<typeof updateEventSchema>) {
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw<Array<{ id: string }>>`
      SELECT id FROM "events" WHERE id = ${id} FOR UPDATE
    `;

    const existing = await tx.event.findUnique({ where: { id } });
    if (!existing || existing.isDeleted) {
      throw new AppError(404, 'Event not found.');
    }

    if (data.eventCode && data.eventCode !== existing.eventCode) {
      const codeMatch = await tx.event.findUnique({ where: { eventCode: data.eventCode } });
      if (codeMatch) {
        throw new AppError(409, `Event code "${data.eventCode}" is already in use.`);
      }
    }

    const updateData: Prisma.EventUpdateInput = { ...data };
    if (data.ticketPrice !== undefined) {
      updateData.ticketPrice = new Prisma.Decimal(data.ticketPrice);
    }
    if (data.image !== undefined) {
      updateData.image = data.image || null;
    }

    if (data.totalSeats !== undefined) {
      const bookedSeats = existing.totalSeats - existing.availableSeats;
      if (data.totalSeats < bookedSeats) {
        throw new AppError(
          400,
          `Total seats (${data.totalSeats}) cannot be less than already booked seats (${bookedSeats}).`
        );
      }
      updateData.availableSeats = data.totalSeats - bookedSeats;
    }

    return tx.event.update({
      where: { id },
      data: updateData,
    });
  }, TX_OPTIONS);
}

export async function deleteEvent(prisma: PrismaClient, id: string) {
  const existing = await prisma.event.findUnique({
    where: { id },
    include: { _count: { select: { bookings: true } } },
  });

  if (!existing || existing.isDeleted) {
    throw new AppError(404, 'Event not found.');
  }

  const bookingCount = existing._count?.bookings || 0;
  if (bookingCount > 0) {
    const archived = await prisma.event.update({
      where: { id },
      data: { isDeleted: true },
    });
    return {
      archived: true,
      message: 'Event archived to preserve existing booking history.',
      event: archived,
    };
  }

  await prisma.event.delete({ where: { id } });
  return {
    archived: false,
    message: 'Event deleted successfully.',
  };
}

export async function addSeatsToEvent(prisma: PrismaClient, id: string, seats: number) {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.event.findUnique({ where: { id } });
    if (!existing || existing.isDeleted) {
      throw new AppError(404, 'Event not found.');
    }

    return tx.event.update({
      where: { id },
      data: {
        totalSeats: { increment: seats },
        availableSeats: { increment: seats },
      },
    });
  });
}
