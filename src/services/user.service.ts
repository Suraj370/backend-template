import { eq } from 'drizzle-orm';
import { db } from '../db';
import { users, type NewUser, type User } from '../db/schema';
import { NotFoundError, ConflictError } from '../utils/errors';

/**
 * Create a new user
 */
export const createUser = async (userData: NewUser): Promise<User> => {
  // Check if email already exists
  const existingUser = await findUserByEmail(userData.email);
  if (existingUser) {
    throw new ConflictError('Email already in use');
  }

  const result = await db.insert(users).values(userData).returning();
  return result[0]!;
};

/**
 * Find user by email
 */
export const findUserByEmail = async (email: string): Promise<User | null> => {
  const result = await db.select().from(users).where(eq(users.email, email)).limit(1);
  return result[0] || null;
};

/**
 * Find user by ID
 */
export const findUserById = async (id: string): Promise<User | null> => {
  const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
  return result[0] || null;
};

/**
 * Get all users (admin only)
 */
export const getAllUsers = async (): Promise<User[]> => {
  return db.select().from(users);
};

/**
 * Update user
 */
export const updateUser = async (
  id: string,
  updates: Partial<Omit<User, 'id' | 'createdAt' | 'updatedAt'>>
): Promise<User> => {
  const result = await db
    .update(users)
    .set({ ...updates, updatedAt: new Date() })
    .where(eq(users.id, id))
    .returning();

  if (result.length === 0) {
    throw new NotFoundError('User not found');
  }

  return result[0]!;
};

/**
 * Delete user
 */
export const deleteUser = async (id: string): Promise<void> => {
  const result = await db.delete(users).where(eq(users.id, id)).returning();

  if (result.length === 0) {
    throw new NotFoundError('User not found');
  }
};

/**
 * Remove password from user object (for API responses)
 */
export const sanitizeUser = (user: User): Omit<User, 'password'> => {
  const { password, ...sanitized } = user;
  return sanitized;
};
