class ApiError extends Error {
  constructor(status, message, details = null) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

const errorMiddleware = (err, req, res, next) => {
  console.error(err);

  if (err.name === 'ValidationError') {
    return res.status(400).json({
      error: 'Validation error',
      details: err.message
    });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({
      error: 'Invalid data type',
      details: err.message
    });
  }

  if (err instanceof ApiError) {
    return res.status(err.status).json({
      error: err.message,
      details: err.details
    });
  }

  return res.status(500).json({
    error: 'Internal server error'
  });
};

module.exports = { ApiError, asyncHandler, errorMiddleware };
