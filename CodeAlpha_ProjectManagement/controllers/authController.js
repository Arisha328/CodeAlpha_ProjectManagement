// controllers/authController.js
const crypto = require('crypto');
const User = require('../models/User');
const catchAsync = require('../utils/catchAsync');

exports.getLogin = (req, res) => {
  res.render('auth/login', { title: 'Log In', layout: 'layouts/auth' });
};

exports.getRegister = (req, res) => {
  res.render('auth/register', { title: 'Create Account', layout: 'layouts/auth' });
};

exports.getForgotPassword = (req, res) => {
  res.render('auth/forgot-password', { title: 'Forgot Password', layout: 'layouts/auth' });
};

exports.postRegister = catchAsync(async (req, res) => {
  const { name, username, email, password, confirmPassword } = req.body;

  const errors = [];
  if (!name || !username || !email || !password) errors.push('All fields are required.');
  if (password && password.length < 6) errors.push('Password must be at least 6 characters.');
  if (password !== confirmPassword) errors.push('Passwords do not match.');

  if (errors.length) {
    errors.forEach((e) => req.flash('error', e));
    return res.redirect('/auth/register');
  }

  const existing = await User.findOne({
    $or: [{ email: email.toLowerCase() }, { username: username.toLowerCase() }],
  });

  if (existing) {
    req.flash('error', 'An account with that email or username already exists.');
    return res.redirect('/auth/register');
  }

  // First registered user becomes admin automatically
  const userCount = await User.countDocuments();
  const role = userCount === 0 ? 'admin' : 'member';

  const user = await User.create({ name, username, email, password, role });

  req.session.userId = user._id;
  req.flash('success', `Welcome to TaskFlow, ${user.name.split(' ')[0]}! 🎉`);
  res.redirect('/dashboard');
});

exports.postLogin = catchAsync(async (req, res) => {
  const { emailOrUsername, password } = req.body;

  if (!emailOrUsername || !password) {
    req.flash('error', 'Please enter your email/username and password.');
    return res.redirect('/auth/login');
  }

  const user = await User.findOne({
    $or: [{ email: emailOrUsername.toLowerCase() }, { username: emailOrUsername.toLowerCase() }],
  }).select('+password');

  if (!user || !(await user.comparePassword(password))) {
    req.flash('error', 'Invalid credentials. Please try again.');
    return res.redirect('/auth/login');
  }

  if (!user.isActive) {
    req.flash('error', 'Your account has been deactivated. Contact an administrator.');
    return res.redirect('/auth/login');
  }

  user.lastLoginAt = new Date();
  await user.save({ validateBeforeSave: false });

  req.session.userId = user._id;
  req.flash('success', `Welcome back, ${user.name.split(' ')[0]}!`);
  res.redirect('/dashboard');
});

exports.postForgotPassword = catchAsync(async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email: (email || '').toLowerCase() });

  // Always show the same message to avoid leaking which emails are registered
  if (user) {
    const token = crypto.randomBytes(32).toString('hex');
    user.resetPasswordToken = crypto.createHash('sha256').update(token).digest('hex');
    user.resetPasswordExpires = Date.now() + 60 * 60 * 1000; // 1 hour
    await user.save({ validateBeforeSave: false });
    // NOTE: This is a UI-level demo. In production, email the reset link:
    // `${process.env.APP_URL}/auth/reset-password/${token}`
  }

  req.flash('success', 'If an account exists with that email, a reset link has been generated.');
  res.redirect('/auth/login');
});

exports.logout = (req, res) => {
  req.session.destroy(() => {
    res.clearCookie(process.env.SESSION_NAME || 'taskflow.sid');
    res.redirect('/auth/login');
  });
};
