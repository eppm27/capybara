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
