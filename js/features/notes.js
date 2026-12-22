// ---------- Paper boat notes ----------
// A little paper boat and a pencil sit on the rocks at the top. Tap them to write a note: it's
// folded into a boat that sails off to the other phone, where it floats in the spring until it's
// tapped and unfolded.
const NOTEPAD = onLayout({ x: 606, y: 50, hit: 58 });
const PAPER = { Jonny: ['#d6c8ff', '#efe9ff'], Ellis: ['#ffc2d5', '#ffe6ee'] };
let boats = [];
const readIds = new Set();
const noteId = () => {
  const b = crypto.getRandomValues(new Uint8Array(12));
  return btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
// Drawn as the classic folded boat: a pointed sail standing up from a deep hull.
const paperBoat = (hull, sail) => {
  ctx.fillStyle = 'rgba(60,40,70,.16)';
  ctx.beginPath(); ctx.moveTo(-20, 1); ctx.lineTo(20, 1); ctx.lineTo(13, 11); ctx.lineTo(-13, 11); ctx.closePath(); ctx.fill();
  ctx.fillStyle = sail;
  ctx.beginPath(); ctx.moveTo(-11, -2); ctx.lineTo(0, -21); ctx.lineTo(11, -2); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.55)';
  ctx.beginPath(); ctx.moveTo(0, -21); ctx.lineTo(0, -2); ctx.lineTo(-11, -2); ctx.closePath(); ctx.fill();
  ctx.fillStyle = hull;
  ctx.beginPath(); ctx.moveTo(-22, -3); ctx.lineTo(22, -3); ctx.lineTo(14, 8); ctx.lineTo(-14, 8); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.4)';
  ctx.beginPath(); ctx.moveTo(-22, -3); ctx.lineTo(0, -3); ctx.lineTo(-6, 8); ctx.lineTo(-14, 8); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 1.3; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(-22, -3); ctx.lineTo(22, -3); ctx.lineTo(14, 8); ctx.lineTo(-14, 8); ctx.closePath(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-11, -3); ctx.lineTo(0, -21); ctx.lineTo(11, -3); ctx.stroke();
};
const drawNotepad = (t) => {
  const { x, y } = NOTEPAD;
  softShadow(x + 6, y + 8, 38, 22, 0.6);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1.3, 1.3);
  // A pencil lying beside it.
  ctx.save();
  ctx.translate(17, 9); ctx.rotate(-0.5);
  ctx.fillStyle = 'rgba(60,40,70,.18)'; rrect(ctx, -13, -1, 28, 6, 3); ctx.fill();
  ctx.fillStyle = '#ffd36e'; rrect(ctx, -14, -3, 24, 6, 2); ctx.fill();
  ctx.fillStyle = '#f7a8be'; rrect(ctx, -17, -3, 5, 6, 2); ctx.fill();
  ctx.fillStyle = '#f3dcc2'; ctx.beginPath(); ctx.moveTo(10, -3); ctx.lineTo(16, 0); ctx.lineTo(10, 3); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5a3a26'; ctx.beginPath(); ctx.moveTo(14, -1); ctx.lineTo(16, 0); ctx.lineTo(14, 1); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.translate(-6, 2 + Math.sin(t * 1.2) * 0.6);
  ctx.scale(0.95, 0.95);
  paperBoat('#ffe58f', '#fff6cf');
  // One of yours was opened: a little heart beats on the sail for a few hours, fading at the end.
  const read = boatReadFor();
  if (read) {
    const fade = Math.min(1, (BOAT_READ_SHOWS - (Date.now() - read.at)) / 30 / 60e3), beat = 1 + Math.max(0, Math.sin(t * 3)) ** 8 * 0.18;
    ctx.globalAlpha = fade;
    heartPath(ctx, 12, -24, 12 * beat);
    ctx.fillStyle = '#f26e96'; ctx.fill();
    ctx.lineWidth = 2.2; ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.stroke();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
};
// When one of your boats was last opened (by the other one), from the inbox.
const BOAT_READ_SHOWS = 3 * 3600e3;
let boatRead = null;
const boatReadFor = () => (boatRead && Date.now() - boatRead.at < BOAT_READ_SHOWS ? boatRead : null);
const takeBoatRead = (r) => {
  if (!r || !Number.isFinite(r.at) || r.by === me) return;
  boatRead = r;
  // The first time this phone hears of it, a few hearts float up from the notepad.
  if (r.at > Number(saved.get('boatReadSeen') || 0)) {
    saved.set('boatReadSeen', String(r.at));
    if (boatReadFor()) {
      for (let i = 0; i < 5; i++) hearts.push({ ...viewAt(NOTEPAD, rand(-10, 18), 20), vx: rand(-10, 10), age: -0.4 - i * 0.14 });
    }
  }
  if (reduce) draw(now());
};
// Of a few spots on the water, the one furthest from the capybaras and the other boats.
const openWater = () => {
  let best = null, room = -1;
  const pads = floaters(now());
  for (let i = 0; i < 10; i++) {
    const p = { x: rand(BOUNDS.x0, BOUNDS.x1), y: rand(BOUNDS.y0, BOUNDS.y1) };
    const d = Math.min(...capys.map((c) => Math.hypot(p.x - c.x, p.y - c.y) - 60 * c.k),
      ...pads.map((f) => Math.hypot(p.x - f.x, p.y - f.y) - f.r), ...boats.map((b) => Math.hypot(p.x - b.x, p.y - b.y)));
    if (d > room) { room = d; best = p; }
  }
  return best;
};
const sailIn = (note, live) => {
  if (boats.some((b) => b.id === note.id) || readIds.has(note.id) || (outbox().reads || []).includes(note.id)) return;
  const [hull, sail] = PAPER[note.from] || PAPER.Ellis;
  const t = now();
  // One that arrives while the spring is open comes in where the spout pours; others are already afloat.
  const at = live && !reduce && !festive && !islandFestival && !lanternHere() ? { x: SPOUT.x + 20, y: SPOUT.y + 18 } : openWater();
  boats.push({ ...note, hull, sail, x: at.x, y: at.y, vx: 0, vy: 0, goal: null, nextGoal: 0, phase: rand(0, TAU), born: t, mode: 'float' });
  if (live) {
    addRipple(at.x, at.y, 0.6, t);
    for (let i = 0; i < 6; i++) sparkles.push({ ...viewAt(at, 0, 0), vx: rand(-60, 60), vy: rand(-60, 30), age: 0 });
  }
  if (reduce) draw(t);
};
const takeNotes = (notes, live) => {
  const ids = new Set(notes.map((n) => n.id));
  // A note opened on another of their phones leaves this spring too.
  boats = boats.filter((b) => b.mode !== 'float' || ids.has(b.id));
  for (const n of notes) sailIn(n, live);
};
const boatAt = (p) => boats.find((b) => b.mode === 'float' && Math.hypot(p.x - b.x, p.y - (b.y - 8)) < 42);
const updateBoats = (t, dt, pads) => {
  for (const b of boats) {
    if (b.mode === 'leave') {
      // Sent: it sails up and away over the rocks, off to the other phone.
      b.age = (b.age || 0) + dt;
      b.vy -= dt * 26; b.x += Math.sin(b.age * 2.2 + b.phase) * dt * 18; b.y += b.vy * dt;
      continue;
    }
    if (!b.goal || t > b.nextGoal || Math.hypot(b.goal.x - b.x, b.goal.y - b.y) < 12) {
      b.goal = openWater();
      b.nextGoal = t + rand(8, 14);
    }
    const dx = b.goal.x - b.x, dy = b.goal.y - b.y, d = Math.hypot(dx, dy) || 1;
    let wx = (dx / d) * 9, wy = (dy / d) * 9;
    // Drift round islands and lily pads so a tap reaches the intended boat.
    for (const o of [...capys, ...boats, ...pads]) {
      if (o === b) continue;
      const room = o.name ? 70 * o.k : o.r ? o.r + 58 : 44, ox = b.x - o.x, oy = b.y - o.y, od = Math.hypot(ox, oy) || 1;
      if (od < room) { wx += (ox / od) * (room - od) * 0.6; wy += (oy / od) * (room - od) * 0.6; }
    }
    b.vx += (wx - b.vx) * Math.min(1, dt * 0.8);
    b.vy += (wy - b.vy) * Math.min(1, dt * 0.8);
    b.x = clamp(b.x + b.vx * dt, BOUNDS.x0 - 40, BOUNDS.x1 + 40);
    b.y = clamp(b.y + b.vy * dt, BOUNDS.y0 - 30, BOUNDS.y1 + 30);
  }
  boats = boats.filter((b) => b.mode !== 'leave' || b.age < 2.6);
};
const drawBoats = (t) => {
  for (const b of boats) {
    const grow = reduce ? 1 : Math.min(1, (t - b.born) / 0.5);
    const fade = b.mode === 'leave' ? Math.max(0, 1 - b.age / 2.6) : 1;
    if (b.mode !== 'leave') softShadow(b.x + 8, b.y + 10, 34, 15, 0.6 * grow);
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.translate(b.x, b.y);
    const sc = 1.35 * grow * (b.mode === 'leave' ? 1 - b.age * 0.18 : 1);
    ctx.scale(sc, sc);
    if (b.mode !== 'leave') { ctx.save(); ctx.translate(0, 6); waterline(0, 24, 9, t, b.phase); ctx.restore(); }
    ctx.rotate(Math.sin(t * 1.4 + b.phase) * 0.07);
    ctx.translate(0, Math.sin(t * 1.7 + b.phase) * 1.2);
    paperBoat(b.hull, b.sail);
    ctx.restore();
    // Unread ones twinkle now and then, so they get noticed.
    const tw = b.mode === 'float' ? Math.max(0, Math.sin(t * 1.9 + b.phase * 3)) : 0;
    if (tw > 0.05) {
      ctx.save();
      ctx.translate(b.x + 26, b.y - 32); ctx.scale(tw, tw);
      ctx.fillStyle = 'rgba(255,255,255,.95)';
      ctx.beginPath();
      for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, r = i % 2 ? 2 : 6.5; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }
  }
};

