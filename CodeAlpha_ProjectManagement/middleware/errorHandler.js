// middleware/errorHandler.js

/**
 * Catches 404s - must be registered after all routes.
 */
exports.notFound = (req, res) => {
  res.status(404).render('errors/404', {
    title: 'Page Not Found',
    layout: false,
  });
};

/**
 * Global error handler - must be registered last.
 */
exports.errorHandler = (err, req, res, next) => { // eslint-disable-line no-unused-vars
  console.error('❌ Error:', err.stack || err.message);

  const status = err.status || 500;

  if (req.originalUrl.startsWith('/api')) {
    return res.status(status).json({
      success: false,
      message: err.message || 'Internal Server Error',
    });
  }

  res.status(status).render('errors/500', {
    title: 'Something Went Wrong',
    layout: false,
    message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong on our end.',
  });
};
