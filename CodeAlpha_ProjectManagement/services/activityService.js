// services/activityService.js
const ActivityLog = require('../models/ActivityLog');

exports.log = async ({ user, project, task, action, meta = {} }) => {
  try {
    return await ActivityLog.create({ user, project, task, action, meta });
  } catch (err) {
    console.error('Failed to write activity log:', err.message);
    return null;
  }
};
