// controllers/searchController.js
const Project = require('../models/Project');
const Task = require('../models/Task');
const User = require('../models/User');
const catchAsync = require('../utils/catchAsync');

// GET /search?q=&priority=&status=&member=&dueDate=
exports.search = catchAsync(async (req, res) => {
  const { q = '', priority, status, member, dueDate } = req.query;
  const userId = req.user._id;

  const myProjects = await Project.find({
    $or: [{ owner: userId }, { 'members.user': userId }],
  }).select('_id');
  const projectIds = myProjects.map((p) => p._id);

  const taskFilter = { project: { $in: projectIds }, isArchived: false };
  if (q) taskFilter.$text = { $search: q };
  if (priority) taskFilter.priority = priority;
  if (status) taskFilter.status = status;
  if (member) taskFilter.assignees = member;
  if (dueDate) {
    const start = new Date(dueDate);
    const end = new Date(dueDate);
    end.setDate(end.getDate() + 1);
    taskFilter.dueDate = { $gte: start, $lt: end };
  }

  const [tasks, projects, members] = await Promise.all([
    Task.find(taskFilter).populate('project', 'name color').populate('assignees', 'name avatar').limit(50),
    q ? Project.find({ _id: { $in: projectIds }, $text: { $search: q } }).limit(20) : [],
    q
      ? User.find({
          _id: { $in: (await Project.find({ _id: { $in: projectIds } }).select('members.user owner')).flatMap((p) => [
              p.owner,
              ...p.members.map((m) => m.user),
            ]) },
          $or: [{ name: new RegExp(q, 'i') }, { username: new RegExp(q, 'i') }],
        }).limit(20)
      : [],
  ]);

  const allMembers = await User.find({
    _id: {
      $in: (await Project.find({ _id: { $in: projectIds } }).select('members.user owner')).flatMap((p) => [
        p.owner,
        ...p.members.map((m) => m.user),
      ]),
    },
  }).select('name avatar');

  res.render('search/index', {
    title: 'Search',
    layout: 'layouts/app',
    query: q,
    tasks,
    projects,
    members,
    allMembers,
    filters: { priority, status, member, dueDate },
  });
});
