// controllers/dashboardController.js
const Project = require('../models/Project');
const Task = require('../models/Task');
const ActivityLog = require('../models/ActivityLog');
const catchAsync = require('../utils/catchAsync');

exports.index = catchAsync(async (req, res) => {
  const userId = req.user._id;

  const myProjects = await Project.find({
    isArchived: false,
    $or: [{ owner: userId }, { 'members.user': userId }],
  }).select('_id name color icon');

  const projectIds = myProjects.map((p) => p._id);

  const [totalProjects, totalTasks, completedTasks, pendingTasks, overdueTasks, upcomingTasks, recentActivity] =
    await Promise.all([
      Project.countDocuments({ _id: { $in: projectIds }, isArchived: false }),
      Task.countDocuments({ project: { $in: projectIds }, isArchived: false }),
      Task.countDocuments({ project: { $in: projectIds }, isCompleted: true, isArchived: false }),
      Task.countDocuments({ project: { $in: projectIds }, isCompleted: false, isArchived: false }),
      Task.countDocuments({
        project: { $in: projectIds },
        isCompleted: false,
        isArchived: false,
        dueDate: { $lt: new Date() },
      }),
      Task.find({
        project: { $in: projectIds },
        isCompleted: false,
        isArchived: false,
        dueDate: { $gte: new Date(), $lte: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) },
      })
        .sort({ dueDate: 1 })
        .limit(6)
        .populate('project', 'name color')
        .populate('assignees', 'name avatar'),
      ActivityLog.find({ project: { $in: projectIds } })
        .sort({ createdAt: -1 })
        .limit(10)
        .populate('user', 'name avatar')
        .populate('project', 'name color'),
    ]);

  // Task priority breakdown for chart
  const priorityAgg = await Task.aggregate([
    { $match: { project: { $in: projectIds }, isArchived: false } },
    { $group: { _id: '$priority', count: { $sum: 1 } } },
  ]);
  const priorityData = { Low: 0, Medium: 0, High: 0, Urgent: 0 };
  priorityAgg.forEach((p) => {
    priorityData[p._id] = p.count;
  });

  // Tasks completed over the last 7 days for a trend chart
  const sevenDaysAgo = new Date(Date.now() - 6 * 24 * 60 * 60 * 1000);
  sevenDaysAgo.setHours(0, 0, 0, 0);
  const trendAgg = await Task.aggregate([
    {
      $match: {
        project: { $in: projectIds },
        isCompleted: true,
        completedAt: { $gte: sevenDaysAgo },
      },
    },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$completedAt' } },
        count: { $sum: 1 },
      },
    },
  ]);

  const trendLabels = [];
  const trendData = [];
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
    const key = d.toISOString().slice(0, 10);
    trendLabels.push(d.toLocaleDateString('en-US', { weekday: 'short' }));
    const match = trendAgg.find((t) => t._id === key);
    trendData.push(match ? match.count : 0);
  }

  res.render('dashboard/index', {
    title: 'Dashboard',
    layout: 'layouts/app',
    stats: {
      totalProjects,
      totalTasks,
      completedTasks,
      pendingTasks,
      overdueTasks,
    },
    upcomingTasks,
    recentActivity,
    priorityData,
    trendLabels,
    trendData,
    myProjects,
  });
});
