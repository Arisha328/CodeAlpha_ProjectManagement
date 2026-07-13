// controllers/taskController.js
const Task = require('../models/Task');
const Project = require('../models/Project');
const FileModel = require('../models/File');
const catchAsync = require('../utils/catchAsync');
const activityService = require('../services/activityService');
const notificationService = require('../services/notificationService');

// POST /projects/:projectId/tasks
exports.create = catchAsync(async (req, res) => {
  const { title, description, priority, dueDate, column, assignees, labels, estimatedHours } = req.body;
  const project = await Project.findById(req.params.projectId);

  if (!project) {
    req.flash('error', 'Project not found.');
    return res.redirect('/projects');
  }

  if (!title || !title.trim()) {
    req.flash('error', 'Task title is required.');
    return res.redirect(`/projects/${project._id}`);
  }

  const taskCount = await Task.countDocuments({ project: project._id, column: column || project.columns[0] });

  const task = await Task.create({
    title: title.trim(),
    description,
    project: project._id,
    column: column || project.columns[0],
    order: taskCount,
    priority: priority || 'Medium',
    dueDate: dueDate || undefined,
    assignees: Array.isArray(assignees) ? assignees : assignees ? [assignees] : [],
    labels: labels ? labels.split(',').map((l) => l.trim()).filter(Boolean) : [],
    estimatedHours: estimatedHours || 0,
    createdBy: req.user._id,
  });

  await activityService.log({
    user: req.user._id,
    project: project._id,
    task: task._id,
    action: `created task "${task.title}"`,
  });

  if (task.assignees.length) {
    await Promise.all(
      task.assignees.map((userId) =>
        notificationService.notify({
          recipient: userId,
          sender: req.user._id,
          type: 'task_assigned',
          message: `${req.user.name} assigned you to "${task.title}"`,
          link: `/projects/${project._id}?task=${task._id}`,
          project: project._id,
          task: task._id,
        })
      )
    );
  }

  req.flash('success', 'Task created successfully.');
  res.redirect(`/projects/${project._id}`);
});

// GET /tasks/:id (returns JSON for the task detail modal)
exports.getOne = catchAsync(async (req, res) => {
  const task = await Task.findById(req.params.id)
    .populate('assignees', 'name avatar email')
    .populate('createdBy', 'name avatar')
    .populate('attachments');

  if (!task) return res.status(404).json({ success: false, message: 'Task not found' });
  res.json({ success: true, task });
});

// PUT /tasks/:id
exports.update = catchAsync(async (req, res) => {
  const { title, description, priority, dueDate, assignees, labels, estimatedHours } = req.body;
  const task = await Task.findById(req.params.id);

  if (!task) {
    req.flash('error', 'Task not found.');
    return res.redirect('back');
  }

  task.title = title || task.title;
  task.description = description !== undefined ? description : task.description;
  task.priority = priority || task.priority;
  task.dueDate = dueDate || task.dueDate;
  task.estimatedHours = estimatedHours !== undefined ? estimatedHours : task.estimatedHours;
  if (labels !== undefined) task.labels = labels.split(',').map((l) => l.trim()).filter(Boolean);
  if (assignees !== undefined) task.assignees = Array.isArray(assignees) ? assignees : [assignees];

  await task.save();

  await activityService.log({
    user: req.user._id,
    project: task.project,
    task: task._id,
    action: `updated task "${task.title}"`,
  });

  req.flash('success', 'Task updated successfully.');
  res.redirect(`/projects/${task.project}`);
});

// DELETE /tasks/:id
exports.remove = catchAsync(async (req, res) => {
  const task = await Task.findById(req.params.id);
  if (!task) {
    req.flash('error', 'Task not found.');
    return res.redirect('back');
  }
  const projectId = task.project;
  await task.deleteOne();

  req.flash('success', 'Task deleted.');
  res.redirect(`/projects/${projectId}`);
});

