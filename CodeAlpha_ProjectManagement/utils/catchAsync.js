// utils/catchAsync.js
/**
 * Wraps an async controller function so rejected promises are forwarded to
 * Express's error handler instead of crashing the process.
 */
module.exports = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};
