export class AppError extends Error {
  constructor(message, statusCode = 400, code = 'BAD_REQUEST', extra = null) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.extra = extra;
  }
}

export function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

export function errorHandler(err, req, res, _next) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      message: err.message,
      code: err.code,
      ...(err.extra ? { details: err.extra } : {}),
    });
  }

  if (err?.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || 'field';
    return res.status(409).json({
      message: `Duplicate ${field} pehle se maujood hai.`,
      code: 'DUPLICATE_KEY',
    });
  }

  if (err?.name === 'ValidationError') {
    const msgs = Object.values(err.errors || {}).map((e) => e.message);
    return res.status(400).json({
      message: msgs[0] || 'Invalid input data.',
      code: 'VALIDATION_ERROR',
    });
  }

  console.error('Unhandled error:', err);
  return res.status(500).json({
    message: err?.message || 'Server error occurred.',
    code: 'INTERNAL_ERROR',
  });
}
