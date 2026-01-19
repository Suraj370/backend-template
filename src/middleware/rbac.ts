import type { Request, Response, NextFunction } from 'express';
import { ForbiddenError, UnauthorizedError } from '../utils/errors';
import type { UserRole } from '../db/schema';

/**
 * Role-based access control middleware factory
 * Checks if user has required role(s)
 */
export const requireRole = (...roles: UserRole[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      // Check if user is authenticated
      if (!req.user) {
        throw new UnauthorizedError('Authentication required');
      }

      // Check if user has required role
      if (!roles.includes(req.user.role)) {
        throw new ForbiddenError('Insufficient permissions');
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};

/**
 * Check if authenticated user can access their own resource or is admin
 */
export const requireOwnerOrAdmin = (getUserId: (req: Request) => string) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      // Check if user is authenticated
      if (!req.user) {
        throw new UnauthorizedError('Authentication required');
      }

      const resourceUserId = getUserId(req);

      // Allow if user is admin or accessing their own resource
      if (req.user.role === 'admin' || req.user.id === resourceUserId) {
        next();
      } else {
        throw new ForbiddenError('Insufficient permissions');
      }
    } catch (error) {
      next(error);
    }
  };
};
