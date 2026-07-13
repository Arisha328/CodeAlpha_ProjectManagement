// controllers/projectController.js
const Project = require('../models/Project');
const Task = require('../models/Task');
const User = require('../models/User');
const catchAsync = require('../utils/catchAsync');
const activityService = require('../services/activityService');
const notificationService = require('../services/notificationService');

// GET /projects
exports.list = catchAsync(async (req, res) => {
  const userId = req.user._id;
  const filter = { isArchived: false, $or: [{ owner: userId }, { 'members.user': userId }] };

  const projects = await Project.find(filter).populate('owner', 'name avatar').sort({ createdAt: -1 });

  const projectsWithStats = await Promise.all(
    projects.map(async (project) => {
      const total = await Task.countDocuments({ project: project._id, isArchived: false });
      const completed = await Task.countDocuments({ project: project._id, isCompleted: true, isArchived: false });
      const progress = total ? Math.round((completed / total) * 100) : 0;
      return { project, total, completed, progress };
    })
  );

  res.render('projects/index', {
    title: 'Projects',
    layout: 'layouts/app',
    projectsWithStats,
  });
});

// GET /projects/new
exports.newForm = (req, res) => {
  res.render('projects/form', { title: 'New Project', layout: 'layouts/app', project: null });
};

// POST /projects
exports.create = catchAsync(async (req, res) => {
  const { name, description, deadline, color, icon } = req.body;

  if (!name || !name.trim()) {
    req.flash('error', 'Project name is required.');
    return res.redirect('/projects/new');
  }

  const project = await Project.create({
    name: name.trim(),
    description,
    deadline: deadline || undefined,
    color: color || '#4361ee',
    icon: icon || '📁',
    owner: req.user._id,
    members: [{ user: req.user._id, role: 'owner' }],
  });

  await activityService.log({ user: req.user._id, project: project._id, action: `created project "${project.name}"` });

  req.flash('success', `Project "${project.name}" created successfully!`);
  res.redirect(`/projects/${project._id}`);
});

// GET /projects/:id  -> Kanban board
exports.show = catchAsync(async (req, res) => {
  const project = await Project.findById(req.params.id)
    .populate('owner', 'name avatar email')
    .populate('members.user', 'name avatar email role');

  if (!project) {
    req.flash('error', 'Project not found.');
    return res.redirect('/projects');
  }

  if (!project.isMember(req.user._id) && req.user.role !== 'admin') {
    req.flash('error', "You don't have access to that project.");
    return res.redirect('/projects');
  }

  const tasks = await Task.find({ project: project._id, isArchived: false })
    .populate('assignees', 'name avatar')
    .sort({ order: 1 });

  const tasksByColumn = {};
  project.columns.forEach((col) => {
    tasksByColumn[col] = tasks.filter((t) => t.column === col);
  });

  res.render('projects/show', {
    title: project.name,
    layout: 'layouts/app',
    project,
    tasksByColumn,
    allTasksCount: tasks.length,
  });
});

// GET /projects/:id/edit
exports.editForm = catchAsync(async (req, res) => {
  const project = await Project.findById(req.params.id);
  if (!project) {
    req.flash('error', 'Project not found.');
    return res.redirect('/projects');
  }
  res.render('projects/form', { title: `Edit ${project.name}`, layout: 'layouts/app', project });
});

// PUT /projects/:id
exports.update = catchAsync(async (req, res) => {
  const { name, description, deadline, color, icon, status } = req.body;
  const project = await Project.findByIdAndUpdate(
    req.params.id,
    { name, description, deadline: deadline || undefined, color, icon, status },
    { new: true, runValidators: true }
  );

  if (!project) {
    req.flash('error', 'Project not found.');
    return res.redirect('/projects');
  }

  await activityService.log({ user: req.user._id, project: project._id, action: `updated project "${project.name}"` });
  await notificationService.notifyProjectMembers(project, {
    sender: req.user._id,
    type: 'project_updated',
    message: `${req.user.name} updated the project "${project.name}"`,
    link: `/projects/${project._id}`,
  });

  req.flash('success', 'Project updated successfully.');
  res.redirect(`/projects/${project._id}`);
});

// DELETE /projects/:id
exports.remove = catchAsync(async (req, res) => {
  const project = await Project.findById(req.params.id);
  if (!project) {
    req.flash('error', 'Project not found.');
    return res.redirect('/projects');
  }

  if (project.owner.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    req.flash('error', 'Only the project owner or an admin can delete this project.');
    return res.redirect(`/projects/${project._id}`);
  }

  await Task.deleteMany({ project: project._id });
  await project.deleteOne();

  req.flash('success', `Project "${project.name}" was deleted.`);
  res.redirect('/projects');
});

// GET /projects/:id/team
exports.teamPage = catchAsync(async (req, res) => {
  const project = await Project.findById(req.params.id).populate('members.user', 'name avatar email role jobTitle');
  if (!project) {
    req.flash('error', 'Project not found.');
    return res.redirect('/projects');
  }
  res.render('team/index', { title: `${project.name} - Team`, layout: 'layouts/app', project });
});

// POST /projects/:id/invite
exports.inviteMember = catchAsync(async (req, res) => {
  const { email } = req.body;
  const project = await Project.findById(req.params.id);
  if (!project) {
    req.flash('error', 'Project not found.');
    return res.redirect('/projects');
  }

  const invitee = await User.findOne({ email: (email || '').toLowerCase() });
  if (!invitee) {
    req.flash('error', 'No user found with that email address.');
    return res.redirect(`/projects/${project._id}/team`);
  }

  if (project.isMember(invitee._id)) {
    req.flash('error', `${invitee.name} is already a member of this project.`);
    return res.redirect(`/projects/${project._id}/team`);
  }

  project.members.push({ user: invitee._id, role: 'member' });
  await project.save();

  await notificationService.notify({
    recipient: invitee._id,
    sender: req.user._id,
    type: 'member_joined',
    message: `${req.user.name} added you to the project "${project.name}"`,
    link: `/projects/${project._id}`,
    project: project._id,
  });

  await activityService.log({
    user: req.user._id,
    project: project._id,
    action: `invited ${invitee.name} to the project`,
  });

  req.flash('success', `${invitee.name} has been added to the project.`);
  res.redirect(`/projects/${project._id}/team`);
});

// DELETE /projects/:id/members/:userId
exports.removeMember = catchAsync(async (req, res) => {
  const project = await Project.findById(req.params.id);
  if (!project) {
    req.flash('error', 'Project not found.');
    return res.redirect('/projects');
  }

  project.members = project.members.filter((m) => m.user.toString() !== req.params.userId);
  await project.save();

  req.flash('success', 'Member removed from the project.');
  res.redirect(`/projects/${project._id}/team`);
});
