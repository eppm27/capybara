const ourPlans = (() => {
  const { list, form, edit, open, status, busy, add } = journalList('plans');
  const line = journalCard('plans', 'Our plans', open);
  const remove = document.getElementById('plan-remove');
  const fields = form.elements;
  let plans = [], editing = null, sure = false;
  let attempt;
  const countdown = (at) => {
    const minutes = Math.ceil((at - Date.now()) / 60000);
    if (minutes <= 0) return 'Now';
    if (minutes < 60) return 'In ' + minutes + ' min';
    if (minutes < 1440) return 'In ' + Math.floor(minutes / 60) + 'h ' + minutes % 60 + 'm';
    const days = Math.floor(minutes / 1440);
    return 'In ' + days + (days === 1 ? ' day' : ' days');
  };
  const render = () => {
    const next = plans.filter((p) => p.at > Date.now() - 3600e3);
    line(next.length ? countdown(next[0].at) + ' · ' + next[0].title : 'Something to look forward to');
    list.innerHTML = next.map((p) => {
      const when = new Date(p.at).toLocaleString('en-AU', { dateStyle: 'medium', timeStyle: 'short' });
      return `<button type="button" data-id="${esc(p.id)}">${esc(p.title)}<small>${when} · ${countdown(p.at)}</small>${p.place ? '<small>' + esc(p.place) + '</small>' : ''}</button>`;
    }).join('') || '<p>When shall we see each other?</p>';
  };
  const take = (items) => { plans = items; render(); };
  const start = (p) => {
    editing = p?.id;
    attempt = null;
    sure = false;
    remove.hidden = !p;
    remove.textContent = 'Remove plan';
    fields.title.value = p?.title || '';
    fields.place.value = p?.place || '';
    const d = new Date(p?.at || Date.now() + 36e5);
    fields.at.value = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    edit(true);
  };
  const save = async (deleting) => {
    const title = fields.title.value.trim(), at = new Date(fields.at.value).getTime();
    if (!deleting && (!title || !(at > Date.now()))) { status.textContent = 'Pick a name and a time ahead'; return; }
    busy(true);
    try {
      const values = { id: editing, title, at, place: fields.place.value, remove: deleting };
      const signature = JSON.stringify(values);
      if (signature !== attempt?.signature) attempt = { signature, id: noteId() };
      const result = await api('plan', { ...values, requestId: attempt.id });
      take(result.plans);
      edit(false);
    } catch (e) {
      status.textContent = e.reason === 'gone' ? 'This plan has gone' : e.reason === 'full' ? 'There are 50 plans already' : 'Couldn’t save that plan. Try again';
    } finally { busy(false); }
  };
  form.onsubmit = (e) => { e.preventDefault(); save(false); };
  remove.onclick = () => {
    if (sure) save(true);
    else { sure = true; remove.textContent = 'Tap again to remove for both'; }
  };
  add.onclick = () => start();
  list.onclick = (e) => {
    const item = e.target.closest('[data-id]');
    if (item) start(plans.find((p) => p.id === item.dataset.id));
  };
  setInterval(() => { if (!document.hidden) render(); }, 30000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) render(); });
  render();
  return { take, open };
})();
