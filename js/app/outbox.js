// ---------- With no signal: a heart, a spin or a mood waits here, and goes once it's back ----------
const OUTBOX_MAX_AGE = 1000 * 60 * 60 * 24;
const outbox = () => { try { return JSON.parse(saved.get('outbox') || '{}') || {}; } catch { return {}; } };
const keepOutbox = (o) => saved.set('outbox', Object.keys(o).length ? JSON.stringify(o) : null);
const queue = (kind, item) => { const o = outbox(); o[kind] = item; keepOutbox(o); };
let flushing = false;
const flushOutbox = async () => {
  if (flushing || !paired()) return;
  const waiting = outbox(), gone = {}, sentNotes = [], sentReads = [];
  if (!Object.keys(waiting).length) return;
  flushing = true;
  let cut = false;
  try {
    for (const n of waiting.notes || []) {
      try { await api('note', { id: n.id, text: n.text, at: n.at }); sentNotes.push(n.id); }
      catch (err) { if (err.reason === 'offline' || err.reason === 'device') { cut = true; break; } sentNotes.push(n.id); }
    }
    for (const id of cut ? [] : waiting.reads || []) {
      try { await api('read', { id }); sentReads.push(id); }
      catch (err) { if (err.reason === 'offline' || err.reason === 'device') { cut = true; break; } sentReads.push(id); }
    }
    for (const kind of cut ? [] : ['mood', 'outfit', 'heart', 'bouquet']) {
      const item = waiting[kind];
      if (!item) continue;
      if (Date.now() - item.at > OUTBOX_MAX_AGE) { gone[kind] = item.at; continue; }
      try {
        if (kind === 'heart') await api('send');
        else if (kind === 'bouquet') await api('bouquet', item);
        else if (kind === 'outfit') await api('outfit', { head: item.head, face: item.face, neck: item.neck, body: item.body, until: item.until, day: item.day });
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
    keepOutbox(now_);
    flushing = false;
  }
};
addEventListener('online', () => { lastLook = 0; checkInbox(); });
