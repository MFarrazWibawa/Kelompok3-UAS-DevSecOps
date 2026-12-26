const dotenv = require('dotenv');

dotenv.config();

const config = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number.parseInt(process.env.PORT || '4000', 10),
  appVersion: process.env.APP_VERSION || '1.0.0',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  autoMigrate: process.env.AUTO_MIGRATE !== 'false',
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: Number.parseInt(process.env.DB_PORT || '5432', 10),
    database: process.env.DB_NAME || 'meetspace_db',
    user: process.env.DB_USER || 'meetspace',
    password: process.env.DB_PASSWORD || '',
    max: Number.parseInt(process.env.DB_POOL_MAX || '15', 10),
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
  },
  jwt: {
    secret: process.env.JWT_SECRET || (process.env.NODE_ENV === 'production' ? '' : 'dev-only-change-in-production-secret'),
    expiresIn: process.env.JWT_EXPIRES_IN || '8h',
  },
  rateLimit: {
    windowMs: Number.parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000', 10),
    max: Number.parseInt(process.env.RATE_LIMIT_MAX || '200', 10),
    authMax: Number.parseInt(process.env.AUTH_RATE_LIMIT_MAX || '30', 10),
  },
};

function validateProductionConfig() {
  if (config.nodeEnv === 'production') {
    if (!config.jwt.secret || config.jwt.secret.length < 16) {
      throw new Error('JWT_SECRET must be set and at least 16 characters long in production.');
    }
    if (!config.db.password) {
      throw new Error('DB_PASSWORD must be set in production.');
    }
  }
}

module.exports = { config, validateProductionConfig };
