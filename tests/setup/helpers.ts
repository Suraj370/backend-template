import type { Express } from 'express';
import request from 'supertest';

export interface TestUser {
  email: string;
  password: string;
  firstName?: string;
  lastName?: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  userId: string;
}

/**
 * Register a test user
 */
export const registerTestUser = async (
  app: Express,
  userData: TestUser
): Promise<AuthTokens> => {
  const response = await request(app)
    .post('/api/auth/register')
    .send(userData)
    .expect(201);

  return {
    accessToken: response.body.data.accessToken,
    refreshToken: response.body.data.refreshToken,
    userId: response.body.data.user.id,
  };
};

/**
 * Login test user
 */
export const loginTestUser = async (
  app: Express,
  email: string,
  password: string
): Promise<AuthTokens> => {
  const response = await request(app)
    .post('/api/auth/login')
    .send({ email, password })
    .expect(200);

  return {
    accessToken: response.body.data.accessToken,
    refreshToken: response.body.data.refreshToken,
    userId: response.body.data.user.id,
  };
};

/**
 * Make authenticated request
 */
export const authenticatedRequest = (app: Express, accessToken: string) => {
  return {
    get: (url: string) =>
      request(app).get(url).set('Authorization', `Bearer ${accessToken}`),
    post: (url: string) =>
      request(app).post(url).set('Authorization', `Bearer ${accessToken}`),
    patch: (url: string) =>
      request(app).patch(url).set('Authorization', `Bearer ${accessToken}`),
    delete: (url: string) =>
      request(app).delete(url).set('Authorization', `Bearer ${accessToken}`),
  };
};
