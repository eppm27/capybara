// Work in calendar days on this phone. Tomorrow can be 23 or 25 hours away.
const dayString = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dayAfter = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };

// Each form keeps its own selection and month. Browsing doesn't change the date.
const dayPicker = (form, { from = 0, through, onChange }) => {
  const days = form.querySelector('.days'), cal = form.querySelector('.cal');
  days.innerHTML = `<button type="button" data-day="0">Today</button>
    <button type="button" data-day="1">Tomorrow</button>
    <button type="button" class="other" aria-expanded="false" aria-controls="${cal.id}">Another day</button>`;
  const other = days.querySelector('.other');
  let day, month;
  const showDay = () => {
    const now = new Date();
    for (const b of days.querySelectorAll('[data-day]')) {
      b.setAttribute('aria-pressed', String(dayString(dayAfter(now, Number(b.dataset.day))) === day));
    }
    const custom = !days.querySelector('[data-day][aria-pressed=true]');
    other.setAttribute('aria-pressed', String(custom));
    const date = new Date(day + 'T12:00');
    const format = date.getFullYear() === now.getFullYear()
      ? { weekday: 'short', day: 'numeric', month: 'short' }
      : { day: 'numeric', month: 'short', year: 'numeric' };
    other.textContent = custom ? date.toLocaleDateString('en-AU', format) : 'Another day';
  };
  const drawMonth = () => {
    const y = month.getFullYear(), m = month.getMonth();
    const lead = (month.getDay() + 6) % 7, count = new Date(y, m + 1, 0).getDate();
    const now = new Date(), today = dayString(now);
    const lo = dayString(dayAfter(now, from)), hi = dayString(dayAfter(now, through));
    const cells = Array(lead).fill('<span></span>');
    for (let d = 1; d <= count; d++) {
      const date = new Date(y, m, d), key = dayString(date);
      const off = key < lo || key > hi, weekend = date.getDay() % 6 === 0;
      const name = date.toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
      cells.push(`<button type="button" class="d${key === today ? ' today' : ''}${weekend ? ' end' : ''}"
        data-pick="${key}" aria-label="${name}" aria-pressed="${key === day}"${off ? ' disabled' : ''}>${d}</button>`);
    }
    cal.innerHTML = `<div class="head">
        <button type="button" data-cal="-1" aria-label="Month before"${dayString(month) <= lo ? ' disabled' : ''}>‹</button>
        <b aria-live="polite">${month.toLocaleDateString('en-AU', { month: 'long', year: 'numeric' })}</b>
        <button type="button" data-cal="1" aria-label="Month after"${dayString(new Date(y, m, count)) >= hi ? ' disabled' : ''}>›</button>
      </div>
      <div class="grid">${['M','T','W','T','F','S','S'].map(w => `<span class="wd" aria-hidden="true">${w}</span>`).join('')}${cells.join('')}</div>`;
  };
  const close = () => {
    cal.hidden = true;
    cal.replaceChildren();
    other.setAttribute('aria-expanded', 'false');
  };
  const set = (date = new Date()) => {
    day = dayString(date);
    close();
    showDay();
  };
  days.addEventListener('click', (e) => {
    const b = e.target.closest('[data-day]');
    if (b) {
      set(dayAfter(new Date(), Number(b.dataset.day)));
      onChange?.();
    } else if (e.target === other) {
      if (!cal.hidden) { close(); return; }
      const picked = new Date(day + 'T12:00');
      month = new Date(picked.getFullYear(), picked.getMonth(), 1);
      drawMonth();
      cal.hidden = false;
      other.setAttribute('aria-expanded', 'true');
      cal.scrollIntoView({ block: 'nearest' });
    }
  });
  cal.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    if (b.dataset.cal) {
      month = new Date(month.getFullYear(), month.getMonth() + Number(b.dataset.cal), 1);
      drawMonth();
      cal.querySelector(`[data-cal="${b.dataset.cal}"]`).focus({ preventScroll: true });
    } else if (b.dataset.pick) {
      set(new Date(b.dataset.pick + 'T12:00'));
      onChange?.();
      days.querySelector('[aria-pressed=true]').focus({ preventScroll: true });
    }
  });
  return { set, close, get value() { return day; } };
};
