import { describe, test, expect, mock } from 'bun:test';
import type { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { validate } from '../../../src/middleware/validate';

describe('Validation Middleware', () => {
  const createMockReq = (data: any, source: 'body' | 'params' | 'query' = 'body'): Partial<Request> => ({
    [source]: data,
  } as any);

  const createMockRes = (): Partial<Response> => ({
    status: mock(() => ({ json: mock() })),
    json: mock(),
  });

  const createMockNext = (): NextFunction => mock();

  describe('body validation', () => {
    const schema = z.object({
      email: z.string().email(),
      age: z.number().min(18),
    });

    test('should validate and pass valid body data', async () => {
      const validData = {
        email: 'test@example.com',
        age: 25,
      };

      const req = createMockReq(validData, 'body') as Request;
      const res = createMockRes() as Response;
      const next = createMockNext();

      const middleware = validate(schema, 'body');
      await middleware(req, res, next);

      expect(next).toHaveBeenCalled();
      expect((next as any).mock.calls[0][0]).toBeUndefined(); // No error
      expect(req.body).toEqual(validData);
    });

    test('should reject invalid email', async () => {
      const invalidData = {
        email: 'not-an-email',
        age: 25,
      };

      const req = createMockReq(invalidData, 'body') as Request;
      const res = createMockRes() as Response;
      const next = createMockNext();

      const middleware = validate(schema, 'body');
      await middleware(req, res, next);

      expect(next).toHaveBeenCalled();
      const error = (next as any).mock.calls[0][0];
      expect(error).toBeDefined();
    });

    test('should reject age below minimum', async () => {
      const invalidData = {
        email: 'test@example.com',
        age: 16,
      };

      const req = createMockReq(invalidData, 'body') as Request;
      const res = createMockRes() as Response;
      const next = createMockNext();

      const middleware = validate(schema, 'body');
      await middleware(req, res, next);

      expect(next).toHaveBeenCalled();
      const error = (next as any).mock.calls[0][0];
      expect(error).toBeDefined();
    });

    test('should reject missing required fields', async () => {
      const invalidData = {
        email: 'test@example.com',
      };

      const req = createMockReq(invalidData, 'body') as Request;
      const res = createMockRes() as Response;
      const next = createMockNext();

      const middleware = validate(schema, 'body');
      await middleware(req, res, next);

      expect(next).toHaveBeenCalled();
      const error = (next as any).mock.calls[0][0];
      expect(error).toBeDefined();
    });
  });

  describe('params validation', () => {
    const schema = z.object({
      id: z.string().uuid(),
    });

    test('should validate valid UUID in params', async () => {
      const validData = {
        id: '123e4567-e89b-12d3-a456-426614174000',
      };

      const req = createMockReq(validData, 'params') as Request;
      const res = createMockRes() as Response;
      const next = createMockNext();

      const middleware = validate(schema, 'params');
      await middleware(req, res, next);

      expect(next).toHaveBeenCalled();
      expect((next as any).mock.calls[0][0]).toBeUndefined();
    });

    test('should reject invalid UUID in params', async () => {
      const invalidData = {
        id: 'not-a-uuid',
      };

      const req = createMockReq(invalidData, 'params') as Request;
      const res = createMockRes() as Response;
      const next = createMockNext();

      const middleware = validate(schema, 'params');
      await middleware(req, res, next);

      expect(next).toHaveBeenCalled();
      const error = (next as any).mock.calls[0][0];
      expect(error).toBeDefined();
    });
  });

  describe('query validation', () => {
    const schema = z.object({
      page: z.string().regex(/^\d+$/),
      limit: z.string().regex(/^\d+$/),
    });

    test('should validate valid query params', async () => {
      const validData = {
        page: '1',
        limit: '10',
      };

      const req = createMockReq(validData, 'query') as Request;
      const res = createMockRes() as Response;
      const next = createMockNext();

      const middleware = validate(schema, 'query');
      await middleware(req, res, next);

      expect(next).toHaveBeenCalled();
      expect((next as any).mock.calls[0][0]).toBeUndefined();
    });

    test('should reject invalid query params', async () => {
      const invalidData = {
        page: 'abc',
        limit: 'xyz',
      };

      const req = createMockReq(invalidData, 'query') as Request;
      const res = createMockRes() as Response;
      const next = createMockNext();

      const middleware = validate(schema, 'query');
      await middleware(req, res, next);

      expect(next).toHaveBeenCalled();
      const error = (next as any).mock.calls[0][0];
      expect(error).toBeDefined();
    });
  });

  describe('optional fields', () => {
    const schema = z.object({
      name: z.string(),
      email: z.string().email().optional(),
    });

    test('should validate with optional field present', async () => {
      const validData = {
        name: 'John',
        email: 'john@example.com',
      };

      const req = createMockReq(validData, 'body') as Request;
      const res = createMockRes() as Response;
      const next = createMockNext();

      const middleware = validate(schema, 'body');
      await middleware(req, res, next);

      expect(next).toHaveBeenCalled();
      expect((next as any).mock.calls[0][0]).toBeUndefined();
    });

    test('should validate with optional field missing', async () => {
      const validData = {
        name: 'John',
      };

      const req = createMockReq(validData, 'body') as Request;
      const res = createMockRes() as Response;
      const next = createMockNext();

      const middleware = validate(schema, 'body');
      await middleware(req, res, next);

      expect(next).toHaveBeenCalled();
      expect((next as any).mock.calls[0][0]).toBeUndefined();
    });
  });
});
