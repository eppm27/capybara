const ourLetters = (() => {
  const { list, form, edit, open: show, status, busy, add } = journalList('letters');
  const openDate = dayPicker(form, { now: homeNow, optional: true, onChange: () => form.oninput() });
  const open = () => { folder = 'unopened'; render(); show(); };
  const line = journalCard('letters', 'Open when…', open);
  const paper = document.getElementById('unfold');
  let letters = [], day = '';
  const folders = document.querySelector('#letters .letter-folders');
  const papers = form.querySelector('.letter-papers'), discard = document.getElementById('discard-draft');
  let opening = 0, folder = 'unopened', draftId = '', sure = false;
  const draftKey = () => 'letter.draft.' + me;
  const draft = () => {
    try { return JSON.parse(saved.get(draftKey())) || {}; } catch { return {}; }
  };
  const stationery = (choice) => {
    form.elements.text.dataset.paper = choice || 'rose';
    for (const b of papers.children) b.setAttribute('aria-pressed', String(b.dataset.paper === form.elements.text.dataset.paper));
  };
  const contents = () => ({
    ...Object.fromEntries(new FormData(form)), date: openDate.value, paper: form.elements.text.dataset.paper, requestId: draftId,
  });
  const saveDraft = () => {
    sure = false;
    discard.hidden = false;
    discard.textContent = 'Discard draft';
    const data = JSON.stringify(contents());
    saved.set(draftKey(), data);
    status.textContent = saved.get(draftKey()) === data ? 'Draft saved on this phone' : 'Couldn’t save a draft here';
    add.textContent = 'Continue draft';
  };
  const clearDraft = () => {
    saved.set(draftKey(), null);
    form.reset();
    add.textContent = 'Write one';
    edit(false);
  };
  form.oninput = () => { draftId = noteId(); saveDraft(); };
  papers.onclick = (e) => {
    if (!e.target.dataset.paper) return;
    stationery(e.target.dataset.paper);
    form.oninput();
  };
  discard.onclick = () => {
    if (sure) clearDraft();
    else { sure = true; discard.textContent = 'Tap again to discard'; }
  };
  folders.onclick = (e) => {
    if (!e.target.dataset.folder) return;
    folder = e.target.dataset.folder;
    opening++;
    status.textContent = '';
    list.scrollTop = 0;
    render();
  };
  list.closest('dialog').addEventListener('close', () => { opening++; });
  const render = () => {
    day = dayString(homeNow());
    const ready = letters.filter((l) => l.to === me && !l.opened && (!l.date || l.date <= day));
    line(ready.length ? ready.length === 1 ? 'A letter for you' : ready.length + ' letters for you' : 'Letters for later');
    for (const b of folders.children) b.setAttribute('aria-pressed', String(b.dataset.folder === folder));
    add.textContent = draft().requestId ? 'Continue draft' : 'Write one';
    const ordered = folder === 'sent' ? letters.filter((l) => l.from === me) :
      folder === 'received' ? letters.filter((l) => l.to === me && l.opened) :
      [...ready, ...letters.filter((l) => l.to === me && !l.opened && !ready.includes(l))];
    const empty = { sent: 'Leave a little comfort for another day.', received: 'Letters you’ve opened will stay here.', unopened: 'No letters waiting just now.' };
    list.innerHTML = ordered.map((l) => {
      const mine = l.from === me, sealed = l.date && l.date > day;
      const label = mine ? 'For ' + l.to : 'From ' + l.from;
      const date = l.date && new Date(l.date + 'T12:00:00').toLocaleDateString('en-AU', { dateStyle: 'medium' });
      const state = l.opened ? 'Opened ' + keepDay(l.opened) : sealed ? 'Sealed until ' + date + ' in Sydney' : mine ? 'Sent' : 'Tap to open';
      return `<button type="button" data-id="${esc(l.id)}" ${sealed && !mine ? 'disabled' : ''}>${esc(l.title)}<small>${esc(label)} · ${state}</small></button>`;
    }).join('') || '<p>' + empty[folder] + '</p>';
  };
  const take = (items) => { letters = items; render(); };
  add.onclick = () => {
    const d = draft();
    draftId = d.requestId || noteId();
    for (const field of ['title', 'text']) form.elements[field].value = d[field] || '';
    openDate.set(d.date || '');
    stationery(d.paper);
    sure = false;
    discard.hidden = !d.requestId;
    discard.textContent = 'Discard draft';
    edit(true);
    if (d.requestId) status.textContent = 'Draft saved on this phone';
  };
  form.querySelector('.prompts').onclick = (e) => {
    if (e.target.matches('button')) { form.elements.title.value = e.target.textContent; form.oninput(); }
  };
  form.onsubmit = async (e) => {
    e.preventDefault();
    const values = contents();
    saveDraft();
    openDate.close();
    if (values.date && values.date < dayString(homeNow())) {
      status.textContent = 'That day has passed in Sydney. Pick a new day or Anytime';
      return;
    }
    busy(true);
    try {
      const result = await api('letter', values);
      folder = 'sent';
      clearDraft();
      take(result.letters);
      status.textContent = 'Sealed and sent';
    } catch (err) {
      status.textContent = err.reason === 'full' ? '40 letters are waiting to be opened' :
        err.reason === 'offline' ? 'Not sent. Try again when you’re online' : 'Check the words and date, then try again';
    } finally { busy(false); }
  };
  list.onclick = async (e) => {
    const item = e.target.closest('button');
    if (!item) return;
    const serial = ++opening;
    item.disabled = true;
    status.textContent = '';
    try {
      const result = await api('openLetter', { id: item.dataset.id });
      // The inbox can replace every button while we're waiting for the words.
      if (serial !== opening || document.hidden || !list.closest('dialog').open || list.hidden || paper.open) return;
      document.getElementById('unfold-title').textContent = result.item.title;
      paper.querySelector('p').dataset.paper = result.item.paper || 'rose';
      paper.querySelector('p').textContent = result.text;
      openPanel(paper);
      if (result.item.to === me && !result.item.opened) {
        const { id } = result.item;
        const pending = outbox();
        pending.opened = [...new Set([...(pending.opened || []), id])];
        keepOutbox(pending);
        flushOutbox();
        result.item.opened = Date.now();
      }
      take(letters.map((l) => l.id === result.item.id ? result.item : l));
    } catch (err) {
      status.textContent = err.reason === 'sealed' ? 'Still sealed in Sydney' : 'Couldn’t open this letter just now';
    } finally { item.disabled = false; }
  };
  const checkDay = () => { if (day !== dayString(homeNow())) render(); };
  setInterval(checkDay, 30000);
  document.addEventListener('visibilitychange', checkDay);
  render();
  return { take, open };
})();
