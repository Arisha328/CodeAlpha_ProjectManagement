// middleware/auth.js
const User = require('../models/User');

/**
 * Ensures the user is logged in. Redirects to login otherwise.
 */
exports.ensureAuthenticated = async (req, res, next) => {
  try {
    if (!req.session || !req.session.userId) {
      req.flash('error', 'Please log in to continue.');
      return res.redirect('/auth/login');
    }
    const user = await User.findById(req.session.userId);
    if (!user || !user.isActive) {
      req.session.destroy(() => {});
      req.flash('error', 'Your session has expired. Please log in again.');
      return res.redirect('/auth/login');
    }
    req.user = user;
    res.locals.currentUser = user;
    next();
  } catch (err) {
    next(err);
  }
};

/**
 * Redirects already-authenticated users away from guest-only pages (login/register).
 */
exports.ensureGuest = (req, res, next) => {
  if (req.session && req.session.userId) {
    return res.redirect('/dashboard');
  }
  next();
};

/**
 * Restricts access to one or more roles. Use after ensureAuthenticated.
 * Usage: ensureRole('admin'), ensureRole('admin', 'manager')
 */
exports.ensureRole = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    req.flash('error', "You don't have permission to access that page.");
    return res.redirect('/dashboard');
  }
  next();
};

/**
 * Convenience shortcut for admin-only routes.
 */
exports.ensureAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== 'admin') {
    req.flash('error', 'Admin access only.');
    return res.redirect('/dashboard');
  }
  next();
};
