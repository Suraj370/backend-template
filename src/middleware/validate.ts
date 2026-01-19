import type { Request, Response, NextFunction } from 'express';
import { z, type ZodSchema } from 'zod';

/**
 * Validation middleware factory
 * Validates request body, params, or query against a Zod schema
 */
export const validate = (schema: ZodSchema, source: 'body' | 'params' | 'query' = 'body') => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = req[source];
      req[source] = await schema.parseAsync(data);
      next();
    } catch (error) {
      next(error);
    }
  };
};
