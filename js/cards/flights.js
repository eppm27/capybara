// ---------- Flights ----------
// Adding one: its number and the day it leaves. The server looks it up, both phones show it, and
// the other one hears.
const flyDialog = document.getElementById('fly'), flyForm = document.getElementById('fly-form');
const flyNumber = document.getElementById('fly-number');
const flyCal = document.getElementById('fly-cal'), flyOther = flyForm.querySelector('.other');
const flyNote = document.getElementById('fly-note'), flyGo = document.getElementById('fly-go');
const flyNow = document.getElementById('fly-now');
document.getElementById('fly-art').innerHTML = PLANE_ICON;
// The line under the days: who'll know, until something needs saying instead.
const flyHint = () => {
  const other = me === 'Jonny' ? 'Ellis' : 'Jonny';
  flyNote.classList.remove('bad');
  flyNote.textContent = `${other} hears when you take off and land`;
};
const localDay = (k = 0) => { const d = new Date(Date.now() + k * 864e5); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
let flyDay = localDay();
const showFlyDay = () => {
  for (const b of flyForm.querySelectorAll('[data-day]')) b.setAttribute('aria-checked', String(localDay(Number(b.dataset.day)) === flyDay));
  const other = ![localDay(), localDay(1)].includes(flyDay);
  flyOther.classList.toggle('on', other);
  flyOther.textContent = other ? new Date(`${flyDay}T12:00`).toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short' }) : 'Another day';
};
// The calendar: a month at a time, Monday first, from yesterday to about ten months ahead. Today has
// a ring, the day picked is filled in, and picking one folds it away again.
const keyOf = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
let calMonth = new Date();
const drawCal = () => {
  const y = calMonth.getFullYear(), m = calMonth.getMonth();
  const lead = (new Date(y, m, 1).getDay() + 6) % 7, count = new Date(y, m + 1, 0).getDate();
  const lo = localDay(-1), hi = localDay(320), today = localDay();
  const cells = [];
  for (let i = 0; i < lead; i++) cells.push('<span></span>');
  for (let d = 1; d <= count; d++) {
    const at = new Date(y, m, d), k = keyOf(at), off = k < lo || k > hi, wk = at.getDay() % 6 === 0;
    const name = at.toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'long' });
    cells.push(`<button type="button" class="d${k === today ? ' today' : ''}${wk ? ' end' : ''}" data-pick="${k}" aria-label="${name}" aria-pressed="${k === flyDay}"${off ? ' disabled' : ''}>${d}</button>`);
  }
  const first = keyOf(new Date(y, m, 1)), last = keyOf(new Date(y, m, count));
  flyCal.innerHTML = `<div class="head">
        <button type="button" data-cal="-1" aria-label="Month before"${first <= lo ? ' disabled' : ''}>\u2039</button>
        <b>${calMonth.toLocaleDateString('en-AU', { month: 'long', year: 'numeric' })}</b>
        <button type="button" data-cal="1" aria-label="Month after"${last >= hi ? ' disabled' : ''}>\u203a</button>
      </div>
      <div class="grid">${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((w) => `<span class="wd" aria-hidden="true">${w}</span>`).join('')}${cells.join('')}</div>`;
};
const showCal = (open) => {
  flyCal.hidden = !open;
  flyOther.setAttribute('aria-expanded', String(open));
  if (!open) return;
  const at = new Date(`${flyDay}T12:00`);
  calMonth = new Date(at.getFullYear(), at.getMonth(), 1);
  drawCal();
};
const openFly = () => {
  if (!paired()) { openPair(); return; }
  if (flyDialog.open) return;
  flyDay = localDay(); flyGo.disabled = false; flyHint();
  showCal(false); showFlyDay(); hideLegs();
  // Already on some: say which, as this one is added to them.
  const on = travel.flights(me).filter(flyShowing);
  flyNow.hidden = !on.length;
  const nums = on.map((f) => `<b>${esc(f.number)}</b>`);
  if (on.length === 1) flyNow.innerHTML = `You\u2019re on ${nums[0]} to ${esc(on[0].to.city || on[0].to.iata || '?')}.`;
  else if (on.length) flyNow.innerHTML = `You\u2019re on ${nums.slice(0, -1).join(', ')} and ${nums[nums.length - 1]}.`;
  document.getElementById('fly-title').textContent = on.length ? 'Another flight?' : 'Flying somewhere?';
  // The keyboard waits for a tap on the box: popping it up as the box opens makes an Android
  // phone squash the whole page under it while the box is still settling.
  openPanel(flyDialog);
};
flyForm.addEventListener('click', (e) => {
  const b = e.target.closest('[data-day]'), pick = e.target.closest('[data-pick]'), step = e.target.closest('[data-cal]');
  if (b) { flyDay = localDay(Number(b.dataset.day)); showCal(false); showFlyDay(); }
  if ((b || pick) && !flyLegs.hidden) { hideLegs(); flyHint(); }
  else if (e.target.closest('.other')) showCal(flyCal.hidden);
  else if (step) { calMonth = new Date(calMonth.getFullYear(), calMonth.getMonth() + Number(step.dataset.cal), 1); drawCal(); }
  else if (pick) { flyDay = pick.dataset.pick; showCal(false); showFlyDay(); }
});
document.getElementById('fly-later').addEventListener('click', () => flyDialog.close());
flyDialog.addEventListener('click', (e) => { if (e.target === flyDialog) flyDialog.close(); });
// One number can fly several legs in a day (Sydney to Singapore, then on to London). Then the
// server doesn't guess: it sends them all, and the one tapped is added. Each leaves at its own
// airport's time, as the boarding pass says it.
const flyLegs = document.getElementById('fly-legs');
// While choosing, the Add button steps aside: pressing it would only look the number up again.
const hideLegs = () => { flyLegs.hidden = true; flyLegs.replaceChildren(); flyGo.hidden = false; };
const legClock = (ms, tz, withDay) => {
  try {
    const time = new Date(ms).toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit', timeZone: tz || undefined }).replace(/\s+/g, '').toLowerCase();
    return withDay ? `${new Date(ms).toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short', timeZone: tz || undefined })}, ${time}` : time;
  } catch { return flyClock(ms, withDay); }
};
const legDay = (l) => { try { return new Date(l.dep).toLocaleDateString('en-AU', { timeZone: l.from.tz || undefined }); } catch { return ''; } };
const showLegs = (number, legs) => {
  // When they don't all leave the same day, each says which day.
  const days = new Set(legs.map(legDay)).size > 1;
  flyNote.classList.remove('bad');
  flyNote.textContent = `${number.replace(/^([A-Z0-9]{2})/, '$1 ')} flies ${legs.length === 2 ? 'two' : legs.length} legs that day. Which one?`;
  flyLegs.innerHTML = legs.map((l) => `<button type="button" data-leg="${esc(l.key)}">
        <span>${esc(l.from.city || l.from.iata || '?')} \u2192 ${esc(l.to.city || l.to.iata || '?')}
        <small>leaves ${legClock(l.dep, l.from.tz, days)}${l.from.city ? ` ${esc(l.from.city)} time` : ''}${l.phase === 'landed' ? ' \u00b7 landed' : l.phase === 'cancelled' ? ' \u00b7 cancelled' : ''}</small></span><i aria-hidden="true">\u203a</i>
      </button>`).join('');
  flyLegs.hidden = false; flyGo.hidden = true;
};
flyLegs.addEventListener('click', (e) => { const b = e.target.closest('[data-leg]'); if (b) addFlight(b.dataset.leg); });
flyNumber.addEventListener('input', () => { if (!flyLegs.hidden) { hideLegs(); flyHint(); } });
const addFlight = async (leg) => {
  const number = flyNumber.value.toUpperCase().replace(/[\s-]+/g, '');
  if (!/^[A-Z0-9]{2}\d{1,4}[A-Z]?$/.test(number)) {
    flyNote.textContent = 'A flight number looks like QF 431'; flyNote.classList.add('bad');
    flyDialog.classList.remove('shake'); void flyDialog.offsetWidth; flyDialog.classList.add('shake');
    flyNumber.focus();
    return;
  }
  flyGo.disabled = true; for (const b of flyLegs.querySelectorAll('button')) b.disabled = true;
  flyNote.classList.remove('bad'); flyNote.textContent = 'Looking it up\u2026';
  try {
    const data = await api('flight', { number, date: flyDay, ...(leg ? { leg } : {}) });
    travel.setFlights(data.flights || [...travel.flights(me), data.flight]);
    flyDialog.close(); flyNumber.value = ''; hideLegs();
    // A little cheer from your capybara.
    const c = capyNamed(me);
    if (c) for (let i = 0; i < 8; i++) hearts.push({ ...viewAt(c, rand(-16, 16), -6), vx: rand(-16, 16), age: -i * 0.12 });
  } catch (err) {
    if (err.reason === 'pick' && Array.isArray(err.data?.legs)) { showLegs(number, err.data.legs); return; }
    hideLegs();
    flyNote.classList.add('bad');
    flyNote.textContent = {
      'not-found': 'Couldn\u2019t find that flight on that day', number: 'A flight number looks like QF 431', date: 'Pick a day within the year',
      'no-key': 'Flights need setting up in Vercel first', key: 'The flight service didn\u2019t take the key', month: 'That\u2019s all the flight lookups for this month',
      offline: 'No signal right now', wait: 'One moment\u2026', full: 'That\u2019s 3 flights already. Remove one from its card first',
    }[err.reason] || 'Couldn\u2019t look that up, try again';
  } finally { flyGo.disabled = false; for (const b of flyLegs.querySelectorAll('button')) b.disabled = false; }
};
flyForm.addEventListener('submit', (e) => { e.preventDefault(); addFlight(null); });
const takeFlightOff = async (id) => {
  try {
    const data = await api('flight', { number: null, id });
    travel.setFlights(data.flights || travel.flights(me).filter((f) => flightKey(f) !== id));
    setFlightOpen(id, false);
  }
  catch { /* stays as it was; the next look at the inbox says how it is */ }
};
// A card like the trips': who, the flight, where to and when it lands, how far along (a little plane
// riding the bar), and, opened up, the terminals, gates and baggage belt. Yours can be taken off.
const flyOpen = (() => {
  try { return new Set(JSON.parse(saved.get('flights.open') || '[]')); } catch { return new Set(); }
})();
const setFlightOpen = (id, open) => {
  // Keep only current flight ids, even after a trip drops off the board.
  const active = [...travel.flights('Jonny'), ...travel.flights('Ellis')].map(flightKey);
  for (const key of flyOpen) if (!active.includes(key)) flyOpen.delete(key);
  if (open) flyOpen.add(id); else flyOpen.delete(id);
  saved.set('flights.open', JSON.stringify([...flyOpen]));
};
const flyCard = (name, f, mine) => {
  const now = Date.now(), c = capyNamed(name), colour = c ? c.tag : 'var(--pink)', ink = c ? c.tagInk : 'var(--pink-ink)';
  const late = Math.round((f.arr.at - f.arr.sched) / 60e3), depLate = Math.round((f.dep.at - f.dep.sched) / 60e3);
  const done = f.phase === 'landed' ? 100 : f.phase === 'flying' ? clamp(((now - f.dep.at) / Math.max(1, f.arr.at - f.dep.at)) * 100, 2, 98) : 0;
  const right = f.phase === 'cancelled' ? '<span class="late">Cancelled</span>'
    : f.phase === 'diverted' ? '<span class="late">Diverted</span>'
    : f.phase === 'landed' ? `landed<i class="here" style="background:${colour}"></i>`
    : f.phase === 'flying' ? `${stayLeft(f.arr.at - now)} left`
    : f.phase === 'boarding' ? 'boarding'
    : f.dep.at - now < 60 * 60e3 ? `in ${Math.max(1, minsUntil(f.dep.at))} min` : flyClock(f.dep.at);
  const open = flyOpen.has(flightKey(f));
  const place = (p) => esc(p.city || p.iata || '?');
  const where = (m) => [m.terminal ? `T${esc(m.terminal.replace(/^T/i, ''))}` : '', m.gate ? `gate ${esc(m.gate)}` : ''].filter(Boolean).join(' · ');
  const sub = open ? `<div class="sub fly">
        <p><b>${place(f.from)}</b> ${f.phase === 'soon' || f.phase === 'boarding' ? 'leaves' : 'left'} ${flyClock(f.dep.at)}${depLate >= 10 ? ` <span class="late">${depLate} min late</span>` : ''}${where(f.dep) ? ` · ${where(f.dep)}` : ''}</p>
        <p><b>${place(f.to)}</b> ${f.phase === 'landed' ? 'landed' : 'lands'} ${flyClock(f.arr.at)}${late >= 10 ? ` <span class="late">${late} min late</span>` : late <= -10 ? ` <span class="ontime">${-late} min early</span>` : ''}${where(f.arr) ? ` · ${where(f.arr)}` : ''}${f.arr.belt ? ` · belt ${esc(f.arr.belt)}` : ''}</p>
        <p class="end">${f.airline ? `${esc(f.airline)} · ` : ''}<small>via AeroDataBox</small>${mine ? `<button type="button" class="more" data-fly-off="${esc(flightKey(f))}">Remove</button>` : ''}</p>
      </div>` : '';
  return `<article class="card brief onway flying">
      <button type="button" class="strip" data-fly-card="${esc(flightKey(f))}" aria-expanded="${open}">
        ${capyFace(name)}<span class="title">${mine ? 'You' : esc(name)}</span>
        <span class="line" style="background:${colour};color:${ink}">${esc(f.number)}</span>
        <span class="detail">→ ${place(f.to)}</span><span class="side">${right}</span>
      </button>
      <div class="bar plane"><i style="width:${done.toFixed(1)}%;background:${colour}"></i><span style="left:${done.toFixed(1)}%;color:${ink}">${PLANE_ICON}</span></div>
      ${sub}
    </article>`;
};
// Shown from when it's added until an hour after it lands (or two after a cancelled one would have left).
const flyShowing = (f) => f && f.dep && f.arr && Date.now() < (f.phase === 'cancelled' ? f.dep.sched + 2 * 3600e3 : Math.max(f.arr.at, f.arr.sched) + 60 * 60e3);
// Flights appear just above the weather.
const flightsBox = document.getElementById('flights');
let flightsShown = '';
const renderFlights = () => {
  if (!flightsBox) return;
  const other = me === 'Jonny' ? 'Ellis' : me === 'Ellis' ? 'Jonny' : null;
  const html = !paired() ? '' : [
    ...(other ? travel.flights(other).filter(flyShowing).map((f) => flyCard(other, f, false)) : []),
    ...(me ? travel.flights(me).filter(flyShowing).map((f) => flyCard(me, f, true)) : []),
  ].join('');
  if (html === flightsShown) return;
  flightsShown = html; flightsBox.innerHTML = html; flightsBox.hidden = !html;
};
flightsBox?.addEventListener('click', (e) => {
  const off = e.target.closest('[data-fly-off]');
  if (off) { takeFlightOff(off.dataset.flyOff); return; }
  const fc = e.target.closest('[data-fly-card]');
  if (fc) { setFlightOpen(fc.dataset.flyCard, !flyOpen.has(fc.dataset.flyCard)); renderFlights(); }
});

