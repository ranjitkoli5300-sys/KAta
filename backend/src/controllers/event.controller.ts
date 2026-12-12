import type { PrismaClient } from '@prisma/client';
import type { Request, RequestHandler } from 'express';
import { AppError } from '../utils/errors.js';
import {
  createEventSchema,
  eventSearchQuerySchema,
  upcomingEventsQuerySchema,
  updateEventSchema,
  addSeatsSchema,
} from '../validators/event.validator.js';
import {
  listUpcomingEvents,
  searchEvents,
  getEventById,
  createEvent,
  updateEvent,
  deleteEvent,
  addSeatsToEvent,
} from '../services/event.service.js';

function requireId(req: Request): string {
  const id = req.params.id;
  if (!id) throw new AppError(400, 'Event id is required.');
  return id;
}

interface EventController {
  listUpcoming: RequestHandler;
  search: RequestHandler;
  getById: RequestHandler;
  create: RequestHandler;
  update: RequestHandler;
  remove: RequestHandler;
  addSeats: RequestHandler;
}

export function createEventController(prisma: PrismaClient): EventController {
  return {
    listUpcoming: async (req, res, next) => {
      try {
        const query = upcomingEventsQuerySchema.parse(req.query);
        const result = await listUpcomingEvents(prisma, query);
        res.status(200).json(result);
      } catch (err) {
        next(err);
      }
    },

    search: async (req, res, next) => {
      try {
        const query = eventSearchQuerySchema.parse(req.query);
        const result = await searchEvents(prisma, query);
        res.status(200).json(result);
      } catch (err) {
        next(err);
      }
    },

    getById: async (req, res, next) => {
      try {
        const event = await getEventById(prisma, requireId(req));
        res.status(200).json({ event });
      } catch (err) {
        next(err);
      }
    },

    create: async (req, res, next) => {
      try {
        const input = createEventSchema.parse(req.body);
        const event = await createEvent(prisma, input);
        res.status(201).json({ event });
      } catch (err) {
        next(err);
      }
    },

    update: async (req, res, next) => {
      try {
        const input = updateEventSchema.parse(req.body);
        const event = await updateEvent(prisma, requireId(req), input);
        res.status(200).json({ event });
      } catch (err) {
        next(err);
      }
    },

    remove: async (req, res, next) => {
      try {
        const result = await deleteEvent(prisma, requireId(req));
        res.status(200).json(result);
      } catch (err) {
        next(err);
      }
    },

    addSeats: async (req, res, next) => {
      try {
        const { seats } = addSeatsSchema.parse(req.body);
        const event = await addSeatsToEvent(prisma, requireId(req), seats);
        res.status(200).json({ event });
      } catch (err) {
        next(err);
      }
    },
  };
}
