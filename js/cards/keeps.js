// ---------- Keepsakes ----------
// The notes you've read, the flowers you've been given and the dinners you made, kept for good. The
// book opens in a box (from the flowers card, or from here), with the pressed flowers as its second
// page, and is fetched only then. A memory from a year or month ago takes the place of its usual line.
const keepsCard = document.getElementById('keeps-card');
const keepsDialog = document.getElementById('keeps');
const keepsList = document.getElementById('keeps-list');
const keepsOlder = document.getElementById('keeps-older');
let keepsHad = [], keepsShown = '', keepsAsking = false;
let keepsMemo = (() => { try { return JSON.parse(saved.get('keeps.memory')) || null; } catch { return null; } })();
const memoryLine = (k) => {
  if (k.kind === 'note') return `<b>“${esc(k.text)}”</b> · ${k.from === me ? `to ${esc(k.to)}` : `from ${esc(k.from)}`}`;
  if (k.kind === 'flowers') return k.from === me ? `<b>Flowers</b> for ${esc(k.to)}` : `<b>Flowers</b> from ${esc(k.from)}`;
  if (k.kind === 'dish') return `You made <b>${esc(recipeOf(k.recipe)?.name || k.name || 'dinner')}</b>`;
  return '';
};
// A little alarm clock for a memory: pink bells, a cream face with a heart at twelve, and the minute hand
// now and then winding back a turn, to a month ago or a year ago.
const MEMORY_CLOCK = `<span class="clock" aria-hidden="true"><svg viewBox="0 0 26 26">
  <ellipse cx="13" cy="24.6" rx="7.5" ry="1.1" fill="rgba(30,15,30,.2)"/>
  <path d="M7.6 21.2 6 24M18.4 21.2 20 24" stroke="#ec97b8" stroke-width="1.8" stroke-linecap="round"/>
  <path d="M3 7.6a4 4 0 0 1 5.4-4.4z" fill="#ec97b8"/><path d="M23 7.6a4 4 0 0 0-5.4-4.4z" fill="#ec97b8"/>
  <rect x="11.6" y="2.2" width="2.8" height="2.4" rx="1" fill="#ec97b8"/>
  <circle cx="13" cy="14" r="9.6" fill="#f6b3cb"/><circle cx="13" cy="14" r="7.4" fill="#fff6f1"/>
  <path d="M13 9.4c-.9-.7-1.8-1.3-1.8-2.2 0-.6.4-1 1-1 .3 0 .6.2.8.5.2-.3.5-.5.8-.5.6 0 1 .4 1 1 0 .9-.9 1.5-1.8 2.2z" fill="#ff8fb1"/>
  <circle cx="19" cy="14" r=".75" fill="#f3c1d3"/><circle cx="13" cy="20" r=".75" fill="#f3c1d3"/><circle cx="7" cy="14" r=".75" fill="#f3c1d3"/>
  <g class="hands" stroke="#7a4b63" stroke-linecap="round"><path class="hr" d="M13 14 9.8 12.2" stroke-width="1.6"/><path class="min" d="M13 14 17.3 11.5" stroke-width="1.2"/></g>
  <circle cx="13" cy="14" r="1.1" fill="#7a4b63"/>
</svg></span>`;
const renderKeepsCard = () => {
  const today = dayString(homeNow());
  const memo = paired() && keepsMemo && keepsMemo.day === today && keepsMemo.keep ? keepsMemo : null;
  const line = memo && memoryLine(memo.keep);
  const html = paired()
    ? `<article class="card brief keepsakes"><button type="button" class="strip">`
      + `${MEMORY_CLOCK}<span class="title">${line ? 'A ' + memo.ago + ' ago' : 'Keepsakes'}</span>`
      + `<span class="detail">${line || 'Our book and pressed flowers'}</span><span class="side chev" aria-hidden="true">›</span></button></article>`
    : '';
  if (html !== keepsShown) { keepsShown = html; keepsCard.innerHTML = html; keepsCard.hidden = !html; }
  // Asked once a day.
  if (paired() && (!keepsMemo || keepsMemo.day !== today) && !keepsAsking) {
    keepsAsking = true;
    api('keepsMemory').then((m) => {
      keepsMemo = { day: m.day, ago: m.ago || null, keep: m.keep || null };
      saved.set('keeps.memory', JSON.stringify(keepsMemo));
    }).catch(() => {}).finally(() => { keepsAsking = false; if (keepsMemo && keepsMemo.day === dayString(homeNow())) renderKeepsCard(); });
  }
};
// Left open past midnight, the new day's memory is asked for then.
setInterval(() => { if (document.visibilityState === 'visible') renderKeepsCard(); }, 60e3);
const keepDay = (at) => new Date(at).toLocaleDateString('en-AU', { day: 'numeric', month: 'short' });
const keepMonth = (at) => new Date(at).toLocaleDateString('en-AU', { month: 'long', year: 'numeric' });
const keepClock = (at) => new Date(at).toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit' }).replace(/\s/g, '').toLowerCase();
const keepWhen = (at) => new Date(at).toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short' }).replace(',', '');
// A day's paper boats, as one little chat: yours on the right, theirs on the left, oldest first, the day
// said once at the top. A busy day shows its last few, with the rest a tap away.
const BOATS_SHOWN = 3;
const keepsOpenDays = new Set();
const boatBubble = (k) => {
  // One that floated a month without being opened: kept all the same, and opened here.
  const unread = k.unread ? ` · drifted off unread${Number.isFinite(k.sent) ? `, sent ${keepDay(k.sent)}` : ''}` : '';
  return `<li class="${k.from === me ? 'mine' : 'theirs'}"><p>${esc(k.text)}</p><span>${keepClock(k.at)}${unread}</span></li>`;
};
const boatDay = (day, notes) => {
  const open = keepsOpenDays.has(day) || notes.length <= BOATS_SHOWN + 1;
  const shown = open ? notes : notes.slice(0, BOATS_SHOWN), earlier = notes.length - shown.length;
  return `<li class="k boats"><span class="when">${keepWhen(notes[0].at)} · ${notes.length === 1 ? 'a paper boat' : `${notes.length} paper boats`}</span>`
    + (earlier ? `<button type="button" class="earlier" data-boat-day="${day}">${earlier} earlier that day</button>` : '')
    + `<ol class="thread">${[...shown].reverse().map(boatBubble).join('')}</ol></li>`;
};
const keepItem = (k) => {
  const day = keepDay(k.at);
  if (k.kind === 'flowers' && Array.isArray(k.stems) && k.stems.length) {
    const art = bouquetSvg({ stems: k.stems, paper: k.paper, ribbon: k.ribbon, jar: !k.paper });
    const extra = [k.secret ? esc(k.secret) : '', k.tag ? `“${esc(k.tag)}”` : ''].filter(Boolean).join(' · ');
    return `<li class="k flowers"><span class="art">${art}</span><span class="words"><b>${k.from === me ? `For ${esc(k.to)}` : `From ${esc(k.from)}`}</b>`
      + `${extra ? `<span class="extra">${extra}</span>` : ''}<span>${k.stems.length === 1 ? flowerOf(k.stems[0].k).name : `${k.stems.length} flowers`} · ${day}</span></span></li>`;
  }
  if (k.kind === 'wish') {
    return `<li class="k wish"><span class="icon" aria-hidden="true">🏮</span><span class="words"><b>“${esc(k.text)}”</b><span>${k.from === me ? 'Your' : `${esc(k.from)}’s`} wish for ${esc(k.year)}</span></span></li>`;
  }
  if (k.kind === 'dish') {
    const r = recipeOf(k.recipe);
    return `<li class="k dish"><i class="dot cap" style="--cap:${r ? capsuleColour(r) : 'var(--pink)'}"></i><span class="words"><b>${esc(r ? r.name : k.name || 'Dinner')}</b><span>Made together · ${day}</span></span></li>`;
  }
  return '';
};
// Everything, or just the boats, the flowers or the dinners.
let keepsShow = 'all';
const KEEPS_NONE = { all: 'Nothing yet. Notes, flowers and dinners land here.', note: 'No paper boats kept yet', flowers: 'No flowers kept yet', dish: 'No dinners made yet' };
const renderKeeps = () => {
  for (const b of keepsChips.querySelectorAll('[data-keeps-show]')) b.setAttribute('aria-pressed', String(b.dataset.keepsShow === keepsShow));
  // Newest first by when each was sent (a boat is kept when it's opened, which can be later, or out of
  // order), so a day's boats read in the order they were written and the months stay in order.
  const list = (keepsShow === 'all' ? [...keepsHad] : keepsHad.filter((k) => k.kind === keepsShow)).sort((a, b) => b.at - a.at);
  if (!list.length) { keepsList.innerHTML = `<p class="empty">${KEEPS_NONE[keepsShow]}${keepsOlder.hidden ? '' : ' (tap Older for more)'}</p>`; return; }
  // A day's boats go together, where the newest of them is.
  const days = new Map();
  for (const k of list) {
    if (k.kind !== 'note') continue;
    const day = dayString(new Date(k.at));
    if (!days.has(day)) days.set(day, []);
    days.get(day).push(k);
  }
  let month = '', html = '';
  for (const k of list) {
    const day = k.kind === 'note' && dayString(new Date(k.at));
    if (day && !days.has(day)) continue;
    const m = keepMonth(k.at);
    if (m !== month) { html += `${month ? '</ol>' : ''}<h3>${m}</h3><ol>`; month = m; }
    if (day) { html += boatDay(day, days.get(day)); days.delete(day); } else html += keepItem(k);
  }
  keepsList.innerHTML = `${html}</ol>`;
};
const keepsChips = document.getElementById('keeps-chips');
keepsChips.addEventListener('click', (e) => {
  const b = e.target.closest('[data-keeps-show]');
  if (!b || b.dataset.keepsShow === keepsShow) return;
  keepsShow = b.dataset.keepsShow;
  renderKeeps();
  keepsList.scrollTop = 0;
});
keepsList.addEventListener('click', (e) => {
  const b = e.target.closest('[data-boat-day]');
  if (b) { keepsOpenDays.add(b.dataset.boatDay); renderKeeps(); }
});
const loadKeeps = async (from = 0) => {
  keepsOlder.disabled = true;
  try {
    const { keeps, more } = await api('keeps', { from });
    keepsHad = from ? [...keepsHad, ...keeps] : keeps;
    keepsOlder.hidden = !more;
    renderKeeps();
  } catch {
    if (!from) keepsList.innerHTML = '<p class="empty">Couldn’t open the book just now</p>';
  }
  keepsOlder.disabled = false;
};
// Two pages: the memories, and the pressed flowers (drawn in js/features/flowers.js). The memories
// are fetched the first time their page shows each time the box opens.
const keepsBook = document.getElementById('keeps-book');
let keepsTab = 'book', keepsLoaded = false;
const showKeepsTab = (tab) => {
  keepsTab = tab;
  for (const b of keepsDialog.querySelectorAll('[data-keeps-tab]')) b.setAttribute('aria-selected', String(b.dataset.keepsTab === tab));
  keepsBook.hidden = tab !== 'book';
  pressedPage.hidden = tab !== 'pressed';
  if (tab === 'pressed') showPressed();
  else if (!keepsLoaded) {
    keepsLoaded = true;
    keepsOlder.hidden = true;
    if (!keepsHad.length) keepsList.innerHTML = '<p class="empty">Opening…</p>'; else renderKeeps();
    loadKeeps();
  }
};
const openKeeps = (tab = 'book') => {
  if (!paired()) { openPair(); return; }
  if (keepsDialog.open) { showKeepsTab(tab); return; }
  keepsLoaded = false;
  keepsShow = 'all'; keepsOpenDays.clear();
  showKeepsTab(tab);
  openPanel(keepsDialog);
};
keepsDialog.querySelector('.switch').addEventListener('click', (e) => {
  const b = e.target.closest('[data-keeps-tab]');
  if (b) showKeepsTab(b.dataset.keepsTab);
});
keepsCard.addEventListener('click', (e) => { if (e.target.closest('.strip')) openKeeps(); });
keepsOlder.addEventListener('click', () => loadKeeps(keepsHad.length));
document.getElementById('keeps-done').addEventListener('click', () => keepsDialog.close());
keepsDialog.addEventListener('click', (e) => { if (e.target === keepsDialog) keepsDialog.close(); });
// A separate Save tap lets mobile browsers download from a user gesture.
{
  const prepare = document.getElementById('backup'), link = document.getElementById('save-book');
  const note = document.getElementById('backup-note');
  let request = 0;
  prepare.addEventListener('click', async () => {
    const id = ++request;
    prepare.disabled = true;
    note.textContent = 'Gathering our memories…';
    try {
      const { book } = await api('keepsBackup');
      if (id !== request) return;
      const blob = new Blob([JSON.stringify(book, null, 2)], { type: 'application/json' });
      link.href = URL.createObjectURL(blob);
      link.download = 'our-keepsakes-' + dayString(homeNow()) + '.json';
      note.textContent = `${book.keeps.length} memories, your pressed flowers and secret bouquets. Keep this copy somewhere private.`;
      link.hidden = false;
      prepare.hidden = true;
    } catch {
      if (id === request) note.textContent = 'Couldn’t get the book. Try again when you’re online.';
    } finally {
      if (id === request) prepare.disabled = false;
    }
  });
  keepsDialog.addEventListener('close', () => {
    request++;
    if (link.href) URL.revokeObjectURL(link.href);
    link.removeAttribute('href');
    link.hidden = true;
    prepare.hidden = prepare.disabled = false;
    note.textContent = '';
  });
}
renderKeepsCard();
