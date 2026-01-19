import { describe, test, expect } from 'bun:test';
import {
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
} from '../../../src/utils/jwt';
import type { TokenPayload } from '../../../src/utils/jwt';

describe('JWT Utilities', () => {
  const mockPayload: TokenPayload = {
    userId: '123e4567-e89b-12d3-a456-426614174000',
    email: 'test@example.com',
    role: 'user',
  };

  test('should generate access token', () => {
    const token = generateAccessToken(mockPayload);

    expect(token).toBeDefined();
    expect(typeof token).toBe('string');
    expect(token.split('.')).toHaveLength(3); // JWT has 3 parts
  });

  test('should generate refresh token', () => {
    const token = generateRefreshToken(mockPayload);

    expect(token).toBeDefined();
    expect(typeof token).toBe('string');
    expect(token.split('.')).toHaveLength(3);
  });

  test('should verify access token', () => {
    const token = generateAccessToken(mockPayload);
    const decoded = verifyAccessToken(token);

    expect(decoded.userId).toBe(mockPayload.userId);
    expect(decoded.email).toBe(mockPayload.email);
    expect(decoded.role).toBe(mockPayload.role);
  });

  test('should verify refresh token', () => {
    const token = generateRefreshToken(mockPayload);
    const decoded = verifyRefreshToken(token);

    expect(decoded.userId).toBe(mockPayload.userId);
    expect(decoded.email).toBe(mockPayload.email);
    expect(decoded.role).toBe(mockPayload.role);
  });

  test('should throw error for invalid access token', () => {
    expect(() => verifyAccessToken('invalid-token')).toThrow();
  });

  test('should throw error for invalid refresh token', () => {
    expect(() => verifyRefreshToken('invalid-token')).toThrow();
  });

  test('should not verify access token with refresh secret', () => {
    const accessToken = generateAccessToken(mockPayload);
    expect(() => verifyRefreshToken(accessToken)).toThrow();
  });

  test('should not verify refresh token with access secret', () => {
    const refreshToken = generateRefreshToken(mockPayload);
    expect(() => verifyAccessToken(refreshToken)).toThrow();
  });
});
