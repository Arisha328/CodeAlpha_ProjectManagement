// controllers/notificationController.js
const Notification = require('../models/Notification');
const catchAsync = require('../utils/catchAsync');

// GET /notifications
exports.list = catchAsync(async (req, res) => {
  const notifications = await Notification.find({ recipient: req.user._id })
    .populate('sender', 'name avatar')
    .sort({ createdAt: -1 })
    .limit(30);

  const unreadCount = await Notification.countDocuments({ recipient: req.user._id, isRead: false });

  res.render('dashboard/notifications', {
    title: 'Notifications',
    layout: 'layouts/app',
    notifications,
    unreadCount,
  });
});

// GET /notifications/unread-count (used for the navbar badge, polled or via socket)
exports.unreadCount = catchAsync(async (req, res) => {
  const count = await Notification.countDocuments({ recipient: req.user._id, isRead: false });
  res.json({ success: true, count });
});

// PATCH /notifications/:id/read
exports.markRead = catchAsync(async (req, res) => {
  await Notification.findOneAndUpdate({ _id: req.params.id, recipient: req.user._id }, { isRead: true });
  res.json({ success: true });
});

// PATCH /notifications/read-all
exports.markAllRead = catchAsync(async (req, res) => {
  await Notification.updateMany({ recipient: req.user._id, isRead: false }, { isRead: true });
  res.json({ success: true });
});
