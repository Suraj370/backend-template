import { db } from '../../src/db';
import { users, refreshTokens } from '../../src/db/schema';

/**
 * Clean up database tables for testing
 * Removes all test data from the database
 */
export const cleanupDatabase = async (): Promise<void> => {
  try {
    // Delete in order to respect foreign key constraints
    await db.delete(refreshTokens);
    await db.delete(users);
  } catch (error) {
    console.error('Error cleaning up database:', error);
    throw error;
  }
};

/**
 * Reset database to initial state
 * Can be called before/after test suites
 */
export const resetDatabase = async (): Promise<void> => {
  await cleanupDatabase();
};
