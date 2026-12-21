// These moments live on this phone. They never send a heart or interrupt a game.
const idleSpring = (() => {
  let driftUntil = 0, boop = 0, splashes = [];
  const splash = (c, t) => {
    const h = headPoint(c);
    c.happy = c.squish = 1;
    addRipple(h.x, h.y, .65, t);
    for (let i = 0; i < 6; i++) {
      const a = c.a + rand(-1, 1);
      drops.push({ x: h.x + 40 * Math.cos(a), y: h.y + 40 * Math.sin(a),
        vx: 64 * Math.cos(a), vy: 64 * Math.sin(a) - 55, age: 0 });
    }
  };
  const cuddle = (t) => {
    boop = 0;
    if (activity || pawsNow(t) || weather.kind === 'storm' || capys.some((c) => c.goal)) {
      driftUntil = 0;
      splashes = [];
      return true;
    }
    // Sometimes one sends a little ripple across and the other answers.
    if (splashes.length && t >= splashes[0].at) {
      const { who, at } = splashes.shift();
      if (t - at < .3 && !hold && !picker) splash(who, t);
    }
    if (t < driftUntil || t - lastTouch <= CUDDLE_AFTER) return false;
    if (!pair || !capys.every((c) => c.snug)) return true;
    // Let them settle, turn nose to nose, then paddle off for a little while.
    if (!pair.boopAt) {
      pair.boopAt = t + rand(4, 8);
      pair.partAt = pair.boopAt + rand(7, 15);
    }
    const age = t - pair.boopAt;
    if (age > 0 && age < 2.6) {
      boop = Math.sin(Math.PI * age / 2.6) ** 2;
      if (age >= 1.15 && !pair.boopDone) {
        pair.boopDone = true;
        for (const c of capys) c.happy = 1;
        hearts.push({ ...viewAt(pair, 0, 24), vx: 0, age: 0, big: true });
        addRipple(pair.x, pair.y + 24, .32, t);
        pair.heartAt = t + 3;
      }
    }
    if (t < pair.partAt || hold || picker) return true;
    driftUntil = t + rand(10, 18);
    if (Math.random() < .6) {
      const first = Math.random() < .5 ? 0 : 1;
      splashes = [{ who: capys[first], at: t + 1 }, { who: capys[1 - first], at: t + 2.2 }];
    }
    for (const c of capys) {
      const side = c === pair.left ? -1 : 1;
      c.wander = { x: clamp(c.x + side * rand(80, 140), BOUNDS.x0, BOUNDS.x1), y: rand(210, 390) };
      c.nextWander = driftUntil;
    }
    return false;
  };
  // The nose is 40 units in front of the neck. Lean back a little as the
  // heads turn, so the differently sized muzzles meet at the same point.
  const lean = (c) => {
    if (!boop || !pair || activity) return;
    const side = c === pair.left ? -1 : 1;
    const face = Math.PI / 2 + side * 1.18;
    const dx = pair.x - c.x - Math.cos(face) * 40 * c.k;
    const dy = pair.y + 24 - c.y - Math.sin(face) * 40 * c.k;
    ctx.translate(dx * boop, dy * boop);
    ctx.rotate(angleTo(c.a, face) * boop);
  };

  // A breeze from a finger parts the nearest wisps. Velocity dies away on
  // its own, independent of how often this screen sends pointer events.
  const stir = (p) => {
    if (reduce) return;
    for (const w of steam) {
      const dx = w.x - p.x, dy = w.y - p.y, d = Math.hypot(dx, dy);
      const strength = 1 - d / (w.r + 55);
      if (strength <= 0) continue;
      w.gustX = strength * 165 * (dx / (d || 1));
      w.gustY = strength * (120 * dy / (d || 1) - 62);
    }
  };
  const moveSteam = (dt) => {
    const decay = Math.exp(-3 * dt);
    for (let i = 0; i < steam.length; i++) {
      const w = steam[i];
      w.age += dt;
      w.x += (w.vx + sky.wind * 30 + w.gustX) * dt;
      w.y += (w.vy + w.gustY) * dt;
      w.gustX *= decay;
      w.gustY *= decay;
      if (w.age > w.life) steam[i] = newPuff(false);
    }
  };

  // Just one visitor at a time, between showers and before dusk.
  let guest = null, next = rand(6, 13), kind = Math.floor(rand(0, 3));
  const visit = (t) => {
    if (reduce || weather.kind || xmasSnow() || light.sun < .65 || picker || pawsNow(t)) {
      guest = null;
      next = t + 5;
      return;
    }
    if (guest && t >= guest.start + guest.life) guest = null;
    if (t < next) return;
    kind = (kind + 1) % 3;
    guest = { kind, start: t, life: [11, 8, 6][kind], side: Math.random() < .5 ? 1 : -1, y: rand(145, 230) };
    next = t + guest.life + rand(22, 45);
  };
  const oval = (colour, ...args) => {
    ctx.fillStyle = colour;
    ellipse(ctx, ...args);
    ctx.fill();
  };
  const butterfly = (age) => {
    const spread = .62 + .37 * Math.sin(age * 18);
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.scale(1, spread * side);
      oval('#995d82', 3, 10, 9, 12, -.37);
      oval('#ffa6b5', 3, 10, 7, 10, -.37);
      oval('#995d82', -6, 8, 6, 8, .5);
      oval('#ffce83', -6, 8, 4.5, 6.5, .5);
      oval('#fff7dc', 6, 15, 2.6, 3);
      ctx.restore();
    }
    oval('#674758', 0, 0, 9, 2.2);
  };
  const dragonfly = (age) => {
    for (let i = 0; i < 7; i++) oval(i % 2 ? '#5292a5' : '#497388', -4 - i * 3, 0, 2.3, 2.3 - i * .16);
    for (const side of [-1, 1]) {
      for (const x of [-4, 4]) {
        oval('rgba(247,255,255,.85)', x, side * (11 + 2 * Math.sin(age * 48)), 3.8, 12, -side * x * .09);
        ctx.strokeStyle = '#71afba'; ctx.lineWidth = 1; ctx.stroke();
      }
      oval('#306275', 9, side * 2.6, 3.7, 3.7);
    }
    oval('#37b3bb', 2, 0, 7, 3.6);
  };
  const bird = (age) => {
    const flap = Math.sin(age * 12) * .42;
    for (const s of [-1, 1]) {
      oval('#516487', -16, s * 4, 10, 3.8, -s * .28);
      ctx.save();
      ctx.scale(1, s);
      ctx.rotate(flap);
      ctx.fillStyle = '#677ca3';
      ctx.beginPath(); ctx.moveTo(7, 4); ctx.quadraticCurveTo(7, 24, -23, 28);
      ctx.quadraticCurveTo(-13, 20, -10, 3); ctx.fill();
      oval('#abc9e7', -4, 11, 7, 11, .65);
      ctx.restore();
    }
    oval('#fdf0da', -2, 0, 15, 10);
    oval('#f5ac50', 19, 0, 6, 3);
    oval('#5e779d', 10, 0, 10, 10);
    for (const s of [-1, 1]) {
      oval('#ffbd99', 9, s * 8, 4, 2.6);
      oval('#352f46', 14, s * 5, 1.8, 1.8);
    }
  };
  const drawVisitor = (t) => {
    if (!guest) return;
    const { start, life, side, y, kind } = guest, age = t - start, f = age / life;
    if (f < 0 || f > 1) return;
    // Dragonflies hover between darts. Birds coast in a long, shallow arc.
    const u = kind === 1 ? f + Math.sin(f * TAU * 3) / (TAU * 3) : f;
    const x = VW / 2 + side * (u - .5) * (VW + 100);
    const h = y + 58 * Math.sin(Math.PI * f) + (kind === 2 ? 0 : 24 * Math.sin(age * 1.9));
    ctx.save();
    ctx.translate(x, h);
    ctx.scale(side, 1);
    ctx.rotate(.21 * Math.cos(f * Math.PI) + (kind === 2 ? 0 : .34 * Math.cos(age * 1.9)));
    [butterfly, dragonfly, bird][kind](age);
    ctx.restore();
  };
  return { cuddle, lean, stir, moveSteam, visit, drawVisitor };
})();
