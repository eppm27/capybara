const ourPlans = (() => {
  const { list, form, edit, open, status, busy, add } = journalList('plans');
  const line = journalCard('plans', 'Our plans', open);
  const remove = document.getElementById('plan-remove');
  const fields = form.elements;
  const maxDays = 3660; // Same window as api/_features/plans.js.
  const planDate = dayPicker(form, { through: maxDays, onChange: () => { status.textContent = ''; } });
  const clockTime = d => String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  let plans = [], editing = null, originalTime, sure = false;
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
    originalTime = new Date(p?.at ?? Math.floor(Date.now() / 60000) * 60000 + 36e5);
    planDate.set(originalTime);
    fields.time.value = clockTime(originalTime);
    edit(true);
  };
  const save = async (deleting) => {
    const title = fields.title.value.trim();
    // Keep the exact instant when editing a plan in the hour repeated as the clocks go back.
    const sameTime = dayString(originalTime) === planDate.value && clockTime(originalTime) === fields.time.value;
    const date = sameTime ? originalTime : new Date(planDate.value + 'T' + fields.time.value);
    const at = date.getTime();
    if (!deleting) {
      if (!title || !(at > Date.now())) { status.textContent = 'Pick a name and a time ahead'; return; }
      // A time skipped when the clocks go forward would silently move the plan an hour.
      if (clockTime(date) !== fields.time.value || dayString(date) !== planDate.value) {
        status.textContent = 'The clocks skip that time. Pick another one';
        return;
      }
      if (at > Date.now() + maxDays * 864e5) { status.textContent = 'Pick a time a little sooner'; return; }
    }
    planDate.close();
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
  fields.time.oninput = () => { status.textContent = ''; };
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
