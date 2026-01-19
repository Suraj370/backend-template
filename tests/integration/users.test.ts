import { describe, test, expect, beforeEach } from 'bun:test';
import request from 'supertest';
import app from '../../src/app';
import { registerTestUser, authenticatedRequest } from '../setup/helpers';
import { cleanupDatabase } from '../setup/database';
import { generateUniqueUser } from '../fixtures/users';

describe('User Endpoints', () => {
  beforeEach(async () => {
    await cleanupDatabase();
  });

  describe('GET /api/users', () => {
    test('should get all users as admin', async () => {
      // Create admin user
      const adminData = generateUniqueUser('admin');
      const { accessToken: adminToken } = await registerTestUser(app, adminData);

      // Create regular user
      const userData = generateUniqueUser('user');
      await registerTestUser(app, userData);

      const response = await authenticatedRequest(app, adminToken)
        .get('/api/users')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.users).toBeDefined();
      expect(response.body.data.users.length).toBeGreaterThanOrEqual(2);

      // Ensure passwords are not returned
      response.body.data.users.forEach((user: any) => {
        expect(user.password).toBeUndefined();
      });
    });

    test('should reject non-admin users', async () => {
      const userData = generateUniqueUser('user');
      const { accessToken } = await registerTestUser(app, userData);

      const response = await authenticatedRequest(app, accessToken)
        .get('/api/users')
        .expect(403);

      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('FORBIDDEN');
    });

    test('should reject unauthenticated requests', async () => {
      const response = await request(app)
        .get('/api/users')
        .expect(401);

      expect(response.body.success).toBe(false);
    });
  });

  describe('GET /api/users/:id', () => {
    test('should get user by ID as admin', async () => {
      // Create admin user
      const adminData = generateUniqueUser('admin');
      const { accessToken: adminToken } = await registerTestUser(app, adminData);

      // Create target user
      const userData = generateUniqueUser('user');
      const { userId } = await registerTestUser(app, userData);

      const response = await authenticatedRequest(app, adminToken)
        .get(`/api/users/${userId}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.user.id).toBe(userId);
      expect(response.body.data.user.email).toBe(userData.email);
      expect(response.body.data.user.password).toBeUndefined();
    });

    test('should reject non-admin users', async () => {
      const userData = generateUniqueUser('user');
      const { accessToken, userId } = await registerTestUser(app, userData);

      const response = await authenticatedRequest(app, accessToken)
        .get(`/api/users/${userId}`)
        .expect(403);

      expect(response.body.success).toBe(false);
    });

    test('should return 404 for non-existent user', async () => {
      const adminData = generateUniqueUser('admin');
      const { accessToken: adminToken } = await registerTestUser(app, adminData);

      const nonExistentId = '123e4567-e89b-12d3-a456-426614174000';

      const response = await authenticatedRequest(app, adminToken)
        .get(`/api/users/${nonExistentId}`)
        .expect(404);

      expect(response.body.success).toBe(false);
    });

    test('should reject invalid UUID format', async () => {
      const adminData = generateUniqueUser('admin');
      const { accessToken: adminToken } = await registerTestUser(app, adminData);

      const response = await authenticatedRequest(app, adminToken)
        .get('/api/users/invalid-id')
        .expect(400);

      expect(response.body.success).toBe(false);
    });
  });

  describe('PATCH /api/users/:id', () => {
    test('should allow user to update their own profile', async () => {
      const userData = generateUniqueUser('user');
      const { accessToken, userId } = await registerTestUser(app, userData);

      const updateData = {
        firstName: 'Updated',
        lastName: 'Name',
      };

      const response = await authenticatedRequest(app, accessToken)
        .patch(`/api/users/${userId}`)
        .send(updateData)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.user.firstName).toBe(updateData.firstName);
      expect(response.body.data.user.lastName).toBe(updateData.lastName);
      expect(response.body.data.user.password).toBeUndefined();
    });

    test('should allow admin to update any user', async () => {
      // Create admin user
      const adminData = generateUniqueUser('admin');
      const { accessToken: adminToken } = await registerTestUser(app, adminData);

      // Create target user
      const userData = generateUniqueUser('user');
      const { userId } = await registerTestUser(app, userData);

      const updateData = {
        firstName: 'AdminUpdated',
        lastName: 'ByAdmin',
      };

      const response = await authenticatedRequest(app, adminToken)
        .patch(`/api/users/${userId}`)
        .send(updateData)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.user.firstName).toBe(updateData.firstName);
    });

    test('should reject user updating another user profile', async () => {
      // Create two users
      const user1Data = generateUniqueUser('user');
      const { accessToken: user1Token } = await registerTestUser(app, user1Data);

      const user2Data = generateUniqueUser('user');
      const { userId: user2Id } = await registerTestUser(app, user2Data);

      const updateData = {
        firstName: 'Unauthorized',
      };

      const response = await authenticatedRequest(app, user1Token)
        .patch(`/api/users/${user2Id}`)
        .send(updateData)
        .expect(403);

      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('FORBIDDEN');
    });

    test('should validate update data', async () => {
      const userData = generateUniqueUser('user');
      const { accessToken, userId } = await registerTestUser(app, userData);

      const invalidData = {
        email: 'invalid-email',
      };

      const response = await authenticatedRequest(app, accessToken)
        .patch(`/api/users/${userId}`)
        .send(invalidData)
        .expect(400);

      expect(response.body.success).toBe(false);
    });

    test('should return 404 for non-existent user', async () => {
      const adminData = generateUniqueUser('admin');
      const { accessToken: adminToken } = await registerTestUser(app, adminData);

      const nonExistentId = '123e4567-e89b-12d3-a456-426614174000';

      const response = await authenticatedRequest(app, adminToken)
        .patch(`/api/users/${nonExistentId}`)
        .send({ firstName: 'Test' })
        .expect(404);

      expect(response.body.success).toBe(false);
    });
  });

  describe('DELETE /api/users/:id', () => {
    test('should allow admin to delete user', async () => {
      // Create admin user
      const adminData = generateUniqueUser('admin');
      const { accessToken: adminToken } = await registerTestUser(app, adminData);

      // Create target user
      const userData = generateUniqueUser('user');
      const { userId } = await registerTestUser(app, userData);

      const response = await authenticatedRequest(app, adminToken)
        .delete(`/api/users/${userId}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.message).toContain('deleted');

      // Verify user is deleted
      const getResponse = await authenticatedRequest(app, adminToken)
        .get(`/api/users/${userId}`)
        .expect(404);

      expect(getResponse.body.success).toBe(false);
    });

    test('should reject non-admin users', async () => {
      const user1Data = generateUniqueUser('user');
      const { accessToken: user1Token } = await registerTestUser(app, user1Data);

      const user2Data = generateUniqueUser('user');
      const { userId: user2Id } = await registerTestUser(app, user2Data);

      const response = await authenticatedRequest(app, user1Token)
        .delete(`/api/users/${user2Id}`)
        .expect(403);

      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('FORBIDDEN');
    });

    test('should return 404 for non-existent user', async () => {
      const adminData = generateUniqueUser('admin');
      const { accessToken: adminToken } = await registerTestUser(app, adminData);

      const nonExistentId = '123e4567-e89b-12d3-a456-426614174000';

      const response = await authenticatedRequest(app, adminToken)
        .delete(`/api/users/${nonExistentId}`)
        .expect(404);

      expect(response.body.success).toBe(false);
    });

    test('should reject unauthenticated requests', async () => {
      const userData = generateUniqueUser('user');
      const { userId } = await registerTestUser(app, userData);

      const response = await request(app)
        .delete(`/api/users/${userId}`)
        .expect(401);

      expect(response.body.success).toBe(false);
    });
  });
});
