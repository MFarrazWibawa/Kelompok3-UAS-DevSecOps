const logger = require('../config/logger');

function requestLogger(req, res, next) {
  const start = Date.now();

  res.on('finish', () => {
    if (req.path === '/health' || req.path === '/metrics') {
      return;
    }

    const durationMs = Date.now() - start;
    const logPayload = {
      type: 'http_access',
      method: req.method,
      url: req.originalUrl,
      statusCode: res.statusCode,
      durationMs,
      ip: req.ip || req.socket?.remoteAddress || 'unknown',
      userId: req.user?.id || null,
      userAgent: req.get('user-agent') || 'unknown',
    };

    if (res.statusCode >= 500) {
      logger.error('HTTP request error', logPayload);
    } else if (res.statusCode >= 400) {
      logger.warn('HTTP client warning', logPayload);
    } else {
      logger.info('HTTP request completed', logPayload);
    }
  });

  next();
}

module.exports = { requestLogger };
