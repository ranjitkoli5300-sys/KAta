import type { PrismaClient, Role } from '@prisma/client';
import type { RequestHandler } from 'express';
import { AppError } from '../utils/errors.js';
import { TOKEN_COOKIE_NAME, verifyJwt } from '../utils/jwt.js';

export function createAuthMiddleware(prisma: PrismaClient): {
  authenticate: RequestHandler;
  authorizeRoles: (...allowedRoles: Role[]) => RequestHandler;
} {
  const authenticate: RequestHandler = async (req, res, next) => {
    try {
      const token = req.cookies?.[TOKEN_COOKIE_NAME];
      if (!token) {
        return next(new AppError(401, 'Authentication required. Please log in.'));
      }

      let decoded;
      try {
        decoded = verifyJwt(token);
      } catch {
        return next(new AppError(401, 'Invalid or expired authentication session.'));
      }

      const user = await prisma.user.findUnique({
        where: { id: decoded.userId },
        select: {
          id: true,
          name: true,
          email: true,
          profileImage: true,
          authProvider: true,
          role: true,
          createdAt: true,
          updatedAt: true,
        },
      });

      if (!user) {
        return next(new AppError(401, 'Authenticated user account not found.'));
      }

      req.user = user;
      return next();
    } catch (err) {
      return next(err);
    }
  };

  function authorizeRoles(...allowedRoles: Role[]): RequestHandler {
    return (req, res, next) => {
      if (!req.user) {
        return next(new AppError(401, 'Authentication required.'));
      }
      if (!allowedRoles.includes(req.user.role)) {
        return next(new AppError(403, 'Forbidden: insufficient permissions for this action.'));
      }
      return next();
    };
  }

  return { authenticate, authorizeRoles };
}
