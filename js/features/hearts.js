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
// capybara), they swim straight to each other, cuddle up, and the warm water's steam curls into a
// heart in front of them, with a paw print in it. The server says so to whoever sent second; the first one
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
// Drawn over everything: warm steam rises off the water in front of them and curls into a heart, puff
// by puff, with a faint pink paw print in the middle. It breathes gently, drifts up, and fades away.
const STEAM_PUFFS = 26, STEAM_SCALE = 4.6;
// Where each puff sits on the heart (a heart curve, from the top dip round and back).
const steamSpots = Array.from({ length: STEAM_PUFFS }, (_, i) => {
  const u = (i / STEAM_PUFFS) * TAU;
  return {
    x: 16 * Math.sin(u) ** 3,
    y: -(13 * Math.cos(u) - 5 * Math.cos(2 * u) - 2 * Math.cos(3 * u) - Math.cos(4 * u)),
  };
});
const drawPaws = (t) => {
  const k = t - pawsAt;
  if (k < 0 || k > PAWS_SECONDS) return;
  const mid = pawsSpot(t), fade = Math.max(0, Math.min(1, (PAWS_SECONDS - k) / 1.2));
  const still = reduce ? 0 : 1;
  // A soft breath now and then, like a heartbeat, once it has formed.
  const b = (k - 1.4) % 1.8, breath = k > 1.4 && still ? Math.sin(Math.max(0, Math.min(1, b / 0.5)) * Math.PI) * 0.06 : 0;
  // A little below the spot, so the top of the heart keeps clear of their faces.
  const cx = mid.x, cy = mid.y + 38 - k * 7 * still;
  ctx.save();
  steamSpots.forEach((p, i) => {
    // Each puff rises from the water below and settles into its place on the heart, one after another.
    const e = Math.min(1, Math.max(0, (k - 0.15 - i * 0.025) / 0.75));
    if (e <= 0) return;
    const set = 1 - (1 - e) ** 3;
    const x = cx + p.x * STEAM_SCALE * set * (1 + breath) + Math.sin(t * 1.4 + i) * 2.5 * still;
    const y = cy + p.y * STEAM_SCALE * set * (1 + breath) + (1 - set) * 70;
    const r = (19 + Math.sin(t * 2 + i * 1.7) * 2.5 * still) * (0.4 + set * 0.6);
    ctx.globalAlpha = fade * Math.min(1, set * 1.4) * 0.78;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(255,242,246,1)'); g.addColorStop(0.6, 'rgba(255,230,239,.7)'); g.addColorStop(1, 'rgba(255,230,239,0)');
    ctx.fillStyle = g; ellipse(ctx, x, y, r, r); ctx.fill();
  });
  // The paw print, faint and pink, comes in once the heart is nearly there.
  const pawIn = Math.min(1, Math.max(0, (k - 1) / 0.6));
  if (pawIn > 0) {
    const ps = (48 / 26) * (1 + breath), px = cx, py = cy + 10 + 8 * ps;
    ctx.globalAlpha = fade * pawIn * 0.75;
    ctx.fillStyle = '#f2759c';
    ellipse(ctx, px, py - 4.5 * ps, 5.8 * ps, 4.6 * ps); ctx.fill();
    for (const [tx, ty, r] of [[-7, -9.8, 2.1], [-2.5, -12.6, 2.3], [2.5, -12.6, 2.3], [7, -9.8, 2.1]]) { ellipse(ctx, px + tx * ps, py + ty * ps, r * ps, r * 1.2 * ps); ctx.fill(); }
  }
  ctx.restore();
};
