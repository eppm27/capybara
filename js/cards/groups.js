// A card's hidden attribute belongs to its feature (a flight may end). Keep the
// phone's choices separate, even when fresh data replaces the contents.
const cardGroups = (() => {
  const panel = document.getElementById('preferences');
  const groups = document.querySelector('.groups');
  const stacks = [...groups.querySelectorAll('.stack')];
  const refresh = () => {
    for (const stack of stacks) {
      stack.parentElement.hidden = !stack.querySelector(':scope > :not([hidden], .tucked)');
    }
    groups.querySelector('.no-cards').hidden = stacks.some((s) => !s.parentElement.hidden);
  };
  const setOpen = (stack, open) => {
    stack.hidden = !open;
    stack.previousElementSibling.querySelector('button').setAttribute('aria-expanded', String(open));
  };
  const watch = new MutationObserver(refresh);
  for (const stack of stacks) {
    setOpen(stack, saved.get('fold.' + stack.id) !== '1');
    stack.previousElementSibling.querySelector('button').addEventListener('click', () => {
      setOpen(stack, stack.hidden);
      saved.set('fold.' + stack.id, stack.hidden ? '1' : null);
    });
    for (const card of stack.children) watch.observe(card, { attributeFilter: ['hidden'] });
  }
  for (const input of panel.querySelectorAll('fieldset input')) {
    const card = document.getElementById(input.value);
    const key = 'hide.' + card.id;
    input.checked = saved.get(key) !== '1';
    card.classList.toggle('tucked', !input.checked);
    input.addEventListener('change', () => {
      saved.set(key, input.checked ? null : '1');
      card.classList.toggle('tucked', !input.checked);
      refresh();
    });
  }
  document.getElementById('customise').addEventListener('click', () => {
    // End a temporary reveal when returning to the phone's saved choices.
    for (const input of panel.querySelectorAll('fieldset input')) {
      document.getElementById(input.value).classList.toggle('tucked', !input.checked);
    }
    refresh();
    openPanel(panel);
  });
  panel.addEventListener('click', (e) => { if (e.target === panel) panel.close(); });
  refresh();
  return {
    // A deliberate notification tap can show a trip until the next reload.
    reveal(card) {
      if (card.hidden) return;
      card.classList.remove('tucked');
      setOpen(card.parentElement, true);
      refresh();
      card.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
    },
  };
})();

// Little illustrations alongside the tulip, capsule machine and Keepsakes clock.
const JOURNAL_ICONS = {
  plans: `
    <rect x="2" y="4" width="20" height="18" rx="4" fill="#aa90d9"/>
    <rect x="2" y="3" width="20" height="17.5" rx="4" fill="#c8aff4"/>
    <path d="M3.6 9h16.8v8.4a2 2 0 0 1-2 2H5.6a2 2 0 0 1-2-2z" fill="#fff8ef"/>
    <path d="M7.5 2v4m9-4v4" stroke="#8465b1" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M12 18c-1.4-1-4-2.8-4-4.9a2.2 2.2 0 0 1 4-1.3 2.2 2.2 0 0 1 4 1.3c0 2.1-2.6 3.9-4 4.9" fill="#f58daf"/>`,
  letters: `
    <g transform="rotate(-8 12 12)">
      <rect x="1.5" y="5" width="21" height="15.5" rx="3" fill="#e989a9"/>
      <rect x="1.5" y="4" width="21" height="15" rx="3" fill="#ffb7ce"/>
      <path d="m2.4 18 8.1-6.3a2.5 2.5 0 0 1 3 0l8.1 6.3q-.8 1-2.1 1h-15q-1.3 0-2.1-1" fill="#ffd8e1"/>
      <path d="m2 6.4 8.3 7a2.7 2.7 0 0 0 3.4 0l8.3-7" fill="#fff4e9" stroke="#ed96b1" stroke-width="1.3"/>
      <path d="M2 5.8A3 3 0 0 1 4.5 4h15A3 3 0 0 1 22 5.8l-10 7.6Z" fill="#fff4e9"/>
      <path d="M12 16.3c-1.5-1.1-4-2.8-4-4.9a2.2 2.2 0 0 1 4-1.3 2.2 2.2 0 0 1 4 1.3c0 2.1-2.5 3.8-4 4.9" fill="#ea638f"/>
    </g>`,
  garden: `
    <path d="M12 16q.5-4-1-9" fill="none" stroke="#539e78" stroke-width="2"/>
    <path d="M11.8 15C6 15 3 11 3 7.5 8 7.6 11 10 11.8 15" fill="#83cba1"/>
    <path d="M12 15c.7-6.3 5.1-9 9.2-9C21 11.2 18 15 12 15" fill="#60b58c"/>
    <g fill="#ffcb64">
      <circle cx="10.6" cy="3.1" r="2.4"/><circle cx="7.7" cy="5.4" r="2.4"/>
      <circle cx="13.5" cy="5.4" r="2.4"/><circle cx="8.8" cy="8.6" r="2.4"/><circle cx="12.4" cy="8.6" r="2.4"/>
    </g>
    <circle cx="10.6" cy="6" r="2.1" fill="#fff8dc"/>
    <path d="M5.5 15h13l-1.2 5.8a2 2 0 0 1-2 1.5H8.7a2 2 0 0 1-2-1.5Z" fill="#e48f79"/>
    <path d="M6 16.5h10.5L15.3 22H9a2 2 0 0 1-2-1.5Z" fill="#f6ae91"/>
    <rect x="4" y="13.5" width="16" height="3.5" rx="1.6" fill="#ffc5a2"/>`,
};

// Keep each card's button in place while its detail changes.
const journalCard = (id, title, open) => {
  const card = document.getElementById(id + '-card');
  const icon = `<svg class="mini" aria-hidden="true" viewBox="0 0 24 24">
    <ellipse cx="12" cy="22.5" rx="7" ry="1" fill="#341a391f"/>${JOURNAL_ICONS[id]}
  </svg>`;
  card.innerHTML = `<article class="card brief journal-card"><button type="button" class="strip" aria-haspopup="dialog">${icon}<span class="title">${title}</span><span class="detail"></span><span class="side chev" aria-hidden="true">›</span></button></article>`;
  card.querySelector('button').addEventListener('click', open);
  const detail = card.querySelector('.detail');
  return (text) => {
    if (card.hidden !== !paired()) card.hidden = !paired();
    if (detail.textContent !== text) detail.textContent = text;
  };
};

// Both lists have a small form. Inbox updates only replace the list, never a draft.
const journalList = (id) => {
  const box = document.getElementById(id);
  const list = box.querySelector('.entries'), form = box.querySelector('form');
  const actions = box.querySelector('[data-actions]'), status = box.querySelector('[role=status]');
  const folders = box.querySelector('.letter-folders');
  const edit = (writing) => {
    form.hidden = !writing;
    list.hidden = actions.hidden = writing;
    if (folders) folders.hidden = writing;
    status.textContent = '';
    box.scrollTop = 0;
  };
  const busy = (value) => {
    for (const b of form.elements) b.disabled = value;
  };
  actions.querySelector('[data-close]').onclick = () => box.close();
  form.querySelector('[data-cancel]').onclick = () => edit(false);
  const open = () => {
    if (!paired()) { openPair(); return; }
    if (!box.open) { edit(false); openPanel(box); }
  };
  return { box, list, form, status, edit, busy, open, add: actions.querySelector('[data-add]') };
};
