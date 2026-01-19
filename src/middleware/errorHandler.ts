import type { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { AppError } from '../utils/errors';
import { logger } from './logger';
import { env } from '../config/env';

// Error response interface
interface ErrorResponse {
  success: false;
  error: {
    message: string;
    code: string;
    status: number;
    details?: unknown;
  };
}

/**
 * Global error handler middleware
 */
export const errorHandler = (
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  // Default error values
  let statusCode = 500;
  let code = 'INTERNAL_ERROR';
  let message = 'Internal server error';
  let details: unknown = undefined;

  // Handle operational errors (AppError)
  if (err instanceof AppError) {
    statusCode = err.statusCode;
    code = err.code;
    message = err.message;
  }
  // Handle Zod validation errors
  else if (err instanceof z.ZodError) {
    statusCode = 400;
    code = 'VALIDATION_ERROR';
    message = 'Validation failed';
    details = err.errors.map((e) => ({
      path: e.path.join('.'),
      message: e.message,
    }));
  }
  // Handle JWT errors
  else if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    code = 'INVALID_TOKEN';
    message = 'Invalid token';
  } else if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    code = 'TOKEN_EXPIRED';
    message = 'Token has expired';
  }
  // Handle other errors
  else {
    // Log unexpected errors
    logger.error({
      err,
      req: {
        method: req.method,
        url: req.url,
        headers: req.headers,
      },
    });

    // Don't expose internal error details in production
    if (env.NODE_ENV === 'production') {
      message = 'Internal server error';
    } else {
      message = err.message || 'Internal server error';
    }
  }

  // Build error response
  const errorResponse: ErrorResponse = {
    success: false,
    error: {
      message,
      code,
      status: statusCode,
      ...(details && { details }),
    },
  };

  // Send error response
  res.status(statusCode).json(errorResponse);
};
