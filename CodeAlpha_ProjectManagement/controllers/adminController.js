// controllers/adminController.js
const User = require('../models/User');
const Project = require('../models/Project');
const Task = require('../models/Task');
const Comment = require('../models/Comment');
const catchAsync = require('../utils/catchAsync');

// GET /admin
exports.dashboard = catchAsync(async (req, res) => {
  const [totalUsers, totalProjects, totalTasks, totalComments, activeUsers, admins, managers, members] =
    await Promise.all([
      User.countDocuments(),
      Project.countDocuments(),
      Task.countDocuments(),
      Comment.countDocuments(),
      User.countDocuments({ isActive: true }),
      User.countDocuments({ role: 'admin' }),
      User.countDocuments({ role: 'manager' }),
      User.countDocuments({ role: 'member' }),
    ]);

  const projectsByStatus = await Project.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } } ]);
  const tasksByPriority = await Task.aggregate([{ $group: { _id: '$priority', count: { $sum: 1 } } } ]);

  const recentUsers = await User.find().sort({ createdAt: -1 }).limit(5);
  const recentProjects = await Project.find().sort({ createdAt: -1 }).limit(5).populate('owner', 'name avatar');

  res.render('admin/dashboard', {
    title: 'Admin Dashboard',
    layout: 'layouts/admin',
    stats: { totalUsers, totalProjects, totalTasks, totalComments, activeUsers, admins, managers, members },
    projectsByStatus,
    tasksByPriority,
    recentUsers,
    recentProjects,
  });
});

// GET /admin/users
exports.manageUsers = catchAsync(async (req, res) => {
  const users = await User.find().sort({ createdAt: -1 });
  res.render('admin/users', { title: 'Manage Users', layout: 'layouts/admin', users });
});

// PATCH /admin/users/:id/role
exports.updateUserRole = catchAsync(async (req, res) => {
  const { role } = req.body;
  await User.findByIdAndUpdate(req.params.id, { role });
  req.flash('success', 'User role updated.');
  res.redirect('/admin/users');
});

// PATCH /admin/users/:id/toggle-active
exports.toggleUserActive = catchAsync(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) {
    req.flash('error', 'User not found.');
    return res.redirect('/admin/users');
  }
  user.isActive = !user.isActive;
  await user.save();
  req.flash('success', `${user.name} is now ${user.isActive ? 'active' : 'deactivated'}.`);
  res.redirect('/admin/users');
});

// DELETE /admin/users/:id
exports.deleteUser = catchAsync(async (req, res) => {
  await User.findByIdAndDelete(req.params.id);
  req.flash('success', 'User deleted.');
  res.redirect('/admin/users');
});

// GET /admin/projects
exports.manageProjects = catchAsync(async (req, res) => {
  const projects = await Project.find().populate('owner', 'name avatar email').sort({ createdAt: -1 });
  res.render('admin/projects', { title: 'Manage Projects', layout: 'layouts/admin', projects });
});

// DELETE /admin/projects/:id
exports.deleteProject = catchAsync(async (req, res) => {
  await Task.deleteMany({ project: req.params.id });
  await Project.findByIdAndDelete(req.params.id);
  req.flash('success', 'Project deleted.');
  res.redirect('/admin/projects');
});

// GET /admin/tasks
exports.manageTasks = catchAsync(async (req, res) => {
  const tasks = await Task.find().populate('project', 'name color').populate('assignees', 'name avatar').sort({ createdAt: -1 }).limit(200);
  res.render('admin/tasks', { title: 'Manage Tasks', layout: 'layouts/admin', tasks });
});

// DELETE /admin/tasks/:id
exports.deleteTask = catchAsync(async (req, res) => {
  await Task.findByIdAndDelete(req.params.id);
  req.flash('success', 'Task deleted.');
  res.redirect('/admin/tasks');
});
