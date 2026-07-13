// controllers/commentController.js
const Comment = require('../models/Comment');
const Task = require('../models/Task');
const Project = require('../models/Project');
const User = require('../models/User');
const catchAsync = require('../utils/catchAsync');
const notificationService = require('../services/notificationService');
const activityService = require('../services/activityService');

const extractMentions = async (body) => {
  const usernames = [...body.matchAll(/@([a-zA-Z0-9_.]+)/g)].map((m) => m[1].toLowerCase());
  if (!usernames.length) return [];
  const users = await User.find({ username: { $in: usernames } }).select('_id');
  return users.map((u) => u._id);
};

// POST /tasks/:taskId/comments
exports.create = catchAsync(async (req, res) => {
  const { body, parentComment } = req.body;
  const task = await Task.findById(req.params.taskId);

  if (!task) return res.status(404).json({ success: false, message: 'Task not found' });
  if (!body || !body.trim()) return res.status(400).json({ success: false, message: 'Comment cannot be empty' });

  const mentions = await extractMentions(body);

  const comment = await Comment.create({
    task: task._id,
    author: req.user._id,
    body: body.trim(),
    mentions,
    parentComment: parentComment || null,
  });

  await comment.populate('author', 'name avatar');

  const project = await Project.findById(task.project);

  await notificationService.notifyProjectMembers(project, {
    sender: req.user._id,
    type: 'comment_added',
    message: `${req.user.name} commented on "${task.title}"`,
    link: `/projects/${project._id}?task=${task._id}`,
    task: task._id,
  });

  await Promise.all(
    mentions.map((userId) =>
      notificationService.notify({
        recipient: userId,
        sender: req.user._id,
        type: 'mention',
        message: `${req.user.name} mentioned you in a comment on "${task.title}"`,
        link: `/projects/${project._id}?task=${task._id}`,
        task: task._id,
        project: project._id,
      })
    )
  );

  await activityService.log({
    user: req.user._id,
    project: task.project,
    task: task._id,
    action: `commented on "${task.title}"`,
  });

  res.json({ success: true, comment });
});

// GET /tasks/:taskId/comments
exports.list = catchAsync(async (req, res) => {
  const comments = await Comment.find({ task: req.params.taskId })
    .populate('author', 'name avatar')
    .sort({ createdAt: 1 });
  res.json({ success: true, comments });
});

// PUT /comments/:id
exports.update = catchAsync(async (req, res) => {
  const { body } = req.body;
  const comment = await Comment.findById(req.params.id);

  if (!comment) return res.status(404).json({ success: false, message: 'Comment not found' });
  if (comment.author.toString() !== req.user._id.toString()) {
    return res.status(403).json({ success: false, message: 'Not authorized' });
  }

  comment.body = body;
  comment.isEdited = true;
  comment.mentions = await extractMentions(body);
  await comment.save();

  res.json({ success: true, comment });
});

// DELETE /comments/:id
exports.remove = catchAsync(async (req, res) => {
  const comment = await Comment.findById(req.params.id);
  if (!comment) return res.status(404).json({ success: false, message: 'Comment not found' });

  if (comment.author.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Not authorized' });
  }

  await Comment.deleteMany({ parentComment: comment._id });
  await comment.deleteOne();

  res.json({ success: true });
});
