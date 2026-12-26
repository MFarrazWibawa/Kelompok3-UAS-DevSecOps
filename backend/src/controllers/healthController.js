const db = require('../config/db');
const { config } = require('../config/env');
const { register } = require('../config/metrics');

async function healthCheck(_req, res) {
  try {
    const dbOk = await db.checkConnection();
    res.status(dbOk ? 200 : 503).json({
      status: dbOk ? 'healthy' : 'unhealthy',
      service: 'meetspace-api',
      version: config.appVersion,
      environment: config.nodeEnv,
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
      dependencies: {
        database: dbOk ? 'up' : 'down',
      },
    });
  } catch (err) {
    res.status(503).json({
      status: 'unhealthy',
      service: 'meetspace-api',
      version: config.appVersion,
      environment: config.nodeEnv,
      timestamp: new Date().toISOString(),
      dependencies: {
        database: 'down',
        error: config.nodeEnv === 'production' ? 'Database unreachable' : err.message,
      },
    });
  }
}

async function metrics(_req, res, next) {
  try {
    res.set('Content-Type', register.contentType);
    const body = await register.metrics();
    res.status(200).send(body);
  } catch (err) {
    next(err);
  }
}

module.exports = { healthCheck, metrics };
