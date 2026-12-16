// ---------- "I'm here": when the other one opens the spring, their capybara gives a splash ----------
const hello = (name) => {
  const c = capyNamed(name);
  if (!c) return;
  const t = now(), h = headPoint(c);
  c.happy = 1;
  c.tagFrom = t; c.tagUntil = t + TAG_SECONDS + 0.4;
  addRipple(h.x, h.y, 0.9, t);
  setTimeout(() => addRipple(h.x, h.y, 0.55, now()), 260);
  for (let i = 0; i < 16; i++) {
    const a = rand(0, TAU), v = rand(60, 130);
    drops.push({ x: h.x + Math.cos(a) * 16, y: h.y + Math.sin(a) * 12, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, age: 0 });
  }
  if (navigator.vibrate) navigator.vibrate([10, 60, 10]);
  if (reduce) draw(t);
};

// ---------- Close by: you've been apart, and now you're within a kilometre ----------
// A little heart in both your colours rises between the two of you, once, and goes. It only counts
// readings from the last hour, and only after you've been at least 3 km apart, so a wobbly reading
// at home doesn't set it off again and again.
const CLOSE_SECONDS = 3.2;
let closeAt = -99;
const closeBy = (near) => {
  if (!near || !Number.isFinite(near.km) || Date.now() - near.at > 3600e3) return;
  if (near.km >= 3) { saved.set('nearArmed', '1'); return; }
  if (near.km >= 1) return;
  const armed = saved.get('nearArmed') === '1';
  saved.set('nearArmed', '0');
  if (!armed) return;
  const t = now();
  closeAt = t;
  for (const c of capys) c.happy = 1;
  const j = capyNamed('Jonny'), e = capyNamed('Ellis');
  if (j && e) {
    const a = headPoint(j), b = headPoint(e), mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 - 34 };
    for (let i = 0; i < 5; i++) hearts.push({ x: mid.x + rand(-26, 26), y: mid.y + rand(-6, 14), vx: rand(-18, 18), age: -0.15 - i * 0.12, big: i % 2 === 0 });
  }
  if (navigator.vibrate) navigator.vibrate([10, 60, 10]);
  if (reduce) { closeAt = t - 1.2; draw(t); setTimeout(() => draw(now()), CLOSE_SECONDS * 1000); }
};
const drawCloseBy = (t) => {
  const k = t - closeAt, j = capyNamed('Jonny'), e = capyNamed('Ellis');
  if (k < 0 || k > CLOSE_SECONDS || !j || !e) return;
  const a = headPoint(j), b = headPoint(e), x = (a.x + b.x) / 2, base = (a.y + b.y) / 2;
  // Pops in with a little overshoot, beats twice, then drifts up and fades.
  const pop = Math.min(1, k / 0.45), over = k < 0.6 ? Math.sin(Math.min(1, k / 0.6) * Math.PI) * 0.18 : 0;
  const beat = reduce ? 0 : (k > 0.7 && k < 1.6 && (k - 0.7) % 0.45 < 0.12) ? 0.07 : 0;
  const s = 28 * (pop + over + beat), y = base - 34 - k * 14;
  ctx.save();
  ctx.globalAlpha = Math.min(1, (CLOSE_SECONDS - k) / 0.9);
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha *= 0.4;
  ctx.drawImage(glowSprite, x - s * 2.6, y - s * 2.8, s * 5.2, s * 5.2);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = Math.min(1, (CLOSE_SECONDS - k) / 0.9);
  // Each half in the colour of the one on that side.
  const left = a.x <= b.x ? j : e, right = left === j ? e : j;
  heartPath(ctx, x, y, s); ctx.fillStyle = left.tag; ctx.fill();
  ctx.save(); heartPath(ctx, x, y, s); ctx.clip(); ctx.fillStyle = right.tag; ctx.fillRect(x, y - s * 2, s * 2, s * 3); ctx.restore();
  ctx.fillStyle = 'rgba(255,255,255,.55)'; ellipse(ctx, x - s * 0.42, y - s * 0.62, s * 0.13, s * 0.2, -0.6); ctx.fill();
  heartPath(ctx, x, y, s); ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.stroke();
  ctx.restore();
};
