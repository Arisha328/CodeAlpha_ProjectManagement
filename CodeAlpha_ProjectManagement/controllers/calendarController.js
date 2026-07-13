// controllers/calendarController.js
const Project = require('../models/Project');
const Task = require('../models/Task');
const catchAsync = require('../utils/catchAsync');

// GET /calendar
exports.index = catchAsync(async (req, res) => {
  const userId = req.user._id;
  const myProjects = await Project.find({ $or: [{ owner: userId }, { 'members.user': userId }] }).select('_id');
  const projectIds = myProjects.map((p) => p._id);

  const tasks = await Task.find({
    project: { $in: projectIds },
    isArchived: false,
    dueDate: { $exists: true, $ne: null },
  })
    .populate('project', 'name color')
    .populate('assignees', 'name avatar');

  const todayStr = new Date().toISOString().slice(0, 10);
  const todaysTasks = tasks.filter((t) => t.dueDate && t.dueDate.toISOString().slice(0, 10) === todayStr);

  const calendarEvents = tasks.map((t) => ({
    id: t._id,
    title: t.title,
    start: t.dueDate,
    color: t.project ? t.project.color : '#4361ee',
    priority: t.priority,
    projectId: t.project ? t.project._id : null,
    projectName: t.project ? t.project.name : '',
    isCompleted: t.isCompleted,
  }));

  res.render('calendar/index', {
    title: 'Calendar',
    layout: 'layouts/app',
    calendarEvents: JSON.stringify(calendarEvents),
    todaysTasks,
  });
});
