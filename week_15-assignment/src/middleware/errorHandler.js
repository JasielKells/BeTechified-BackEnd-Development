const ApiError = require('../utils/ApiError');
const logger = require('../utils/logger');
const config = require('../config');

const notFound = (req, res, next) => {
  next(new ApiError(404, `Route ${req.originalUrl} not found`));
};

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  let error = err;

  if (!(error instanceof ApiError)) {
    let statusCode = 500;
    let message = 'Internal Server Error';
    const errors = [];

    if (error.name === 'ValidationError') {
      statusCode = 400;
      message = 'Validation Error';
      Object.values(error.errors).forEach((e) => errors.push(e.message));
    } else if (error.name === 'CastError') {
      statusCode = 400;
      message = `Invalid ${error.path}: ${error.value}`;
    } else if (error.code === 11000) {
      statusCode = 409;
      const field = Object.keys(error.keyValue)[0];
      message = `Duplicate value for ${field}`;
    } else if (error.name === 'JsonWebTokenError') {
      statusCode = 401;
      message = 'Invalid token';
    } else if (error.name === 'TokenExpiredError') {
      statusCode = 401;
      message = 'Token expired';
    }

    error = new ApiError(statusCode, message, errors, false);
  }

  if (error.statusCode >= 500) logger.error(err.stack || err.message);

  const body = {
    success: false,
    statusCode: error.statusCode,
    message: error.message,
    ...(error.errors?.length ? { errors: error.errors } : {}),
    ...(config.env === 'development' ? { stack: err.stack } : {}),
  };

  res.status(error.statusCode).json(body);
};

module.exports = { notFound, errorHandler };