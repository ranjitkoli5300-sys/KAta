import { createEventSchema, updateEventSchema, addSeatsSchema } from '../validators/event.validator.js';
import {
  listUpcomingEvents,
  searchEvents,
  getEventById,
  createEvent,
  updateEvent,
  deleteEvent,
  addSeatsToEvent,
} from '../services/event.service.js';

export function createEventController(prisma) {
  return {
    listUpcoming: async (req, res, next) => {
      try {
        const result = await listUpcomingEvents(prisma, req.query);
        res.status(200).json(result);
      } catch (err) {
        next(err);
      }
    },

    search: async (req, res, next) => {
      try {
        const result = await searchEvents(prisma, req.query);
        res.status(200).json(result);
      } catch (err) {
        next(err);
      }
    },

    getById: async (req, res, next) => {
      try {
        const event = await getEventById(prisma, req.params.id);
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
        const event = await updateEvent(prisma, req.params.id, input);
        res.status(200).json({ event });
      } catch (err) {
        next(err);
      }
    },

    remove: async (req, res, next) => {
      try {
        const result = await deleteEvent(prisma, req.params.id);
        res.status(200).json(result);
      } catch (err) {
        next(err);
      }
    },

    addSeats: async (req, res, next) => {
      try {
        const { seats } = addSeatsSchema.parse(req.body);
        const event = await addSeatsToEvent(prisma, req.params.id, seats);
        res.status(200).json({ event });
      } catch (err) {
        next(err);
      }
    },
  };
}
