// Work in calendar days on this phone. Tomorrow can be 23 or 25 hours away.
const dayString = (d) => `${String(d.getFullYear()).padStart(4, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dayAfter = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };

// Each form keeps its own selection and month. Browsing doesn't change the date.
const dayPicker = (form, { from = 0, through, now = () => new Date(), optional = false, onChange }) => {
  const days = form.querySelector('.days'), cal = form.querySelector('.cal');
  // The scrapbook has no earliest day. Give older photos a shortcut by year too.
  const anyYear = from === null;
  days.innerHTML = `<button type="button" data-day="${optional ? '' : 0}">${optional ? 'Anytime' : 'Today'}</button>
    <button type="button" data-day="${anyYear ? -1 : 1}">${anyYear ? 'Yesterday' : 'Tomorrow'}</button>
    <button type="button" class="other" aria-expanded="false" aria-controls="${cal.id}">Another day</button>`;
  const other = days.querySelector('.other');
  const shortcut = (offset, today) => offset === '' ? '' : dayString(dayAfter(today, Number(offset)));
  let day, month, shownOn;
  const showDay = () => {
    const today = now();
    shownOn = dayString(today);
    for (const b of days.querySelectorAll('[data-day]')) {
      b.setAttribute('aria-pressed', String(shortcut(b.dataset.day, today) === day));
    }
    const custom = !days.querySelector('[data-day][aria-pressed=true]');
    other.setAttribute('aria-pressed', String(custom));
    if (!custom) { other.textContent = 'Another day'; return; }
    const date = new Date(day + 'T12:00');
    const format = date.getFullYear() === today.getFullYear()
      ? { weekday: 'short', day: 'numeric', month: 'short' }
      : { day: 'numeric', month: 'short', year: 'numeric' };
    other.textContent = date.toLocaleDateString('en-AU', format);
  };
  const drawMonth = () => {
    const last = new Date(month);
    last.setMonth(month.getMonth() + 1, 0);
    const lead = (month.getDay() + 6) % 7, count = last.getDate();
    const current = now(), today = dayString(current);
    const lo = anyYear ? '0001-01-01' : dayString(dayAfter(current, from));
    const hi = through == null ? '9999-12-31' : dayString(dayAfter(current, through));
    const cells = Array(lead).fill('<span></span>');
    for (let d = 1; d <= count; d++) {
      const date = dayAfter(month, d - 1), key = dayString(date);
      const off = key < lo || key > hi, weekend = date.getDay() % 6 === 0;
      const name = date.toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
      cells.push(`<button type="button" class="d${key === today ? ' today' : ''}${weekend ? ' end' : ''}"
        data-pick="${key}" aria-label="${name}" aria-pressed="${key === day}"${off ? ' disabled' : ''}>${d}</button>`);
    }
    const arrow = (step, label, icon, disabled) =>
      `<button type="button" data-cal="${step}" aria-label="${label}"${disabled ? ' disabled' : ''}>${icon}</button>`;
    cal.innerHTML = `<div class="head">
        ${anyYear ? arrow(-12, 'Year before', '«', month.getFullYear() === 1) : ''}
        ${arrow(-1, 'Month before', '‹', dayString(month) <= lo)}
        <b aria-live="polite">${month.toLocaleDateString('en-AU', { month: 'long', year: 'numeric' })}</b>
        ${arrow(1, 'Month after', '›', dayString(last) >= hi)}
        ${anyYear ? arrow(12, 'Year after', '»', month.getFullYear() === 9999) : ''}
      </div>
      <div class="grid">${['M','T','W','T','F','S','S'].map(w => `<span class="wd" aria-hidden="true">${w}</span>`).join('')}${cells.join('')}</div>`;
  };
  const close = () => {
    cal.hidden = true;
    cal.replaceChildren();
    other.setAttribute('aria-expanded', 'false');
  };
  const set = (date = now()) => {
    day = typeof date === 'string' ? date : dayString(date);
    close();
    showDay();
  };
  // On waking up another day, keep the date and move the shortcut highlight.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden || !shownOn || shownOn === dayString(now())) return;
    showDay();
    if (!cal.hidden) drawMonth();
  });
  days.addEventListener('click', (e) => {
    const b = e.target.closest('[data-day]');
    if (b) {
      set(shortcut(b.dataset.day, now()));
      onChange?.();
    } else if (e.target === other) {
      if (!cal.hidden) { close(); return; }
      // An old letter draft can have a seal date that's already passed.
      const today = now();
      month = !day || (optional && day < dayString(today)) ? today : new Date(day + 'T12:00');
      month.setDate(1);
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
      month.setMonth(month.getMonth() + Number(b.dataset.cal));
      drawMonth();
      cal.querySelector(`[data-cal="${b.dataset.cal}"]`).focus({ preventScroll: true });
    } else if (b.dataset.pick) {
      set(b.dataset.pick);
      onChange?.();
      days.querySelector('[aria-pressed=true]').focus({ preventScroll: true });
    }
  });
  return { set, close, get value() { return day; } };
};
