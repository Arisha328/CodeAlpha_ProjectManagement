// sockets/index.js
const notificationService = require('../services/notificationService');

module.exports = (io) => {
  notificationService.initSocket(io);

  io.on('connection', (socket) => {
    // Client sends their userId right after connecting so we can join a personal room
    socket.on('user:join', (userId) => {
      if (!userId) return;
      socket.join(`user:${userId}`);
      socket.data.userId = userId;
    });

    // Join a project room to receive live kanban board updates
    socket.on('project:join', (projectId) => {
      if (!projectId) return;
      socket.join(`project:${projectId}`);
    });

    socket.on('project:leave', (projectId) => {
      if (!projectId) return;
      socket.leave(`project:${projectId}`);
    });

    // Broadcast a task move to everyone else viewing the same board
    socket.on('task:move', ({ projectId, taskId, column, order }) => {
      socket.to(`project:${projectId}`).emit('task:moved', { taskId, column, order });
    });

    // Broadcast a new comment to everyone viewing the task/board
    socket.on('comment:new', ({ projectId, comment }) => {
      socket.to(`project:${projectId}`).emit('comment:added', comment);
    });

    // Typing indicator for comments
    socket.on('comment:typing', ({ projectId, taskId, user }) => {
      socket.to(`project:${projectId}`).emit('comment:typing', { taskId, user });
    });

    socket.on('disconnect', () => {
      // Rooms are cleaned up automatically by Socket.io
    });
  });
};
