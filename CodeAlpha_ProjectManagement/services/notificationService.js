// services/notificationService.js
const Notification = require('../models/Notification');

let ioInstance = null;

exports.initSocket = (io) => {
  ioInstance = io;
};

/**
 * Creates a notification in the DB and pushes it in real-time to the recipient
 * if they are currently connected via Socket.io.
 */
exports.notify = async ({ recipient, sender, type, message, link = '#', project = null, task = null }) => {
  if (!recipient) return null;
  // Don't notify users about their own actions
  if (sender && recipient.toString() === sender.toString()) return null;

  const notification = await Notification.create({
    recipient,
    sender,
    type,
    message,
    link,
    project,
    task,
  });

  if (ioInstance) {
    ioInstance.to(`user:${recipient.toString()}`).emit('notification:new', {
      _id: notification._id,
      type: notification.type,
      message: notification.message,
      link: notification.link,
      createdAt: notification.createdAt,
    });
  }

  return notification;
};

/**
 * Notifies every member of a project (excluding the actor) about an update.
 */
exports.notifyProjectMembers = async (project, { sender, type, message, link, task }) => {
  const recipients = new Set();
  recipients.add(project.owner.toString());
  project.members.forEach((m) => recipients.add(m.user.toString()));

  const jobs = [...recipients].map((userId) =>
    exports.notify({ recipient: userId, sender, type, message, link, project: project._id, task })
  );

  return Promise.all(jobs);
};
