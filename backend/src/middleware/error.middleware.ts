import { ZodError } from 'zod';
import type { ErrorRequestHandler, RequestHandler } from 'express';
import { AppError, getUniqueConstraintTarget, isPrismaUniqueConstraintError } from '../utils/errors.js';

export const notFoundHandler: RequestHandler = (req, res) => {
  res.status(404).json({
    error: `Route not found: ${req.method} ${req.originalUrl}`,
  });
};

export const errorHandler: ErrorRequestHandler = (err: unknown, req, res, _next) => {
  if (err instanceof ZodError) {
    const firstMessage = err.errors[0]?.message || 'Validation failed.';
    return res.status(400).json({
      error: firstMessage,
      details: err.errors.map((e) => ({ path: e.path.join('.'), message: e.message })),
    });
  }

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: err.message,
      ...(err.details ? { details: err.details } : {}),
    });
  }

  // Prisma unique constraint error
  if (isPrismaUniqueConstraintError(err)) {
    const target = getUniqueConstraintTarget(err);
    return res.status(409).json({
      error: `Duplicate value violates unique constraint (${target}).`,
    });
  };

  if (process.env.NODE_ENV !== 'test') {
    console.error('Unhandled server error:', err);
  }

  return res.status(500).json({
    error: 'Internal server error.',
  });
}
