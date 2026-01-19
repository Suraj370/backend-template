import type { RegisterInput, LoginInput } from '../utils/validation';
import { hashPassword, comparePassword } from '../utils/password';
import { generateAccessToken, generateRefreshToken, verifyRefreshToken } from '../utils/jwt';
import { createUser, findUserByEmail, sanitizeUser } from './user.service';
import { createRefreshToken, validateRefreshToken, revokeRefreshToken } from './token.service';
import { UnauthorizedError, ValidationError } from '../utils/errors';
import type { User } from '../db/schema';

export interface AuthResponse {
  user: Omit<User, 'password'>;
  accessToken: string;
  refreshToken: string;
}

/**
 * Register a new user
 */
export const register = async (
  data: RegisterInput,
  userAgent?: string,
  ipAddress?: string
): Promise<AuthResponse> => {
  // Hash password
  const hashedPassword = await hashPassword(data.password);

  // Create user
  const user = await createUser({
    email: data.email,
    password: hashedPassword,
    firstName: data.firstName,
    lastName: data.lastName,
    role: 'user',
  });

  // Generate tokens
  const tokenPayload = {
    userId: user.id,
    email: user.email,
    role: user.role,
  };

  const accessToken = generateAccessToken(tokenPayload);
  const refreshToken = generateRefreshToken(tokenPayload);

  // Store refresh token
  const refreshTokenExpiry = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days
  await createRefreshToken(refreshToken, user.id, refreshTokenExpiry, userAgent, ipAddress);

  return {
    user: sanitizeUser(user),
    accessToken,
    refreshToken,
  };
};

/**
 * Login user
 */
export const login = async (
  data: LoginInput,
  userAgent?: string,
  ipAddress?: string
): Promise<AuthResponse> => {
  // Find user
  const user = await findUserByEmail(data.email);
  if (!user) {
    throw new UnauthorizedError('Invalid credentials');
  }

  // Check if user is active
  if (!user.isActive) {
    throw new UnauthorizedError('Account is disabled');
  }

  // Verify password
  const isPasswordValid = await comparePassword(data.password, user.password);
  if (!isPasswordValid) {
    throw new UnauthorizedError('Invalid credentials');
  }

  // Generate tokens
  const tokenPayload = {
    userId: user.id,
    email: user.email,
    role: user.role,
  };

  const accessToken = generateAccessToken(tokenPayload);
  const refreshToken = generateRefreshToken(tokenPayload);

  // Store refresh token
  const refreshTokenExpiry = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days
  await createRefreshToken(refreshToken, user.id, refreshTokenExpiry, userAgent, ipAddress);

  return {
    user: sanitizeUser(user),
    accessToken,
    refreshToken,
  };
};

/**
 * Refresh access token
 */
export const refreshAccessToken = async (
  refreshTokenString: string,
  userAgent?: string,
  ipAddress?: string
): Promise<AuthResponse> => {
  // Verify refresh token signature
  let payload;
  try {
    payload = verifyRefreshToken(refreshTokenString);
  } catch (error) {
    throw new UnauthorizedError('Invalid refresh token');
  }

  // Validate token in database
  const userId = await validateRefreshToken(refreshTokenString);

  // Get user
  const user = await findUserByEmail(payload.email);
  if (!user || user.id !== userId) {
    throw new UnauthorizedError('Invalid refresh token');
  }

  // Check if user is active
  if (!user.isActive) {
    throw new UnauthorizedError('Account is disabled');
  }

  // Generate new tokens
  const tokenPayload = {
    userId: user.id,
    email: user.email,
    role: user.role,
  };

  const newAccessToken = generateAccessToken(tokenPayload);
  const newRefreshToken = generateRefreshToken(tokenPayload);

  // Revoke old refresh token
  await revokeRefreshToken(refreshTokenString);

  // Store new refresh token
  const refreshTokenExpiry = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days
  await createRefreshToken(newRefreshToken, user.id, refreshTokenExpiry, userAgent, ipAddress);

  return {
    user: sanitizeUser(user),
    accessToken: newAccessToken,
    refreshToken: newRefreshToken,
  };
};

/**
 * Logout user
 */
export const logout = async (refreshTokenString: string): Promise<void> => {
  await revokeRefreshToken(refreshTokenString);
};
