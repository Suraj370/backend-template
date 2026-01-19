import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { connectionString } from '../config/database';
import * as schema from './schema';

// Create postgres connection
const queryClient = postgres(connectionString);

// Create drizzle instance
export const db = drizzle(queryClient, { schema });

// Export for graceful shutdown
export const closeDatabase = async () => {
  await queryClient.end();
};
