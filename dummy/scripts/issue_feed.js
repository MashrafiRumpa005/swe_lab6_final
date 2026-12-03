// Sidebar toggle logic (for tablet/mobile if you add toggle buttons)
  const overlay = document.createElement('div');
  overlay.style.cssText = 'display:none;position:fixed;inset:0;background:rgba(0,0,0,0.4);z-index:20';
  document.body.appendChild(overlay);

  function closeSidebars() {
    document.getElementById('leftSidebar').style.display  = '';
    document.getElementById('rightSidebar').style.display = '';
    overlay.style.display = 'none';
  }
  overlay.addEventListener('click', closeSidebars);

  // Filter item active state
  document.querySelectorAll('.filter-item').forEach(item => {
    item.addEventListener('click', function() {
      const siblings = this.parentElement.querySelectorAll('.filter-item');
      const input = this.querySelector('input');
      if (input && input.type === 'radio') {
        siblings.forEach(s => s.classList.remove('active'));
        this.classList.add('active');
      }
    });
  });

  // Mark notification as read on click
  document.querySelectorAll('.notif-item.unread').forEach(item => {
    item.addEventListener('click', function() {
      this.classList.remove('unread');
      const dot = this.querySelector('.unread-dot');
      if (dot) dot.remove();
      const badge = document.querySelector('.rs-section-title span[style*="background:var(--blue-600)"]');
      if (badge) {
        let count = parseInt(badge.textContent) - 1;
        if (count <= 0) badge.remove(); else badge.textContent = count;
      }
    });
  });