// ---------- The suitcase on the rocks, which opens the flight box ----------
// A pastel suitcase with a strap, a handle and a couple of travel stickers; while one of you is
// flying, its luggage tag in your colour gives a little flutter.
flyDialog.addEventListener('close', () => rockTaps.bump(SUITCASE, now()));
const drawSuitcase = (t) => {
  const { x, y } = SUITCASE;
  const up = ['Jonny', 'Ellis'].find((n) => airborne(n)), tagCol = up ? capyNamed(up)?.tag : null;
  softShadow(x + 5, y + 9, 30, 24, 0.55);
  ctx.save();
  ctx.translate(x, y); rockTaps.wobble(SUITCASE, t); ctx.rotate(-0.12); ctx.scale(1.3, 1.3);
  ctx.strokeStyle = '#c98f62'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-6, -14); ctx.quadraticCurveTo(-6, -20, 0, -20); ctx.quadraticCurveTo(6, -20, 6, -14); ctx.stroke();
  ctx.fillStyle = '#9fd8c4'; rrect(ctx, -18, -14, 36, 27, 6); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.35)'; rrect(ctx, -16, -12, 32, 6, 3); ctx.fill();
  ctx.fillStyle = '#7cc1aa'; ctx.fillRect(-9, -14, 3.6, 27); ctx.fillRect(5.4, -14, 3.6, 27);
  ctx.fillStyle = '#ffd84d'; starPath(-13, 6, 4.2); ctx.fill();
  ctx.fillStyle = '#ff8fb1'; heartPath(ctx, 12.5, 4, 5); ctx.fill();
  ctx.fillStyle = '#fff'; ellipse(ctx, 0, 2, 3.2, 3.2); ctx.fill();
  ctx.fillStyle = '#8cc4ee'; ellipse(ctx, 0, 2, 1.7, 1.7); ctx.fill();
  ctx.fillStyle = '#c98f62'; rrect(ctx, -15, 12, 5, 3.5, 1.5); ctx.fill(); rrect(ctx, 10, 12, 5, 3.5, 1.5); ctx.fill();
  if (tagCol) {
    ctx.save(); ctx.translate(6, -16); ctx.rotate(0.5 + Math.sin(t * 3) * 0.18);
    ctx.strokeStyle = '#c98f62'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 6); ctx.stroke();
    ctx.fillStyle = tagCol; rrect(ctx, -3.5, 6, 7, 10, 2); ctx.fill();
    ctx.fillStyle = '#fff'; ellipse(ctx, 0, 8.4, 0.9, 0.9); ctx.fill();
    ctx.restore();
  }
  ctx.restore();
};
