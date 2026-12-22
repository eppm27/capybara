// ---------- With no signal: a heart, a mood, a note or the flowers' care waits here, and goes once it's back ----------
const OUTBOX_MAX_AGE = 1000 * 60 * 60 * 24;
const outbox = () => { try { return JSON.parse(saved.get('outbox') || '{}') || {}; } catch { return {}; } };
const showPending = (o) => {
  const count = Object.values(o).reduce((n, item) => n + (Array.isArray(item) ? item.length : 1), 0);
  const line = document.getElementById('pending');
  line.hidden = !count;
  line.textContent = count ? `${count} waiting to send` : '';
};
const keepOutbox = (o) => {
  saved.set('outbox', Object.keys(o).length ? JSON.stringify(o) : null);
  showPending(outbox());
};
showPending(outbox());
const queue = (kind, item) => { const o = outbox(); o[kind] = item; keepOutbox(o); };
let flushing = false;
const flushOutbox = async () => {
  if (flushing || !paired()) return;
  const waiting = outbox(), gone = {}, sentNotes = [], sentReads = [], opened = [];
  if (!Object.keys(waiting).length) return;
  flushing = true;
  let cut = false;
  try {
    for (const n of waiting.notes || []) {
      // A note that can't go yet (their spring is full of boats, or the server had a hiccup) waits for
      // next time; only one the server will never take is let go.
      try { await api('note', { id: n.id, text: n.text, at: n.at, photo: n.photo, privatePhoto: n.privatePhoto }); sentNotes.push(n.id); }
      catch (err) { if (err.reason === 'offline' || err.reason === 'device') { cut = true; break; } if (err.reason === 'note') sentNotes.push(n.id); }
    }
    for (const id of cut ? [] : waiting.reads || []) {
      try { await api('read', { id }); sentReads.push(id); }
      catch (err) { if (err.reason === 'offline' || err.reason === 'device') { cut = true; break; } sentReads.push(id); }
    }
    for (const id of cut ? [] : waiting.opened || []) {
      try { await api('openLetter', { id, confirm: true }); opened.push(id); }
      catch (err) { if (err.reason === 'gone') opened.push(id); else { cut = true; break; } }
    }
    for (const kind of cut ? [] : ['mood', 'outfit', 'heart', 'bouquet', 'keep', 'water']) {
      const item = waiting[kind];
      if (!item) continue;
      if (Date.now() - item.at > OUTBOX_MAX_AGE) { gone[kind] = item.at; continue; }
      try {
        if (kind === 'heart') await api('send');
        else if (kind === 'bouquet') await api('bouquet', item);
        else if (kind === 'keep') await api('keep', { id: item.id, how: item.how });
        else if (kind === 'water') await api('water', { day: item.day });
        else if (kind === 'outfit') await api('outfit', { head: item.head, face: item.face, neck: item.neck, body: item.body, on: item.on, off: item.off });
        else await api('mood', { mood: item.mood, at: item.at });
        gone[kind] = item.at;
      } catch (err) {
        if (err.reason === 'offline' || err.reason === 'device') break;
        gone[kind] = item.at;
      }
    }
  } finally {
    // Anything newer that was put in meanwhile stays for next time.
    const now_ = outbox();
    for (const kind of Object.keys(gone)) if (now_[kind] && now_[kind].at === gone[kind]) delete now_[kind];
    if (now_.notes) { now_.notes = now_.notes.filter((n) => !sentNotes.includes(n.id)); if (!now_.notes.length) delete now_.notes; }
    if (now_.reads) { now_.reads = now_.reads.filter((id) => !sentReads.includes(id)); if (!now_.reads.length) delete now_.reads; }
    if (now_.opened) { now_.opened = now_.opened.filter((id) => !opened.includes(id)); if (!now_.opened.length) delete now_.opened; }
    keepOutbox(now_);
    flushing = false;
  }
};
addEventListener('online', () => { lastLook = 0; checkInbox(); });
