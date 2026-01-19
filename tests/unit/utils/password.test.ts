import { describe, test, expect } from 'bun:test';
import { hashPassword, comparePassword } from '../../../src/utils/password';

describe('Password Utilities', () => {
  test('should hash a password', async () => {
    const password = 'TestPassword123!';
    const hashed = await hashPassword(password);

    expect(hashed).toBeDefined();
    expect(hashed).not.toBe(password);
    expect(hashed.length).toBeGreaterThan(0);
  });

  test('should compare password correctly', async () => {
    const password = 'TestPassword123!';
    const hashed = await hashPassword(password);

    const isMatch = await comparePassword(password, hashed);
    expect(isMatch).toBe(true);
  });

  test('should reject incorrect password', async () => {
    const password = 'TestPassword123!';
    const wrongPassword = 'WrongPassword123!';
    const hashed = await hashPassword(password);

    const isMatch = await comparePassword(wrongPassword, hashed);
    expect(isMatch).toBe(false);
  });

  test('should generate different hashes for same password', async () => {
    const password = 'TestPassword123!';
    const hash1 = await hashPassword(password);
    const hash2 = await hashPassword(password);

    expect(hash1).not.toBe(hash2);
    expect(await comparePassword(password, hash1)).toBe(true);
    expect(await comparePassword(password, hash2)).toBe(true);
  });
});
