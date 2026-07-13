// controllers/userController.js
const User = require('../models/User');
const catchAsync = require('../utils/catchAsync');

// GET /profile
exports.myProfile = catchAsync(async (req, res) => {
  res.render('team/edit-profile', { title: 'My Profile', layout: 'layouts/app' });
});

// PUT /profile
exports.updateProfile = catchAsync(async (req, res) => {
  const { name, jobTitle, bio, username } = req.body;
  const user = await User.findById(req.user._id);

  user.name = name || user.name;
  user.jobTitle = jobTitle !== undefined ? jobTitle : user.jobTitle;
  user.bio = bio !== undefined ? bio : user.bio;
  if (username && username.toLowerCase() !== user.username) {
    const taken = await User.findOne({ username: username.toLowerCase(), _id: { $ne: user._id } });
    if (taken) {
      req.flash('error', 'That username is already taken.');
      return res.redirect('/profile');
    }
    user.username = username.toLowerCase();
  }

  if (req.file) {
    user.avatar = `/uploads/avatars/${req.file.filename}`;
  }

  await user.save();
  req.flash('success', 'Profile updated successfully.');
  res.redirect('/profile');
});

// PATCH /profile/theme
exports.toggleTheme = catchAsync(async (req, res) => {
  const user = await User.findById(req.user._id);
  user.theme = user.theme === 'dark' ? 'light' : 'dark';
  await user.save();
  res.json({ success: true, theme: user.theme });
});
