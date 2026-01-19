import app from './app';
import { env } from './config/env';
import { logger } from './middleware/logger';
import { closeDatabase } from './db';

// Start server
const server = app.listen(env.PORT, env.HOST, () => {
  logger.info(`🚀 Server running on http://${env.HOST}:${env.PORT}`);
  logger.info(`📚 Environment: ${env.NODE_ENV}`);
  if (env.SWAGGER_ENABLED) {
    logger.info(`📖 API docs available at http://${env.HOST}:${env.PORT}${env.SWAGGER_PATH}`);
  }
});

// Graceful shutdown handler
const gracefulShutdown = async (signal: string) => {
  logger.info(`${signal} received, starting graceful shutdown`);

  // Stop accepting new connections
  server.close(async (err) => {
    if (err) {
      logger.error('Error during server shutdown:', err);
      process.exit(1);
    }

    logger.info('HTTP server closed');

    // Close database connections
    try {
      await closeDatabase();
      logger.info('Database connections closed');
      process.exit(0);
    } catch (error) {
      logger.error('Error closing database:', error);
      process.exit(1);
    }
  });

  // Force shutdown after 10 seconds
  setTimeout(() => {
    logger.error('Forced shutdown due to timeout');
    process.exit(1);
  }, 10000);
};

// Handle shutdown signals
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Handle uncaught errors
process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});
