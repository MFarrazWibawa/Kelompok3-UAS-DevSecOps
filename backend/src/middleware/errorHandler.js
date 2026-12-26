const logger = require('../config/logger');
const { AppError } = require('../utils/errors');
const { config } = require('../config/env');

function notFoundHandler(req, _res, next) {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404, 'NOT_FOUND'));
}

function errorHandler(err, req, res, _next) {
  let statusCode = err.statusCode || 500;
  let code = err.code || 'INTERNAL_ERROR';
  let message = err.isOperational ? err.message : 'Internal server error';
  let details = err.details;

  if (err.code === '23505') {
    statusCode = 409;
    code = 'CONFLICT';
    message = 'A record with that unique value already exists';
  } else if (err.code === '22P02') {
    statusCode = 400;
    code = 'INVALID_IDENTIFIER';
    message = 'Invalid ID format';
  } else if (err.code === '23503') {
    statusCode = 400;
    code = 'INVALID_REFERENCE';
    message = 'Referenced record does not exist';
  }

  if (statusCode >= 500) {
    logger.error('Unhandled server error', {
      error: err.message,
      stack: config.nodeEnv === 'production' ? undefined : err.stack,
      method: req.method,
      url: req.originalUrl,
    });
  }

  const responseBody = {
    success: false,
    error: {
      code,
      message,
    },
  };

  if (details) {
    responseBody.error.details = details;
  }

  res.status(statusCode).json(responseBody);
}

module.exports = { notFoundHandler, errorHandler };
