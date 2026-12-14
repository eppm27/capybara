// Sending: the held one's heart is carried up and out of the spring, off to the other phone.
let flights = [];
const flight = (f) => {
  const s = 14 * Math.min(1, 0.55 + f.age * 2.5);
  heartPath(ctx, f.x, f.y, s);
  ctx.fillStyle = '#f26e96'; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,.92)'; ctx.stroke();
};
const sendLove = (c) => {
  const t = now(), h = headPoint(c);
  c.happy = 1;
  flights.push({ ...viewAt(h, 0, -(38 * c.k)), age: 0, wob: rand(0, TAU) });
  for (let i = 0; i < 4; i++) hearts.push({ ...viewAt(h, rand(-14, 14), -(8)), vx: rand(-12, 12), age: -i * 0.1 });
  if (reduce) draw(t);
  api('send').then((r) => {
    // Theirs crossed with yours: hold paws. Otherwise keep an ear out for one coming back.
    if (r && Number.isFinite(r.at)) myHeartAt = r.at;
    if (r && r.paws) holdPaws(); else if (r && !r.quiet) watchForPaws();
  }).catch((err) => {
    // No signal: it waits, and goes on its own once there is.
    if (err.reason === 'offline') { queue('heart', { at: Date.now() }); return; }
    // It didn't go: a few grey hearts sink back into the water instead.
    const hh = headPoint(c);
    for (let i = 0; i < 3; i++) hearts.push({ ...viewAt(hh, rand(-12, 12), -(10)), vx: rand(-6, 6), age: -i * 0.15, grey: true, sink: true });
    if (reduce) draw(now());
  });
};

// ---------- Holding paws ----------
// When the two of you send each other a heart within a few seconds (each holding the other's
// capybara), they swim straight to each other, cuddle up, and the two hearts meet over them and
// become one, with a paw print in it. The server says so to whoever sent second; the first one
// sees it when the other's heart lands here.
const PAWS_MS = 8000, PAWS_SECONDS = 7;
let myHeartAt = 0, pawsAt = -99;
const holdPaws = () => {
  const t = now();
  if (t - pawsAt < 15) return;
  pawsAt = t;
  // Both of them, all smiles; no name tags popping up over the moment.
  for (const c of capys) { c.goal = null; c.happy = 1; c.tagUntil = 0; }
  // Straight to their cuddle, without waiting for the spring to go quiet.
  lastTouch = Math.min(lastTouch, t - CUDDLE_AFTER - 0.1);
  if (navigator.vibrate) navigator.vibrate([30, 90, 30, 90, 60]);
  // With less motion the spring only draws when something happens: the heart shows still, and is
  // cleared again afterwards.
  if (reduce) { pawsAt = t - 2; draw(t); setTimeout(() => draw(now()), PAWS_SECONDS * 1000); }
};
const pawsNow = (t) => t - pawsAt < PAWS_SECONDS;
// Where the hearts meet. Cuddling in the water, in front of their faces (below them, as they face down
// the screen). Busy in a corner, their faces are on the pot or the weights, so it's between them
// instead, a little up. Either way it keeps to the water and off the lily pads.
const pawsSpot = (t) => {
  const [a, b] = capys.map((c) => toView(headPoint(c)));
  let x, y;
  if (activity && activity !== 'nap') {
    x = (capys[0].x + capys[1].x) / 2; y = (capys[0].y + capys[1].y) / 2 - 30;
  } else {
    const face = pair ? pair.face : Math.PI / 2;
    x = (a.x + b.x) / 2 + Math.cos(face) * 78; y = (a.y + b.y) / 2 + Math.sin(face) * 78;
    for (const f of floaters(t)) {
      const ox = x - f.x, oy = y - f.y, od = Math.hypot(ox, oy) || 1, need = f.r + 45;
      if (od < need) { x = f.x + (ox / od) * need; y = f.y + (oy / od) * need; }
    }
  }
  return { x: clamp(x, 110, VW - 110), y: clamp(y, 130, VH - 80) };
};
// A heart from them, just after one of yours (by the server's clock).
const heartsCrossed = (at) => Number.isFinite(at) && myHeartAt && Math.abs(at - myHeartAt) < PAWS_MS;
// After sending one while you're both here, look for theirs every second for a little while,
// rather than every five, so the paws don't keep you waiting.
let pawsWatch = null;
const watchForPaws = () => {
  if (!together || pawsWatch) return;
  let n = 0;
  pawsWatch = setInterval(async () => {
    if (++n > 9 || pawsNow(now())) { clearInterval(pawsWatch); pawsWatch = null; return; }
    try {
      const { news: count } = await api('ping');
      if (news !== null && count !== news) { lastLook = 0; inboxFullAt = 0; checkInbox(); }
      news = count;
    } catch {}
  }, 1000);
};
// Drawn over everything: a heart in each one's colour rises off their head and floats to the middle,
// then they meet in one big heart that beats twice now and then, with a paw print in it, and drifts up.
const drawPaws = (t) => {
  const k = t - pawsAt;
  if (k < 0 || k > PAWS_SECONDS) return;
  const mid = pawsSpot(t);
  const MEET = 1.3;
  ctx.save();
  if (k < MEET) {
    const e = 1 - (1 - k / MEET) ** 3;
    capys.forEach((c, i) => {
      const h = i ? b : a, x = h.x + (mid.x - h.x) * e, y = h.y - 30 + (mid.y - h.y + 30) * e - Math.sin(e * Math.PI) * 30;
      heartPath(ctx, x, y, 18);
      ctx.fillStyle = c.tag; ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.stroke();
    });
  } else {
    const m = k - MEET, left = PAWS_SECONDS - k;
    if (!drawPaws.burst || drawPaws.burst !== pawsAt) {
      drawPaws.burst = pawsAt;
      for (let i = 0; i < 12; i++) {
        const ang = (i / 12) * TAU, v = rand(70, 110);
        sparkles.push({ x: mid.x, y: mid.y, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v, age: 0 });
      }
      for (let i = 0; i < 6; i++) hearts.push({ x: mid.x + rand(-30, 30), y: mid.y + rand(-10, 20), vx: rand(-20, 20), age: -i * 0.1 });
    }
    // Pops in, then a heartbeat: two quick beats, a rest.
    const pop = Math.min(1, m / 0.25), over = m < 0.45 ? Math.sin(Math.min(1, m / 0.45) * Math.PI) * 0.25 : 0;
    const beat = reduce ? 0 : (m % 1.1 < 0.12 || (m % 1.1 > 0.24 && m % 1.1 < 0.36)) ? 0.08 : 0;
    const s = 46 * (pop + over + beat), y = mid.y - m * 5;
    ctx.globalAlpha = Math.min(1, left / 1);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha *= 0.55;
    ctx.drawImage(glowSprite, mid.x - s * 3, y - s * 3.2, s * 6, s * 6);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = Math.min(1, left / 1);
    heartPath(ctx, mid.x, y, s);
    ctx.fillStyle = '#ff6f9a'; ctx.fill();
    ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.stroke();
    // The paw print: a pad and four toes.
    const ps = s / 26;
    ctx.fillStyle = 'rgba(255,255,255,.92)';
    ellipse(ctx, mid.x, y - 9 * ps, 6.5 * ps, 5.2 * ps); ctx.fill();
    for (const [tx, ty, r] of [[-7.5, -16, 2.4], [-2.6, -19.5, 2.6], [2.6, -19.5, 2.6], [7.5, -16, 2.4]]) { ellipse(ctx, mid.x + tx * ps, y + ty * ps, r * ps, r * 1.2 * ps); ctx.fill(); }
  }
  ctx.restore();
};