// PATCH /tasks/:id/move  (drag & drop - AJAX)
exports.move = catchAsync(async (req, res) => {
  const { column, order } = req.body;
  const task = await Task.findById(req.params.id);

  if (!task) return res.status(404).json({ success: false, message: 'Task not found' });

  task.column = column;
  task.order = order;

  const project = await Project.findById(task.project);
  if (project && project.columns[project.columns.length - 1] === column) {
    task.isCompleted = true;
    task.status = 'completed';
    task.completedAt = new Date();
  } else {
    task.isCompleted = false;
    task.completedAt = undefined;
  }

  await task.save();

  await activityService.log({
    user: req.user._id,
    project: task.project,
    task: task._id,
    action: `moved task "${task.title}" to ${column}`,
  });

  res.json({ success: true, task });
});

// PATCH /tasks/:id/complete
exports.toggleComplete = catchAsync(async (req, res) => {
  const task = await Task.findById(req.params.id);
  if (!task) return res.status(404).json({ success: false, message: 'Task not found' });

  task.isCompleted = !task.isCompleted;
  task.completedAt = task.isCompleted ? new Date() : undefined;
  task.status = task.isCompleted ? 'completed' : 'todo';
  await task.save();

  if (task.isCompleted) {
    const project = await Project.findById(task.project);
    await notificationService.notifyProjectMembers(project, {
      sender: req.user._id,
      type: 'task_completed',
      message: `${req.user.name} completed "${task.title}"`,
      link: `/projects/${project._id}`,
      task: task._id,
    });
  }

  res.json({ success: true, task });
});

// POST /tasks/:id/duplicate
exports.duplicate = catchAsync(async (req, res) => {
  const original = await Task.findById(req.params.id).lean();
  if (!original) {
    req.flash('error', 'Task not found.');
    return res.redirect('back');
  }

  delete original._id;
  delete original.createdAt;
  delete original.updatedAt;

  const copy = await Task.create({
    ...original,
    title: `${original.title} (Copy)`,
    isCompleted: false,
    completedAt: undefined,
    createdBy: req.user._id,
  });

  req.flash('success', 'Task duplicated.');
  res.redirect(`/projects/${copy.project}`);
});

// PATCH /tasks/:id/archive
exports.archive = catchAsync(async (req, res) => {
  const task = await Task.findByIdAndUpdate(req.params.id, { isArchived: true }, { new: true });
  if (!task) {
    req.flash('error', 'Task not found.');
    return res.redirect('back');
  }
  req.flash('success', 'Task archived.');
  res.redirect(`/projects/${task.project}`);
});

// PATCH /tasks/:id/checklist  (toggle a checklist item)
exports.toggleChecklistItem = catchAsync(async (req, res) => {
  const { itemId } = req.body;
  const task = await Task.findById(req.params.id);
  if (!task) return res.status(404).json({ success: false, message: 'Task not found' });

  const item = task.checklist.id(itemId);
  if (!item) return res.status(404).json({ success: false, message: 'Checklist item not found' });

  item.isDone = !item.isDone;
  await task.save();

  res.json({ success: true, checklistProgress: task.checklistProgress, item });
});

// POST /tasks/:id/checklist  (add a checklist item)
exports.addChecklistItem = catchAsync(async (req, res) => {
  const { text } = req.body;
  const task = await Task.findById(req.params.id);
  if (!task) return res.status(404).json({ success: false, message: 'Task not found' });

  task.checklist.push({ text });
  await task.save();

  res.json({ success: true, checklist: task.checklist });
});

// POST /tasks/:id/attachments
exports.uploadAttachment = catchAsync(async (req, res) => {
  const task = await Task.findById(req.params.id);
  if (!task) {
    req.flash('error', 'Task not found.');
    return res.redirect('back');
  }

  if (req.file) {
    const fileDoc = await FileModel.create({
      originalName: req.file.originalname,
      fileName: req.file.filename,
      path: `/uploads/attachments/${req.file.filename}`,
      mimeType: req.file.mimetype,
      size: req.file.size,
      uploadedBy: req.user._id,
      task: task._id,
      project: task.project,
    });
    task.attachments.push(fileDoc._id);
    await task.save();
  }

  req.flash('success', 'File uploaded successfully.');
  res.redirect(`/projects/${task.project}`);
});
