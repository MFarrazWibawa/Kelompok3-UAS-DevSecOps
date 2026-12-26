const {
  httpRequestsTotal,
  httpRequestDurationSeconds,
  httpActiveConnections,
} = require('../config/metrics');

function normalizeRoute(req) {
  if (req.route && req.route.path) {
    return `${req.baseUrl || ''}${req.route.path}`;
  }
  return req.path || 'unknown';
}

function metricsMiddleware(req, res, next) {
  if (req.path === '/metrics') {
    return next();
  }

  const start = process.hrtime.bigint();
  httpActiveConnections.inc();

  res.on('finish', () => {
    const elapsedNs = process.hrtime.bigint() - start;
    const durationSeconds = Number(elapsedNs) / 1e9;
    const route = normalizeRoute(req);
    const statusCode = String(res.statusCode);

    httpRequestsTotal.inc({
      method: req.method,
      route,
      status_code: statusCode,
    });

    httpRequestDurationSeconds.observe(
      {
        method: req.method,
        route,
        status_code: statusCode,
      },
      durationSeconds
    );

    httpActiveConnections.dec();
  });

  return next();
}

module.exports = { metricsMiddleware };
