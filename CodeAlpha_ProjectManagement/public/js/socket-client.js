// public/js/socket-client.js
(function () {
  if (!window.CURRENT_USER) return;

  const socket = io();
  window.appSocket = socket;

  socket.on('connect', () => {
    socket.emit('user:join', window.CURRENT_USER.id);
  });

  socket.on('notification:new', (notification) => {
    const dot = document.getElementById('notifDot');
    if (dot) dot.classList.remove('d-none');

    if (window.showToast) {
      window.showToast(`🔔 ${notification.message}`, 'primary');
    }

    // Play a subtle system sound cue is skipped intentionally to avoid being intrusive
  });

  // Poll unread count once on load in case notifications arrived while offline
  fetch('/notifications/unread-count')
    .then((r) => r.json())
    .then((data) => {
      const dot = document.getElementById('notifDot');
      if (dot && data.count > 0) dot.classList.remove('d-none');
    })
    .catch(() => {});
})();
