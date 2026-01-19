import type { NewUser } from '../../src/db/schema';

/**
 * Test user fixtures
 */
export const testUsers = {
  validUser: {
    email: 'validuser@test.com',
    password: 'Test123!Password',
    firstName: 'Valid',
    lastName: 'User',
    role: 'user' as const,
  },
  validAdmin: {
    email: 'admin@test.com',
    password: 'Admin123!Password',
    firstName: 'Admin',
    lastName: 'User',
    role: 'admin' as const,
  },
  anotherUser: {
    email: 'another@test.com',
    password: 'Another123!Password',
    firstName: 'Another',
    lastName: 'User',
    role: 'user' as const,
  },
} as const;

/**
 * Generate unique test user
 */
export const generateUniqueUser = (role: 'user' | 'admin' = 'user') => ({
  email: `test-${Date.now()}-${Math.random().toString(36).substring(7)}@test.com`,
  password: 'Test123!Password',
  firstName: 'Test',
  lastName: 'User',
  role,
});

/**
 * Invalid user data for validation testing
 */
export const invalidUsers = {
  invalidEmail: {
    email: 'not-an-email',
    password: 'Test123!Password',
  },
  weakPassword: {
    email: 'weak@test.com',
    password: 'weak',
  },
  noUppercase: {
    email: 'noupper@test.com',
    password: 'test123!password',
  },
  noLowercase: {
    email: 'nolower@test.com',
    password: 'TEST123!PASSWORD',
  },
  noNumber: {
    email: 'nonumber@test.com',
    password: 'TestTest!Password',
  },
  tooShort: {
    email: 'short@test.com',
    password: 'Test1!',
  },
} as const;
