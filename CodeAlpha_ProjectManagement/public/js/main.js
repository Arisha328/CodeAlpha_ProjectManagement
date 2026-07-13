// public/js/main.js
document.addEventListener('DOMContentLoaded', () => {
  // Initialize all Bootstrap toasts
  document.querySelectorAll('.toast').forEach((el) => new bootstrap.Toast(el).show());

  // Sidebar toggle (mobile)
  const sidebarToggle = document.getElementById('sidebarToggle');
  const sidebar = document.getElementById('appSidebar');
  if (sidebarToggle && sidebar) {
    sidebarToggle.addEventListener('click', () => sidebar.classList.toggle('show'));
    document.addEventListener('click', (e) => {
      if (window.innerWidth < 992 && sidebar.classList.contains('show') && !sidebar.contains(e.target) && e.target !== sidebarToggle) {
        sidebar.classList.remove('show');
      }
    });
  }

  // Theme toggle
  const themeToggle = document.getElementById('themeToggle');
  const themeIcon = document.getElementById('themeIcon');
  const applyIcon = () => {
    const theme = document.documentElement.getAttribute('data-theme');
    if (themeIcon) themeIcon.className = theme === 'dark' ? 'bi bi-sun-fill' : 'bi bi-moon-stars-fill';
  };
  applyIcon();

  if (themeToggle) {
    themeToggle.addEventListener('click', async () => {
      try {
        const res = await fetch('/profile/theme', { method: 'PATCH' });
        const data = await res.json();
        if (data.success) {
          document.documentElement.setAttribute('data-theme', data.theme);
          applyIcon();
        }
      } catch (err) {
        console.error('Theme toggle failed', err);
      }
    });
  }

  // Back to top button
  const backToTop = document.getElementById('backToTop');
  if (backToTop) {
    window.addEventListener('scroll', () => {
      backToTop.classList.toggle('show', window.scrollY > 400);
    });
    backToTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  }

  // Confirm-before-delete for any form with data-confirm
  document.querySelectorAll('form[data-confirm]').forEach((form) => {
    form.addEventListener('submit', (e) => {
      if (!window.confirm(form.getAttribute('data-confirm'))) e.preventDefault();
    });
  });
});

/** Small helper other scripts can use to show a toast dynamically. */
window.showToast = function showToast(message, type = 'success') {
  const container = document.querySelector('.toast-container');
  if (!container) return;
  const wrapper = document.createElement('div');
  wrapper.innerHTML = `
    <div class="toast align-items-center text-bg-${type} border-0 show rounded-xl mb-2" role="alert">
      <div class="d-flex">
        <div class="toast-body">${message}</div>
        <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>
      </div>
    </div>`;
  const toastEl = wrapper.firstElementChild;
  container.appendChild(toastEl);
  new bootstrap.Toast(toastEl, { delay: 4000 }).show();
  toastEl.addEventListener('hidden.bs.toast', () => toastEl.remove());
};
