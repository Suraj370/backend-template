import { describe, test, expect, beforeEach } from 'bun:test';
import * as tokenService from '../../../src/services/token.service';
import * as userService from '../../../src/services/user.service';
import { cleanupDatabase } from '../../setup/database';
import { hashPassword } from '../../../src/utils/password';
import { UnauthorizedError } from '../../../src/utils/errors';
import { generateRefreshToken } from '../../../src/utils/jwt';

describe('Token Service', () => {
  beforeEach(async () => {
    await cleanupDatabase();
  });

  describe('createRefreshToken', () => {
    test('should create refresh token in database', async () => {
      const user = await userService.createUser({
        email: 'token@test.com',
        password: await hashPassword('Test123!Password'),
        role: 'user',
      });

      const token = generateRefreshToken({
        userId: user.id,
        email: user.email,
        role: user.role,
      });

      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
      const userAgent = 'Test Browser';
      const ipAddress = '127.0.0.1';

      await tokenService.createRefreshToken(token, user.id, expiresAt, userAgent, ipAddress);

      // Verify it can be validated
      const userId = await tokenService.validateRefreshToken(token);
      expect(userId).toBe(user.id);
    });

    test('should create refresh token without optional fields', async () => {
      const user = await userService.createUser({
        email: 'tokennoopt@test.com',
        password: await hashPassword('Test123!Password'),
        role: 'user',
      });

      const token = generateRefreshToken({
        userId: user.id,
        email: user.email,
        role: user.role,
      });

      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

      await tokenService.createRefreshToken(token, user.id, expiresAt);

      const userId = await tokenService.validateRefreshToken(token);
      expect(userId).toBe(user.id);
    });
  });

  describe('validateRefreshToken', () => {
    test('should validate active refresh token', async () => {
      const user = await userService.createUser({
        email: 'validate@test.com',
        password: await hashPassword('Test123!Password'),
        role: 'user',
      });

      const token = generateRefreshToken({
        userId: user.id,
        email: user.email,
        role: user.role,
      });

      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

      await tokenService.createRefreshToken(token, user.id, expiresAt);

      const userId = await tokenService.validateRefreshToken(token);

      expect(userId).toBe(user.id);
    });

    test('should reject non-existent token', async () => {
      const fakeToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.fake.token';

      await expect(tokenService.validateRefreshToken(fakeToken)).rejects.toThrow(UnauthorizedError);
    });

    test('should reject revoked token', async () => {
      const user = await userService.createUser({
        email: 'revoked@test.com',
        password: await hashPassword('Test123!Password'),
        role: 'user',
      });

      const token = generateRefreshToken({
        userId: user.id,
        email: user.email,
        role: user.role,
      });

      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

      await tokenService.createRefreshToken(token, user.id, expiresAt);
      await tokenService.revokeRefreshToken(token);

      await expect(tokenService.validateRefreshToken(token)).rejects.toThrow(UnauthorizedError);
    });

    test('should reject expired token', async () => {
      const user = await userService.createUser({
        email: 'expired@test.com',
        password: await hashPassword('Test123!Password'),
        role: 'user',
      });

      const token = generateRefreshToken({
        userId: user.id,
        email: user.email,
        role: user.role,
      });

      // Set expiry to the past
      const expiresAt = new Date(Date.now() - 1000);

      await tokenService.createRefreshToken(token, user.id, expiresAt);

      await expect(tokenService.validateRefreshToken(token)).rejects.toThrow(UnauthorizedError);
    });
  });

  describe('revokeRefreshToken', () => {
    test('should revoke refresh token', async () => {
      const user = await userService.createUser({
        email: 'revoketest@test.com',
        password: await hashPassword('Test123!Password'),
        role: 'user',
      });

      const token = generateRefreshToken({
        userId: user.id,
        email: user.email,
        role: user.role,
      });

      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

      await tokenService.createRefreshToken(token, user.id, expiresAt);

      // Verify token is valid
      const userId = await tokenService.validateRefreshToken(token);
      expect(userId).toBe(user.id);

      // Revoke token
      await tokenService.revokeRefreshToken(token);

      // Verify token is now invalid
      await expect(tokenService.validateRefreshToken(token)).rejects.toThrow(UnauthorizedError);
    });
  });

  describe('revokeAllUserTokens', () => {
    test('should revoke all tokens for a user', async () => {
      const user = await userService.createUser({
        email: 'revokeall@test.com',
        password: await hashPassword('Test123!Password'),
        role: 'user',
      });

      const tokenPayload = {
        userId: user.id,
        email: user.email,
        role: user.role,
      };

      // Create multiple tokens
      const token1 = generateRefreshToken(tokenPayload);
      const token2 = generateRefreshToken(tokenPayload);

      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

      await tokenService.createRefreshToken(token1, user.id, expiresAt);
      await tokenService.createRefreshToken(token2, user.id, expiresAt);

      // Verify both tokens are valid
      await tokenService.validateRefreshToken(token1);
      await tokenService.validateRefreshToken(token2);

      // Revoke all user tokens
      await tokenService.revokeAllUserTokens(user.id);

      // Verify both tokens are now invalid
      await expect(tokenService.validateRefreshToken(token1)).rejects.toThrow(UnauthorizedError);
      await expect(tokenService.validateRefreshToken(token2)).rejects.toThrow(UnauthorizedError);
    });
  });
});
