import { db } from '../src/db';
import { users } from '../src/db/schema';
import { hashPassword } from '../src/utils/password';
import { logger } from '../src/middleware/logger';

const seed = async () => {
  try {
    logger.info('Starting database seeding...');

    // Create admin user
    const adminPassword = await hashPassword('Admin123!');
    await db.insert(users).values({
      email: 'admin@example.com',
      password: adminPassword,
      role: 'admin',
      firstName: 'Admin',
      lastName: 'User',
      isActive: true,
      emailVerified: true,
    });

    // Create regular user
    const userPassword = await hashPassword('User123!');
    await db.insert(users).values({
      email: 'user@example.com',
      password: userPassword,
      role: 'user',
      firstName: 'Regular',
      lastName: 'User',
      isActive: true,
      emailVerified: true,
    });

    logger.info('✅ Database seeded successfully');
    logger.info('Admin user: admin@example.com / Admin123!');
    logger.info('Regular user: user@example.com / User123!');

    process.exit(0);
  } catch (error) {
    logger.error('❌ Seeding failed:', error);
    process.exit(1);
  }
};

seed();
