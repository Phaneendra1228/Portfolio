// Presentation and keyboard behavior shared by the portfolio editors.
(() => {
  const dashboard = document.querySelector('#admin-dashboard-modal');
  const icons = {
    projects:'M3 5h7l2 3h9v12H3z',
    profile:'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0M4 21a8 8 0 0 1 16 0',
    education:'M2 9l10-5 10 5-10 5zM6 11v6q6 5 12 0v-6M22 9v7',
    certs:'M19 9a7 7 0 1 1-14 0 7 7 0 1 1 14 0M7 14l-2 8 7-3 7 3-2-8',
    blog:'M5 3h14v18H5zM9 8h6m-6 4h6m-6 4h4',
    resume:'M5 3h10l4 4v14H5zM12 9v8m-3-3 3 3 3-3',
    messages:'M2 5h20v14H2zM2 5l10 8L22 5',
    analytics:'M3 3v18h18M8 16v-4m5 4V6m5 10V9'
  };
  const tabs = [...dashboard.querySelectorAll('.tab-btn')];
  const select = document.createElement('select');
  select.className = 'admin-section-select';
  select.setAttribute('aria-label','Portfolio section');
  dashboard.querySelector('.admin-tabs').after(select);
  for (const tab of tabs) {
    const id = tab.dataset.tab;
    select.add(new Option(tab.textContent.trim(),id));
    tab.setAttribute('aria-controls', id);
    tab.insertAdjacentHTML('afterbegin', '<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" viewBox="0 0 24 24"><path d="'+(icons[id.slice(4)]||tab.dataset.icon)+'"/></svg>');
    tab.addEventListener('click', () => {
      select.value = id;
      document.getElementById(id).scrollTop = 0;
      tabs.forEach(button => button.setAttribute('aria-pressed',String(tab === button)));
    });
    tab.setAttribute('aria-pressed',String(tab.classList.contains('active')));
  }
  select.onchange = () => tabs.find(tab => tab.dataset.tab === select.value).click();

  const dialogs = [...document.querySelectorAll('.admin-modal')];
  const active = () => dialogs.filter(el => el.classList.contains('active')).pop();
  const focusable = el => [...el.querySelectorAll('button,input,textarea,select,a[href]')]
    .filter(control => !control.disabled && control.type !== 'hidden' && control.getClientRects().length);
  let previous;
  document.addEventListener('click', event => {
    const trigger = event.target.closest('#admin-float-btn,#menu-admin-btn');
    if (trigger) previous = trigger;
  }, true);
  for (const dialog of dialogs) {
    const title = dialog.querySelector('.admin-modal-header h3');
    if (!title.id) title.id = dialog.id + '-title';
    dialog.setAttribute('aria-labelledby',title.id);
    dialog.querySelectorAll('.form-group > label').forEach(label => {
      const field = label.parentElement.querySelector('input,textarea,select');
      if (field?.id && !label.htmlFor) label.htmlFor = field.id;
    });
    let certificateScroll;
    new MutationObserver(() => {
      const current = active();
      if (dialog.classList.contains('active')) {
        if (dialog.id === 'cert-form-modal') {
          certificateScroll = document.getElementById('tab-certs').scrollTop;
        }
        if (!previous && !dialog.contains(document.activeElement)) previous = document.activeElement;
        requestAnimationFrame(() => {
          if (current !== active() || current !== dialog) return;
          const field = current.querySelector('input:not([type=hidden]),textarea');
          const start = current === dashboard ? (select.offsetWidth ? select : dashboard.querySelector('.tab-btn.active')) : field;
          (start || current.querySelector('.close-modal')).focus({preventScroll:true});
        });
      } else if (current) {
        let target = current.querySelector('.tab-content.active .admin-btn-sm');
        if (current === dashboard && dialog.id === 'cert-form-modal') {
          // Saving replaces the list, so find the new button after the render.
          const index = document.getElementById('cert-edit-index').value;
          if (index !== '') target = dashboard.querySelectorAll('#admin-certs-list .btn-edit')[index] || target;
          document.getElementById('tab-certs').scrollTop = certificateScroll ?? 0;
        }
        (target || current.querySelector('.close-modal')).focus({preventScroll:true});
      } else {
        (previous || document.querySelector('#admin-float-btn'))?.focus({preventScroll:true});
        previous = null;
      }
    }).observe(dialog,{attributes:true,attributeFilter:['class']});
  }
  document.addEventListener('keydown',event => {
    const current = active();
    if (!current || document.querySelector('dialog[open]')) return;
    if (event.key === 'Escape') current.querySelector('.close-modal').click();
    if (event.key !== 'Tab') return;
    const items = focusable(current);
    const first = items[0], last = items[items.length-1];
    if (!current.contains(document.activeElement) || document.activeElement === (event.shiftKey ? first : last)) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    }
  });
})();
