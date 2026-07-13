// controllers/teamController.js
const Project = require('../models/Project');
const User = require('../models/User');
const Task = require('../models/Task');
const catchAsync = require('../utils/catchAsync');

// GET /team  - all people the current user collaborates with, across projects
exports.overview = catchAsync(async (req, res) => {
  const userId = req.user._id;
  const myProjects = await Project.find({ $or: [{ owner: userId }, { 'members.user': userId }] }).populate(
    'members.user',
    'name avatar email role jobTitle'
  ).populate('owner', 'name avatar email role jobTitle');

  const membersMap = new Map();
  myProjects.forEach((project) => {
    const all = [{ user: project.owner, role: 'owner' }, ...project.members];
    all.forEach(({ user }) => {
      if (user && !membersMap.has(user._id.toString())) {
        membersMap.set(user._id.toString(), user);
      }
    });
  });

  res.render('team/overview', {
    title: 'Team',
    layout: 'layouts/app',
    members: [...membersMap.values()],
    myProjects,
  });
});

// GET /team/:userId
exports.profile = catchAsync(async (req, res) => {
  const member = await User.findById(req.params.userId);
  if (!member) {
    req.flash('error', 'User not found.');
    return res.redirect('/team');
  }

  const assignedTasks = await Task.find({ assignees: member._id, isArchived: false })
    .populate('project', 'name color')
    .sort({ dueDate: 1 })
    .limit(20);

  const completedCount = await Task.countDocuments({ assignees: member._id, isCompleted: true });

  res.render('team/profile', {
    title: member.name,
    layout: 'layouts/app',
    member,
    assignedTasks,
    completedCount,
  });
});

// PATCH /projects/:id/members/:userId/role
exports.updateRole = catchAsync(async (req, res) => {
  const { role } = req.body;
  const project = await Project.findById(req.params.id);
  if (!project) {
    req.flash('error', 'Project not found.');
    return res.redirect('/projects');
  }

  const member = project.members.find((m) => m.user.toString() === req.params.userId);
  if (member) {
    member.role = role;
    await project.save();
    req.flash('success', 'Member role updated.');
  }

  res.redirect(`/projects/${project._id}/team`);
});
