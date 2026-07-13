// public/js/kanban.js
document.addEventListener('DOMContentLoaded', () => {
  const board = document.getElementById('kanbanBoard');
  if (!board) return;

  const projectId = board.dataset.projectId;

  if (window.appSocket && projectId) {
    window.appSocket.emit('project:join', projectId);
    window.appSocket.on('task:moved', ({ taskId, column }) => {
      const card = document.querySelector(`.task-card[data-task-id="${taskId}"]`);
      const targetList = document.querySelector(`.kanban-cards[data-column="${column}"]`);
      if (card && targetList && !targetList.contains(card)) {
        targetList.appendChild(card);
        updateColumnCounts();
      }
    });
  }

  // Initialize SortableJS on every column
  document.querySelectorAll('.kanban-cards').forEach((list) => {
    new Sortable(list, {
      group: 'kanban',
      animation: 180,
      ghostClass: 'dragging',
      onEnd: async (evt) => {
        const taskId = evt.item.dataset.taskId;
        const column = evt.to.dataset.column;
        const order = evt.newIndex;

        try {
          const res = await fetch(`/tasks/${taskId}/move`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ column, order }),
          });
          const data = await res.json();
          if (data.success) {
            updateColumnCounts();
            if (window.appSocket) {
              window.appSocket.emit('task:move', { projectId, taskId, column, order });
            }
          }
        } catch (err) {
          console.error('Move failed', err);
        }
      },
    });
  });

  function updateColumnCounts() {
    document.querySelectorAll('.kanban-column').forEach((col) => {
      const count = col.querySelectorAll('.task-card').length;
      const badge = col.querySelector('.kanban-column-count');
      if (badge) badge.textContent = count;
    });
  }

  // ---- Task Detail Modal ----
  const modalEl = document.getElementById('taskDetailModal');
  const modal = modalEl ? new bootstrap.Modal(modalEl) : null;

  document.querySelectorAll('.task-card').forEach((card) => {
    card.addEventListener('click', (e) => {
      if (e.target.closest('.task-card-menu')) return;
      openTaskModal(card.dataset.taskId);
    });
  });

  async function openTaskModal(taskId) {
    if (!modal) return;
    try {
      const res = await fetch(`/tasks/${taskId}`);
      const data = await res.json();
      if (!data.success) return;
      const t = data.task;

      document.getElementById('taskModalTitle').textContent = t.title;
      document.getElementById('taskModalDescription').textContent = t.description || 'No description provided.';
      document.getElementById('taskModalPriority').textContent = t.priority;
      document.getElementById('taskModalPriority').className = `badge-priority ${t.priority}`;
      document.getElementById('taskModalDueDate').textContent = t.dueDate ? new Date(t.dueDate).toLocaleDateString() : 'No due date';
      document.getElementById('taskEditLink').href = `#`;
      modalEl.dataset.taskId = taskId;

      const assigneesWrap = document.getElementById('taskModalAssignees');
      assigneesWrap.innerHTML = (t.assignees || [])
        .map((a) => `<img src="${a.avatar}" class="avatar-sm me-1" title="${a.name}" onerror="this.src='/images/default-avatar.png'">`)
        .join('') || '<span class="text-secondary small">Unassigned</span>';

      const checklistWrap = document.getElementById('taskModalChecklist');
      checklistWrap.innerHTML = (t.checklist || [])
        .map(
          (item) => `
        <div class="form-check">
          <input class="form-check-input checklist-toggle" type="checkbox" data-item-id="${item._id}" ${item.isDone ? 'checked' : ''}>
          <label class="form-check-label ${item.isDone ? 'text-decoration-line-through text-secondary' : ''}">${item.text}</label>
        </div>`
        )
        .join('') || '<p class="text-secondary small">No checklist items yet.</p>';

      loadComments(taskId);
      modal.show();
    } catch (err) {
      console.error('Failed to load task', err);
    }
  }

  document.addEventListener('change', async (e) => {
    if (e.target.classList.contains('checklist-toggle')) {
      const taskId = modalEl.dataset.taskId;
      const itemId = e.target.dataset.itemId;
      await fetch(`/tasks/${taskId}/checklist`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ itemId }),
      });
    }
  });

  async function loadComments(taskId) {
    const wrap = document.getElementById('taskModalComments');
    wrap.innerHTML = '<div class="skeleton" style="height:60px;"></div>';
    try {
      const res = await fetch(`/tasks/${taskId}/comments`);
      const data = await res.json();
      renderComments(data.comments || []);
    } catch (err) {
      wrap.innerHTML = '<p class="text-danger small">Failed to load comments.</p>';
    }
  }

  function renderComments(comments) {
    const wrap = document.getElementById('taskModalComments');
    if (!comments.length) {
      wrap.innerHTML = '<p class="text-secondary small">No comments yet. Be the first to comment!</p>';
      return;
    }
    wrap.innerHTML = comments
      .map(
        (c) => `
      <div class="d-flex gap-2 mb-3">
        <img src="${c.author.avatar}" class="avatar-sm" onerror="this.src='/images/default-avatar.png'">
        <div class="flex-grow-1">
          <div class="bg-light-soft p-2 rounded-xl" style="background: var(--gray-100);">
            <div class="d-flex justify-content-between">
              <span class="fw-600 small">${c.author.name}</span>
              <span class="text-secondary" style="font-size:0.7rem;">${new Date(c.createdAt).toLocaleString()}</span>
            </div>
            <div class="small mt-1">${escapeHtml(c.body)}</div>
          </div>
        </div>
      </div>`
      )
      .join('');
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  const commentForm = document.getElementById('taskCommentForm');
  if (commentForm) {
    commentForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const taskId = modalEl.dataset.taskId;
      const input = document.getElementById('taskCommentInput');
      const body = input.value.trim();
      if (!body) return;

      try {
        const res = await fetch(`/tasks/${taskId}/comments`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ body }),
        });
        const data = await res.json();
        if (data.success) {
          input.value = '';
          loadComments(taskId);
          if (window.appSocket) {
            window.appSocket.emit('comment:new', { projectId, comment: data.comment });
          }
        }
      } catch (err) {
        console.error('Comment failed', err);
      }
    });
  }
});
