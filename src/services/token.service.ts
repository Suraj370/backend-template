import { eq, and } from 'drizzle-orm';
import { db } from '../db';
import { refreshTokens, type NewRefreshToken } from '../db/schema';
import { UnauthorizedError } from '../utils/errors';

/**
 * Create a new refresh token in database
 */
export const createRefreshToken = async (
  token: string,
  userId: string,
  expiresAt: Date,
  userAgent?: string,
  ipAddress?: string
): Promise<void> => {
  const newToken: NewRefreshToken = {
    token,
    userId,
    expiresAt,
    userAgent,
    ipAddress,
  };

  await db.insert(refreshTokens).values(newToken);
};

/**
 * Validate refresh token from database
 */
export const validateRefreshToken = async (token: string): Promise<string> => {
  const result = await db
    .select()
    .from(refreshTokens)
    .where(
      and(
        eq(refreshTokens.token, token),
        eq(refreshTokens.isRevoked, false)
      )
    )
    .limit(1);

  if (result.length === 0) {
    throw new UnauthorizedError('Invalid refresh token');
  }

  const refreshToken = result[0];

  // Check if token is expired
  if (refreshToken.expiresAt < new Date()) {
    throw new UnauthorizedError('Refresh token has expired');
  }

  return refreshToken.userId;
};

/**
 * Revoke a refresh token
 */
export const revokeRefreshToken = async (token: string): Promise<void> => {
  await db
    .update(refreshTokens)
    .set({ isRevoked: true })
    .where(eq(refreshTokens.token, token));
};

/**
 * Revoke all refresh tokens for a user
 */
export const revokeAllUserTokens = async (userId: string): Promise<void> => {
  await db
    .update(refreshTokens)
    .set({ isRevoked: true })
    .where(eq(refreshTokens.userId, userId));
};

/**
 * Clean up expired tokens (can be run periodically)
 */
export const cleanupExpiredTokens = async (): Promise<number> => {
  const result = await db
    .delete(refreshTokens)
    .where(eq(refreshTokens.isRevoked, true));

  return result.length;
};