// Writing one.
const boatDialog = document.getElementById('boat');
const boatForm = document.getElementById('boat-form');
const boatText = document.getElementById('boat-text');
const boatCount = document.getElementById('boat-count');
const NOTE_MAX = 280;
const charCount = () => [...boatText.value].length;
// Under the note: why the last one didn't go (until it's changed), or how much room is left.
let boatSaid = '';
const showCount = () => {
  const left = NOTE_MAX - charCount();
  boatCount.textContent = boatSaid || (left <= 40 ? String(left) : '');
};
boatText.addEventListener('input', () => { boatSaid = ''; showCount(); });
const openBoat = () => {
  if (!paired()) { openPair(); return; }
  if (boatDialog.open) return;
  document.getElementById('boat-title').textContent = `A paper boat for ${me === 'Jonny' ? 'Ellis' : 'Jonny'}`;
  showCount();
  // As with the flight box, the keyboard waits until the note itself is tapped.
  openPanel(boatDialog);
};
document.getElementById('boat-later').addEventListener('click', () => boatDialog.close());
boatDialog.addEventListener('close', () => { boatSaid = ''; });
boatDialog.addEventListener('click', (e) => { if (e.target === boatDialog) boatDialog.close(); });
const sendNote = (text, photo) => {
  const t = now(), id = noteId(), at = Date.now();
  const [hull, sail] = PAPER[me] || PAPER.Ellis;
  if (!reduce) boats.push({ id, hull, sail, x: NOTEPAD.x - 10, y: NOTEPAD.y + 90, vx: 0, vy: -10, phase: rand(0, TAU), born: t, mode: 'leave', age: 0 });
  addRipple(NOTEPAD.x - 10, NOTEPAD.y + 90, 0.5, t);
  for (let i = 0; i < 5; i++) hearts.push({ ...viewAt(NOTEPAD, -(10 + rand(-16, 16)), 80), vx: rand(-14, 14), age: -i * 0.12 });
  if (navigator.vibrate) navigator.vibrate(15);
  const payload = { id, text, at, ...(photo && typeof photo === 'object' ? { privatePhoto: photo } : { photo }) };
  api('note', payload).catch((err) => {
    // No signal: the note waits on this phone, and sails once there is.
    if (err.reason === 'offline') {
      const o = outbox();
      o.notes = [...(o.notes || []), payload];
      keepOutbox(o);
      if (outbox().notes?.some((n) => n.id === id)) return;
    }
    for (let i = 0; i < 3; i++) hearts.push({ ...viewAt(NOTEPAD, rand(-12, 12), 60), vx: rand(-6, 6), age: -i * 0.15, grey: true, sink: true });
    if (reduce) draw(now());
    // It didn't go: the words come back, with why, so nothing written is lost.
    if (!boatText.value.trim()) {
      boatText.value = text;
      if (photo && !scrapbook.attachment()) scrapbook.attach(photo);
    }
    boatSaid = err.reason === 'full' ? `${me === 'Jonny' ? 'Ellis' : 'Jonny'} has lots of boats to read first. Try again later`
      : err.reason === 'albumFull' ? 'The album is full. Remove the photo or make room first' : 'That boat didn’t sail. Try again';
    openBoat();
    showCount();
  });
  if (reduce) draw(t);
};
boatForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const text = boatText.value.replace(/\r\n?/g, '\n').trim();
  if (!text || [...text].length > NOTE_MAX) {
    boatDialog.classList.remove('shake'); void boatDialog.offsetWidth; boatDialog.classList.add('shake');
    boatText.focus();
    return;
  }
  boatDialog.close();
  boatText.value = '';
  sendNote(text, scrapbook.attachment());
  scrapbook.clear();
});

