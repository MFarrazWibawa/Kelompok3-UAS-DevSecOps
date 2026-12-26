const client = require('prom-client');

const register = new client.Registry();

client.collectDefaultMetrics({
  register,
  prefix: 'meetspace_',
});

const httpRequestsTotal = new client.Counter({
  name: 'http_requests_total',
  help: 'Total number of HTTP requests',
  labelNames: ['method', 'route', 'status_code'],
  registers: [register],
});

const httpRequestDurationSeconds = new client.Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'route', 'status_code'],
  buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5],
  registers: [register],
});

const httpActiveConnections = new client.Gauge({
  name: 'http_active_connections',
  help: 'Number of active HTTP connections currently being handled',
  registers: [register],
});

const bookingsTotal = new client.Counter({
  name: 'meetspace_bookings_events_total',
  help: 'Total number of booking lifecycle events',
  labelNames: ['event'],
  registers: [register],
});

const activeRoomsGauge = new client.Gauge({
  name: 'meetspace_rooms_available_total',
  help: 'Number of meeting rooms currently marked available',
  registers: [register],
});

module.exports = {
  register,
  httpRequestsTotal,
  httpRequestDurationSeconds,
  httpActiveConnections,
  bookingsTotal,
  activeRoomsGauge,
};
