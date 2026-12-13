// ---------- The lucky mandarin: tap it and it spins to pick one of the two ----------
// It sits on its own lily pad near the bottom of the spring. The server makes the pick, so both
// phones agree, and the other phone is told (and sees it spin too, if the spring is open).
const LUCKY = onLayout({ x: 585, y: 474, hit: 46 });
const PEOPLE = ['Jonny', 'Ellis'];
// Its leaf is the pointer. 'wind' spins it fast while the pick is on its way; 'settle' slows it
// down onto the one picked.
const lucky = { angle: -Math.PI / 2, phase: 'rest', winner: null, from: 0, start: 0, dur: 0, turns: 0, delta: 0 };
const SPIN_SPEED = 14;
const wrap = (a) => ((a % TAU) + TAU) % TAU;
const toward = (name) => {
  const h = headPoint(capyNamed(name));
  return Math.atan2(h.y - LUCKY.y, h.x - LUCKY.x);
};
const settleOn = (winner) => {
  lucky.winner = winner;
  lucky.phase = 'settle';
  lucky.from = lucky.angle;
  lucky.start = now();
  lucky.delta = wrap(toward(winner) - lucky.from);
  lucky.turns = TAU * 2;
  // Eased out from the speed it was already turning at, so it doesn't jerk.
  lucky.dur = (3 * (lucky.turns + lucky.delta)) / SPIN_SPEED;
  if (reduce) { lucky.angle = toward(winner); lucky.phase = 'rest'; picked(now()); }
};
const picked = (t) => {
  const c = capyNamed(lucky.winner), h = headPoint(c);
  c.happy = 1;
  c.tagFrom = t; c.tagUntil = t + TAG_SECONDS + 1.5;
  for (let i = 0; i < 8; i++) hearts.push({ ...viewAt(h, rand(-18, 18), -(6)), vx: rand(-16, 16), age: -i * 0.1, big: i % 2 === 0 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU, v = rand(50, 80);
    sparkles.push({ ...viewAt(LUCKY, 0, 0), vx: Math.cos(a) * v, vy: Math.sin(a) * v, age: 0 });
  }
  if (navigator.vibrate) navigator.vibrate(15);
  if (reduce) draw(t);
};
const updateLucky = (t, dt) => {
  if (lucky.phase === 'wind') lucky.angle += SPIN_SPEED * dt;
  else if (lucky.phase === 'settle') {
    const u = Math.min(1, (t - lucky.start) / lucky.dur);
    // They drift while it turns, so it keeps its aim on where the one picked is now.
    let drift = wrap(toward(lucky.winner) - (lucky.from + lucky.delta));
    if (drift > Math.PI) drift -= TAU;
    lucky.angle = lucky.from + (lucky.turns + lucky.delta + drift) * (1 - (1 - u) ** 3);
    if (u >= 1) { lucky.phase = 'rest'; picked(t); }
  }
};
// Spins up, and settles on the pick once it's known, but never before it has turned a little.
const spinTo = (pick) => {
  const began = now();
  lucky.phase = 'wind';
  addRipple(LUCKY.x, LUCKY.y, 0.5, began);
  pick.then((winner) => setTimeout(() => settleOn(winner), Math.max(0, 450 - (now() - began) * 1000)));
};
const spinLucky = () => {
  if (lucky.phase !== 'rest') return;
  const local = () => PEOPLE[Math.floor(Math.random() * PEOPLE.length)];
  // Without the server (not joined yet, or offline) it still spins; it just isn't shared.
  const pick = paired()
    ? api('spin').then((r) => { if (r.at) saved.set('seenSpin', String(r.at)); return r.winner; }).catch((err) => {
      // No signal: it still spins, just for this phone. Only the server's picks are shared.
      return local();
    })
    : Promise.resolve(local());
  spinTo(pick);
};
// The other phone spun. If the spring is open and on screen here, it spins here too, there and then.
// Otherwise there's no replay later: the mandarin is resting with its leaf on the one picked, and
// a few hearts rise from them, without a spin or a name tag.
const seeSpin = (spin, live) => {
  if (spin.at) saved.set('seenSpin', String(spin.at));
  if (!PEOPLE.includes(spin.winner) || lucky.phase !== 'rest') return;
  if (live) { spinTo(Promise.resolve(spin.winner)); return; }
  lucky.winner = spin.winner;
  lucky.angle = toward(spin.winner);
  const c = capyNamed(spin.winner), h = headPoint(c);
  c.happy = 1;
  for (let i = 0; i < 8; i++) hearts.push({ ...viewAt(h, rand(-18, 18), -(6)), vx: rand(-16, 16), age: -i * 0.1, big: i % 2 === 0 });
  if (reduce) draw(now());
};
const drawLucky = (t) => {
  const x = LUCKY.x, y = LUCKY.y + Math.sin(t * 0.5 + 1) * 2;
  softShadow(x + 8, y + 10, 40, 36, 0.6);
  ctx.save();
  ctx.translate(x, y);
  waterline(0, 37, 37, t, 2.1);
  // Its lily pad.
  ctx.save();
  ctx.rotate(2.3 + Math.sin(t * 0.3) * 0.08);
  const g = ctx.createRadialGradient(-8, -8, 3, 0, 0, 39);
  g.addColorStop(0, '#c4e8a8'); g.addColorStop(1, '#86c470');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 36, 0.3, TAU - 0.3); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1.2;
  for (let i = 1; i < 8; i++) {
    const a = 0.3 + (i / 8) * (TAU - 0.6);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 30, Math.sin(a) * 30); ctx.stroke();
  }
  ctx.restore();
  // The mandarin, lit from the same side as everything else, with its leaf as the pointer.
  ctx.fillStyle = 'rgba(90,50,30,.16)'; ellipse(ctx, 3, 4, 20, 20); ctx.fill();
  const b = ctx.createRadialGradient(-7, -8, 2, 0, 0, 22);
  b.addColorStop(0, '#ffd394'); b.addColorStop(1, '#f2893a');
  ctx.fillStyle = b; ellipse(ctx, 0, 0, 20, 20); ctx.fill();
  ctx.fillStyle = 'rgba(255,236,200,.4)';
  for (let i = 0; i < 8; i++) { ellipse(ctx, Math.cos(i * 2.2) * 11, Math.sin(i * 2.2) * 11, 1.1, 1.1); ctx.fill(); }
  ctx.save();
  ctx.rotate(lucky.angle);
  ctx.fillStyle = 'rgba(60,90,40,.18)'; ellipse(ctx, 25, 2.5, 15, 6); ctx.fill();
  // A deeper green than the lily pad, so the pointer stands out against it.
  ctx.fillStyle = '#3f8a3a'; ellipse(ctx, 24, 0, 15, 6.5); ctx.fill();
  ctx.strokeStyle = 'rgba(225,250,205,.75)'; ctx.lineWidth = 1.3;
  ctx.beginPath(); ctx.moveTo(11, 0); ctx.lineTo(36, 0); ctx.stroke();
  ctx.fillStyle = '#2f6a2c'; ellipse(ctx, 7, 0, 3, 3); ctx.fill();
  ctx.restore();
  ctx.restore();
  // A twinkle now and then, like the letter's, so it gets noticed.
  const tw = Math.max(0, Math.sin(t * 1.7 + 2));
  if (tw > 0.05 && lucky.phase === 'rest') {
    ctx.save();
    ctx.translate(x - 26, y - 24); ctx.scale(tw, tw);
    ctx.fillStyle = 'rgba(255,255,255,.95)';
    ctx.beginPath();
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, r = i % 2 ? 2 : 7; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
};
