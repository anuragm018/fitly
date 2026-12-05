// src/middleware/errorHandler.js
export const errorHandler = (err, req, res, next) => {
  const statusCode = err.statusCode || 500;
  const isProd = process.env.NODE_ENV === 'production';
  const isOperational = Boolean(err.isOperational);

  // Always log server errors; log client errors only outside production.
  if (statusCode >= 500) {
    console.error(`❌ ${statusCode}: ${err.message}`);
    if (!isProd && err.stack) console.error(err.stack);
  } else if (!isProd) {
    console.error(`❌ ${statusCode}: ${err.message}`);
  }

  // Never leak internal (non-operational) messages/stack in production.
  const message =
    isProd && statusCode >= 500 && !isOperational
      ? 'Internal Server Error'
      : err.message || 'Internal Server Error';

  res.status(statusCode).json({
    success: false,
    message,
    ...(!isProd && { stack: err.stack }),
  });
};

export const notFound = (req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.originalUrl} not found` });
};
