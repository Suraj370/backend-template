import { describe, test, expect, mock } from 'bun:test';
import type { Request, Response, NextFunction } from 'express';
import { requireRole, requireOwnerOrAdmin } from '../../../src/middleware/rbac';

describe('RBAC Middleware', () => {
  const createMockReq = (user?: any): Partial<Request> => ({
    user,
  });

  const createMockRes = (): Partial<Response> => ({
    status: mock(() => ({ json: mock() })),
    json: mock(),
  });

  const createMockNext = (): NextFunction => mock();

  describe('requireRole', () => {
    test('should allow user with required role', () => {
      const req = createMockReq({
        id: '123',
        email: 'test@example.com',
        role: 'admin',
      }) as Request;
      const res = createMockRes() as Response;
      const next = createMockNext();

      const middleware = requireRole('admin');
      middleware(req, res, next);

      expect(next).toHaveBeenCalled();
      expect((next as any).mock.calls[0][0]).toBeUndefined(); // No error
    });

    test('should allow user with one of multiple required roles', () => {
      const req = createMockReq({
        id: '123',
        email: 'test@example.com',
        role: 'user',
      }) as Request;
      const res = createMockRes() as Response;
      const next = createMockNext();

      const middleware = requireRole('user', 'admin');
      middleware(req, res, next);

      expect(next).toHaveBeenCalled();
      expect((next as any).mock.calls[0][0]).toBeUndefined();
    });

    test('should reject user without required role', () => {
      const req = createMockReq({
        id: '123',
        email: 'test@example.com',
        role: 'user',
      }) as Request;
      const res = createMockRes() as Response;
      const next = createMockNext();

      const middleware = requireRole('admin');
      middleware(req, res, next);

      expect(next).toHaveBeenCalled();
      const error = (next as any).mock.calls[0][0];
      expect(error).toBeDefined();
      expect(error.message).toContain('Insufficient permissions');
      expect(error.statusCode).toBe(403);
    });

    test('should reject unauthenticated request', () => {
      const req = createMockReq() as Request;
      const res = createMockRes() as Response;
      const next = createMockNext();

      const middleware = requireRole('admin');
      middleware(req, res, next);

      expect(next).toHaveBeenCalled();
      const error = (next as any).mock.calls[0][0];
      expect(error).toBeDefined();
      expect(error.message).toContain('Authentication required');
      expect(error.statusCode).toBe(401);
    });
  });

  describe('requireOwnerOrAdmin', () => {
    test('should allow admin to access any resource', () => {
      const req = {
        user: {
          id: '123',
          email: 'admin@example.com',
          role: 'admin',
        },
        params: {
          id: '456', // Different user ID
        },
      } as any as Request;
      const res = createMockRes() as Response;
      const next = createMockNext();

      const getUserId = (req: Request) => req.params.id;
      const middleware = requireOwnerOrAdmin(getUserId);
      middleware(req, res, next);

      expect(next).toHaveBeenCalled();
      expect((next as any).mock.calls[0][0]).toBeUndefined();
    });

    test('should allow user to access their own resource', () => {
      const userId = '123';
      const req = {
        user: {
          id: userId,
          email: 'user@example.com',
          role: 'user',
        },
        params: {
          id: userId,
        },
      } as any as Request;
      const res = createMockRes() as Response;
      const next = createMockNext();

      const getUserId = (req: Request) => req.params.id;
      const middleware = requireOwnerOrAdmin(getUserId);
      middleware(req, res, next);

      expect(next).toHaveBeenCalled();
      expect((next as any).mock.calls[0][0]).toBeUndefined();
    });

    test('should reject user accessing another user resource', () => {
      const req = {
        user: {
          id: '123',
          email: 'user@example.com',
          role: 'user',
        },
        params: {
          id: '456', // Different user ID
        },
      } as any as Request;
      const res = createMockRes() as Response;
      const next = createMockNext();

      const getUserId = (req: Request) => req.params.id;
      const middleware = requireOwnerOrAdmin(getUserId);
      middleware(req, res, next);

      expect(next).toHaveBeenCalled();
      const error = (next as any).mock.calls[0][0];
      expect(error).toBeDefined();
      expect(error.message).toContain('Insufficient permissions');
      expect(error.statusCode).toBe(403);
    });

    test('should reject unauthenticated request', () => {
      const req = {
        params: {
          id: '123',
        },
      } as any as Request;
      const res = createMockRes() as Response;
      const next = createMockNext();

      const getUserId = (req: Request) => req.params.id;
      const middleware = requireOwnerOrAdmin(getUserId);
      middleware(req, res, next);

      expect(next).toHaveBeenCalled();
      const error = (next as any).mock.calls[0][0];
      expect(error).toBeDefined();
      expect(error.message).toContain('Authentication required');
    });
  });
});
