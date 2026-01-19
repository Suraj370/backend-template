import { describe, test, expect, beforeEach } from 'bun:test';
import * as userService from '../../../src/services/user.service';
import { cleanupDatabase } from '../../setup/database';
import { hashPassword } from '../../../src/utils/password';
import { ConflictError, NotFoundError } from '../../../src/utils/errors';

describe('User Service', () => {
  beforeEach(async () => {
    await cleanupDatabase();
  });

  describe('createUser', () => {
    test('should create a new user', async () => {
      const userData = {
        email: 'newuser@test.com',
        password: await hashPassword('Test123!Password'),
        firstName: 'New',
        lastName: 'User',
        role: 'user' as const,
      };

      const user = await userService.createUser(userData);

      expect(user.id).toBeDefined();
      expect(user.email).toBe(userData.email);
      expect(user.firstName).toBe(userData.firstName);
      expect(user.lastName).toBe(userData.lastName);
      expect(user.role).toBe('user');
      expect(user.isActive).toBe(true);
      expect(user.emailVerified).toBe(false);
      expect(user.createdAt).toBeDefined();
    });

    test('should throw ConflictError for duplicate email', async () => {
      const userData = {
        email: 'duplicate@test.com',
        password: await hashPassword('Test123!Password'),
        role: 'user' as const,
      };

      await userService.createUser(userData);

      await expect(userService.createUser(userData)).rejects.toThrow(ConflictError);
    });
  });

  describe('findUserByEmail', () => {
    test('should find user by email', async () => {
      const email = 'findme@test.com';
      const userData = {
        email,
        password: await hashPassword('Test123!Password'),
        role: 'user' as const,
      };

      await userService.createUser(userData);

      const user = await userService.findUserByEmail(email);

      expect(user).toBeDefined();
      expect(user?.email).toBe(email);
    });

    test('should return null for non-existent email', async () => {
      const user = await userService.findUserByEmail('nonexistent@test.com');

      expect(user).toBeNull();
    });
  });

  describe('findUserById', () => {
    test('should find user by ID', async () => {
      const userData = {
        email: 'findbyid@test.com',
        password: await hashPassword('Test123!Password'),
        role: 'user' as const,
      };

      const createdUser = await userService.createUser(userData);

      const user = await userService.findUserById(createdUser.id);

      expect(user).toBeDefined();
      expect(user?.id).toBe(createdUser.id);
      expect(user?.email).toBe(userData.email);
    });

    test('should return null for non-existent ID', async () => {
      const user = await userService.findUserById('123e4567-e89b-12d3-a456-426614174000');

      expect(user).toBeNull();
    });
  });

  describe('getAllUsers', () => {
    test('should return all users', async () => {
      const user1Data = {
        email: 'user1@test.com',
        password: await hashPassword('Test123!Password'),
        role: 'user' as const,
      };
      const user2Data = {
        email: 'user2@test.com',
        password: await hashPassword('Test123!Password'),
        role: 'admin' as const,
      };

      await userService.createUser(user1Data);
      await userService.createUser(user2Data);

      const users = await userService.getAllUsers();

      expect(users.length).toBeGreaterThanOrEqual(2);
      expect(users.some((u) => u.email === user1Data.email)).toBe(true);
      expect(users.some((u) => u.email === user2Data.email)).toBe(true);
    });

    test('should return empty array when no users exist', async () => {
      const users = await userService.getAllUsers();

      expect(users).toBeArray();
      expect(users.length).toBe(0);
    });
  });

  describe('updateUser', () => {
    test('should update user successfully', async () => {
      const userData = {
        email: 'update@test.com',
        password: await hashPassword('Test123!Password'),
        firstName: 'Original',
        lastName: 'Name',
        role: 'user' as const,
      };

      const createdUser = await userService.createUser(userData);

      const updates = {
        firstName: 'Updated',
        lastName: 'NewName',
      };

      const updatedUser = await userService.updateUser(createdUser.id, updates);

      expect(updatedUser.id).toBe(createdUser.id);
      expect(updatedUser.firstName).toBe(updates.firstName);
      expect(updatedUser.lastName).toBe(updates.lastName);
      expect(updatedUser.email).toBe(userData.email);
    });

    test('should throw NotFoundError for non-existent user', async () => {
      const nonExistentId = '123e4567-e89b-12d3-a456-426614174000';

      await expect(
        userService.updateUser(nonExistentId, { firstName: 'Test' })
      ).rejects.toThrow(NotFoundError);
    });

    test('should update email', async () => {
      const userData = {
        email: 'original@test.com',
        password: await hashPassword('Test123!Password'),
        role: 'user' as const,
      };

      const createdUser = await userService.createUser(userData);

      const newEmail = 'newemail@test.com';
      const updatedUser = await userService.updateUser(createdUser.id, { email: newEmail });

      expect(updatedUser.email).toBe(newEmail);
    });
  });

  describe('deleteUser', () => {
    test('should delete user successfully', async () => {
      const userData = {
        email: 'delete@test.com',
        password: await hashPassword('Test123!Password'),
        role: 'user' as const,
      };

      const createdUser = await userService.createUser(userData);

      await userService.deleteUser(createdUser.id);

      const user = await userService.findUserById(createdUser.id);
      expect(user).toBeNull();
    });

    test('should throw NotFoundError for non-existent user', async () => {
      const nonExistentId = '123e4567-e89b-12d3-a456-426614174000';

      await expect(userService.deleteUser(nonExistentId)).rejects.toThrow(NotFoundError);
    });
  });

  describe('sanitizeUser', () => {
    test('should remove password from user object', () => {
      const user = {
        id: '123',
        email: 'test@test.com',
        password: 'hashed-password',
        role: 'user' as const,
        firstName: 'Test',
        lastName: 'User',
        isActive: true,
        emailVerified: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const sanitized = userService.sanitizeUser(user);

      expect(sanitized.email).toBe(user.email);
      expect(sanitized.firstName).toBe(user.firstName);
      expect((sanitized as any).password).toBeUndefined();
    });
  });
});