// Unfolding one that sailed in.
const readDialog = document.getElementById('read');
const readText = document.getElementById('read-text');
const readFrom = document.getElementById('read-from');
let reading = null;
const openRead = (b) => {
  if (readDialog.open) return;
  reading = b;
  b.mode = 'open';
  readText.textContent = b.text;
  const print = document.getElementById('read-print');
  print.hidden = !b.photo;
  print.onclick = () => scrapbook.view(b.photo, !!b.wrapped);
  const when = new Date(b.at).toLocaleString(undefined, { weekday: 'short', hour: 'numeric', minute: '2-digit' });
  readFrom.textContent = `${b.from}, ${when}`;
  readDialog.style.setProperty('--paper', b.sail);
  if (navigator.vibrate) navigator.vibrate(12);
  openPanel(readDialog);
};
const doneReading = () => {
  const b = reading;
  reading = null;
  if (readDialog.open) readDialog.close();
  if (!b) return;
  readIds.add(b.id);
  boats = boats.filter((x) => x !== b);
  const t = now();
  for (let i = 0; i < 6; i++) hearts.push({ ...viewAt(b, rand(-16, 16), -(10)), vx: rand(-14, 14), age: -i * 0.1 });
  addRipple(b.x, b.y, 0.4, t);
  api('read', { id: b.id }).catch((err) => {
    if (err.reason === 'offline') { const o = outbox(); o.reads = [...(o.reads || []), b.id]; keepOutbox(o); }
  });
  if (reduce) draw(t);
};
document.getElementById('read-done').addEventListener('click', doneReading);
// Writing back: the note is put away as read, and a fresh boat opens to answer it.
document.getElementById('read-back').addEventListener('click', () => { doneReading(); openBoat(); });
readDialog.addEventListener('close', () => { if (reading) doneReading(); });
readDialog.addEventListener('click', (e) => { if (e.target === readDialog) doneReading(); });
