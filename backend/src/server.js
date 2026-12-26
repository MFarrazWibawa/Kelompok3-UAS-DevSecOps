const app = require('./app');
const { config, validateProductionConfig } = require('./config/env');
const { closePool, checkConnection } = require('./config/db');
const { initDatabase } = require('./db/init');
const { refreshAvailableRoomsMetric } = require('./services/roomService');
const logger = require('./config/logger');

async function waitForDatabase(maxAttempts = 15, delayMs = 2000) {
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const ok = await checkConnection();
      if (ok) {
        logger.info('PostgreSQL connection established', { attempt });
        return;
      }
    } catch (err) {
      logger.warn('Waiting for PostgreSQL...', { attempt, maxAttempts, error: err.message });
    }
    await new Promise((resolve) => setTimeout(resolve, delayMs));
  }
  throw new Error('Could not connect to PostgreSQL after maximum retries');
}

async function start() {
  validateProductionConfig();
  await waitForDatabase();

  if (config.autoMigrate) {
    await initDatabase();
  }

  await refreshAvailableRoomsMetric();

  const server = app.listen(config.port, '0.0.0.0', () => {
    logger.info('MeetSpace API server started', {
      port: config.port,
      env: config.nodeEnv,
      version: config.appVersion,
    });
  });

  const shutdown = (signal) => {
    logger.info('Graceful shutdown initiated', { signal });
    server.close(async () => {
      try {
        await closePool();
        logger.info('Server and database pool closed cleanly');
        process.exit(0);
      } catch (err) {
        logger.error('Error during shutdown', { error: err.message });
        process.exit(1);
      }
    });

    setTimeout(() => {
      logger.error('Forced shutdown after timeout');
      process.exit(1);
    }, 10000).unref();
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

start().catch((err) => {
  logger.error('Fatal startup error', { error: err.message });
  process.exit(1);
});
