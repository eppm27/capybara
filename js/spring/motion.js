// ---------- Motion ----------
const current = (x, y) => {
  // A slow swirl around the middle of the spring, so floating things drift.
  const dx = x - VW / 2, dy = y - VH / 2, d = Math.hypot(dx, dy) || 1;
  return { x: (-dy / d) * 4, y: (dx / d) * 3 };
};

const angleTo = (from, to) => {
  let d = to - from;
  while (d > Math.PI) d -= TAU;
  while (d < -Math.PI) d += TAU;
  return d;
};

// Lily pads floating in the spring, which the capybaras swim round rather than through, and which
// mandarins bump off: the lucky mandarin's, the letter's, and the cake's on a party day (or the
// present's on Christmas Day, and the Christmas tree's island).
const floaters = (t) => {
  const list = [{ x: LUCKY.x, y: LUCKY.y, r: 40 }, { ...letterAt(t), r: 38 }];
  // The cake stands up off its pad, so it keeps a little more room, higher up.
  if (party || presentHere()) { const c = cakeSpot(t); list.push({ x: c.x, y: c.y - 8, r: 44 }); }
  // The tree stands tall off its island, so its top keeps some room too.
  if (festive) list.push({ x: TREE.x, y: TREE.y - 6, r: 50 }, { x: TREE.x, y: TREE.y - 62, r: 38 });
  // A festival's island (the same spot), and higher up when what's on it stands tall.
  list.push(...festivalRoom());
  // New Year's lantern, and the scroll on the cake's pad.
  if (lanternHere()) list.push({ x: LANTERN.x, y: LANTERN.y - 20, r: 48 });
  if (yearScrollHere()) { const c = cakeSpot(t); list.push({ x: c.x, y: c.y - 6, r: 42 }); }
  return list;
};
const clearOf = (list, x, y, room) => list.every((f) => Math.hypot(x - f.x, y - f.y) > f.r + room);
// A capybara, for keeping clear: its head, the middle of its body and its back end, as circles
// along its length (each [how far forward, how wide], scaled by its size).
const BODY = [[10, 22], [-30, 30], [-66, 24]];

// Current bends round lily pads and the swimmers. Spread the leaves out a
// little as they reach a bank, instead of collecting at one exact point.
const driftAround = (leaf, x, y, room, dt) => {
  const dx = leaf.x - x, dy = leaf.y - y;
  if (Math.abs(dx) >= room || Math.abs(dy) >= room) return;
  const d = Math.hypot(dx, dy);
  if (d >= room) return;
  const push = Math.min(44, (room - d) * 1.8) * dt;
  leaf.x += d ? dx * push / d : push;
  leaf.y += d ? dy * push / d : 0;
};

let spoutTimer = 0, potPuffAt = 0, potHeartAt = 0;
const update = (t, dt) => {
  const pads = floaters(t);
  const nap = activity === 'nap';
  for (const c of capys) {
    // Busy in a corner, or holding paws, they let the mandarins float by.
    if (activity || pawsNow(t) || (c.goal && (c.goal.leaving || c.goal.flying || !mandarins.includes(c.goal)))) c.goal = null;
  }
  // They settle together while busy in a corner, and cuddle whenever the spring has been quiet for a
  // while, or there's a storm.
  if (idleSpring.cuddle(t) && !capys.some((c) => c.goal || springPlay.grabbed(c))) {
    if (!pair) {
      pair = makePair(t);
      idleSpring.approach(t);
    }
  } else {
    pair = null;
  }
  for (const c of capys) {
    if (springPlay.grabbed(c)) continue;
    const spot = pair && pairSpot(c);
    if (!c.wander || (!c.goal && !spot && t > c.nextWander)) {
      // Somewhere to swim to that isn't on top of a lily pad.
      for (let i = 0; i < 12; i++) {
        c.wander = { x: rand(BOUNDS.x0 + 40, BOUNDS.x1 - 40), y: rand(BOUNDS.y0 + 30, BOUNDS.y1 - 30) };
        if (clearOf(pads, c.wander.x, c.wander.y, 60 * c.k)) break;
      }
      c.nextWander = t + rand(6, 11);
    }
    const target = c.goal && c.goal.drop >= 1 ? c.goal : spot || c.wander;
    const dx = target.x - c.x, dy = target.y - c.y;
    const dist = Math.hypot(dx, dy) || 1;
    // Holding paws, they hurry to each other.
    const speed = c.goal ? 34 : activity ? clamp(dist * .48, 54, 112) : spot ? (pawsNow(t) || springPlay.cuddling(t) ? 48 : 16) : 12;
    let wx = (dx / dist) * speed * Math.min(1, dist / 70), wy = (dy / dist) * speed * Math.min(1, dist / 70);
    for (const o of capys) {
      if (o === c) continue;
      const ox = c.x - o.x, oy = c.y - o.y, od = Math.hypot(ox, oy) || 1;
      const room = pair ? pair.gap - 8 : 210;
      if (od < room) { wx += (ox / od) * (room - od) * 0.5; wy += (oy / od) * (room - od) * 0.5; }
    }
    // Round the lily pads: any part of the body that's over one is steered off it, and eased off
    // straight away too, so it slides round the pad's edge.
    let ex = 0, ey = 0;
    for (const f of pads) {
      for (const [along, wide] of BODY) {
        const bx = c.x + Math.cos(c.a) * along * c.k, by = c.y + Math.sin(c.a) * along * c.k;
        const ox = bx - f.x, oy = by - f.y, od = Math.hypot(ox, oy) || 1, over = f.r + wide * c.k - od;
        if (over > 0) { wx += (ox / od) * over * 1.5; wy += (oy / od) * over * 1.5; ex += (ox / od) * over; ey += (oy / od) * over; }
      }
    }
    c.vx += (wx - c.vx) * Math.min(1, dt * 0.9);
    c.vy += (wy - c.vy) * Math.min(1, dt * 0.9);
    const ease = Math.min(1, dt * 3);
    c.x = clamp(c.x + c.vx * dt + ex * ease, BOUNDS.x0, BOUNDS.x1);
    c.y = clamp(c.y + c.vy * dt + ey * ease, BOUNDS.y0, BOUNDS.y1);
    const moving = Math.hypot(c.vx, c.vy);
    // Settled in their spot once close, and only unsettled once properly away again, so hovering right
    // at the edge doesn't flick between the two every frame.
    c.snug = !!spot && dist < (c.snug ? 28 : 16);
    // The feet: the stroke moves on at a pace that follows their speed, and how hard they paddle eases
    // in and out rather than switching.
    const pace = Math.min(1, moving / 18);
    c.stroke = ((c.stroke || 0) + dt * (3 + pace * 3)) % (TAU * 1000);
    const kick = c.snug ? 0 : 0.12 + pace * 0.88;
    c.paddle = (c.paddle ?? kick) + (kick - (c.paddle ?? kick)) * Math.min(1, dt * 4);
    c.rest = (c.rest || 0) + ((c.snug ? 1 : 0) - (c.rest || 0)) * Math.min(1, dt * 2);
    const face = c.goal ? Math.atan2(dy, dx) : c.snug ? spot.face : moving > 3 ? Math.atan2(c.vy, c.vx) : c.a;
    c.a += angleTo(c.a, face) * Math.min(1, dt * 1.2);
    c.happy = Math.max(0, c.happy - dt * 0.4);
    c.squish = Math.max(0, c.squish - dt * 3);
    for (const item of c.stack) {
      if (item.drop < 1) item.drop = Math.min(1, item.drop + dt / 0.35);
      if (item.drop >= 1 && !item.landed) landOnHead(c, item, t);
    }
    if (c.toppleAt && t > c.toppleAt) topple(c, t);
    if (nap && c.snug && t > c.zAt) {
      // A small z, then bigger ones, drifting up and out to their own side; then a pause for breath.
      const h = headPoint(c), n = c.zN = ((c.zN || 0) + 1) % 4;
      if (n < 3) zs.push({ ...viewAt(h, (c === pair.left ? -14 : 14), -(44)), age: 0, s: 0.8 + n * 0.35, side: c === pair.left ? -1 : 1 });
      c.zAt = t + (n < 3 ? 0.8 : 1.4);
    }
    // Cooking: they take turns leaning in for a bite, then blush with a little heart.
    if (activity === 'cook' && c.snug && t > (c.nextBite || 0)) {
      c.biteAt = t;
      c.nextBite = t + rand(2.6, 3.8);
      c.happy = 1;
      const h = headPoint(c);
      hearts.push({ ...viewAt(h, rand(-6, 6), -(10)), vx: rand(-6, 6), age: -0.45 });
    }
    // Little pixel stars pop out of each controller while they play.
    if (activity === 'game' && c.snug && t > (c.pixelAt || 0)) {
      const hx = c.x + Math.cos(c.a) * CONTROLLER_REACH * c.k, hy = c.y + Math.sin(c.a) * CONTROLLER_REACH * c.k;
      const a = rand(0, TAU), v = rand(30, 55);
      pixels.push({ ...viewAt({ x: hx, y: hy }), vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20, age: 0, s: rand(5, 7), colour: PIXEL_COLOURS[Math.floor(rand(0, PIXEL_COLOURS.length))] });
      c.pixelAt = t + rand(0.3, 0.7);
    }
    // A couple of sweat drops fly off at the top of every rep.
    const lifting = activity === 'gym' && c.snug;
    const lift = lifting ? repLift(c, t) : 0;
    if (lift > 0.96 && !c.atTop) {
      c.atTop = true;
      const h = headPoint(c);
      for (let i = 0; i < 2; i++) { const a = c.a + Math.PI + rand(-1.2, 1.2); sweat.push({ ...viewAt(h, 0, -(6)), vx: Math.cos(a) * rand(30, 50), vy: Math.sin(a) * rand(30, 50) - 30, age: 0 }); }
    } else if (lift < 0.5) {
      c.atTop = false;
    }
    if (c.goal && c.goal.drop >= 1 && dist < 58 * c.k) {
      const m = c.goal;
      m.vx += (dx / dist) * 30; m.vy += (dy / dist) * 30;
      for (let i = 0; i < 3; i++) hearts.push({ ...viewAt(c, rand(-10, 10), -(10)), vx: rand(-8, 8), age: -i * 0.18 });
      c.happy = 1;
      for (const o of capys) if (o.goal === m) { o.goal = null; o.nextWander = t + rand(2, 4); }
    }
  }
  if (pair && (!activity || nap) && capys.every((c) => c.snug) && t > pair.heartAt) {
    hearts.push({ ...viewAt(pair, rand(-4, 4), 30), vx: rand(-4, 4), age: 0, big: true });
    pair.heartAt = t + (nap ? 4 : 2.4);
  }
  const together = pair && capys.every((c) => c.snug);
  cornerPlay.tick(t);
  if (activity === 'game' && together && t > roundEndsAt) {
    // A round is over: the winner cheers in a burst of pixels, and the other still gets a heart.
    const winner = capys[Math.floor(rand(0, capys.length))];
    const h = headPoint(winner);
    winner.happy = 1;
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU, v = rand(60, 95);
      pixels.push({ ...viewAt(h, 0, -(6)), vx: Math.cos(a) * v, vy: Math.sin(a) * v, age: 0, s: rand(6, 8.5), colour: PIXEL_COLOURS[i % PIXEL_COLOURS.length] });
    }
    const other = capys.find((c) => c !== winner);
    const o = headPoint(other);
    hearts.push({ ...viewAt(o, rand(-6, 6), -(10)), vx: rand(-6, 6), age: -0.3 });
    roundEndsAt = t + rand(5, 8);
  }
  if (activity === 'cook' && pair) trayAt = trayFrom(pair);
  tray = clamp(tray + (activity === 'cook' && pair && capys.some((c) => c.snug) ? dt * 0.8 : -dt * 1.5), 0, 1);
  for (const sp of sparkles) { sp.age += dt; sp.x += sp.vx * dt; sp.y += sp.vy * dt; sp.vx *= 1 - dt * 3; sp.vy *= 1 - dt * 3; }
  sparkles = sparkles.filter((sp) => sp.age < 0.7);
  // The pot: steam rises all the time it's cooking, and from the soup on the tray once it's out.
  const cooking = activity === 'cook';
  if (cooking && t > potPuffAt) {
    potPuffs.push({ x: POT.x + rand(-12, 12), y: POT.y - 6, r: rand(22, 34), age: 0, vx: rand(-6, 2) });
    if (tray > 0.5 && trayAt) {
      // The bowl sits 14 units (12, scaled) to one side of the tray's middle.
      const bx = trayAt.x + Math.sin(trayAt.face) * 14, by = trayAt.y - Math.cos(trayAt.face) * 14;
      potPuffs.push({ x: bx + rand(-5, 5), y: by - 4, r: rand(9, 14), age: 0, vx: rand(-4, 4) });
    }
    potPuffAt = t + 0.35;
    if (capys.every((c) => c.snug) && t > potHeartAt) {
      hearts.push({ ...viewAt(POT, rand(-8, 8), -(18)), vx: rand(-6, 6), age: 0 });
      potHeartAt = t + 2.6;
    }
  }
  for (const p of potPuffs) { p.age += dt; p.y -= dt * 26; p.x += p.vx * dt; p.r += dt * 10; }
  potPuffs = potPuffs.filter((p) => p.age < 2.2);
  for (const d of sweat) { d.age += dt; d.x += d.vx * dt; d.y += d.vy * dt; d.vy += 120 * dt; }
  sweat = sweat.filter((d) => d.age < 0.6);
  for (const px of pixels) { px.age += dt; px.x += px.vx * dt; px.y += px.vy * dt; px.vx *= 1 - dt * 2.5; px.vy *= 1 - dt * 2.5; }
  pixels = pixels.filter((px) => px.age < 0.9);
  for (const m of mandarins) {
    if (springPlay.grabbed(m)) continue;
    if (m.flying) {
      m.fly += dt / 0.6;
      if (m.fly >= 1 && m.alpha > 0) {
        m.alpha = 0;
        basketHeld = Math.min(5, basketHeld + 1);
        basketUntil = t + 4;
        addRipple(BASKET.x, BASKET.y - 30, 0.3, t);
      }
      continue;
    }
    if (m.drop < 1) {
      m.drop = Math.min(1, m.drop + dt / 0.35);
      if (m.drop >= 1) {
        addRipple(m.x, m.y, 1, t);
        for (let i = 0; i < 9; i++) { const a = rand(0, TAU), v = rand(40, 90); drops.push({ x: m.x, y: m.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, age: 0 }); }
      }
      continue;
    }
    const cur = current(m.x, m.y);
    m.vx += (cur.x - m.vx) * dt * 0.3; m.vy += (cur.y - m.vy) * dt * 0.3;
    m.x += m.vx * dt; m.y += m.vy * dt; m.rot += m.vx * dt * 0.01;
    if (m.x < 90 || m.x > VW - 90) { m.vx *= -0.6; m.x = clamp(m.x, 90, VW - 90); }
    if (m.y < 90 || m.y > 510) { m.vy *= -0.6; m.y = clamp(m.y, 90, 510); }
    for (const c of capys) {
      const ox = m.x - c.x, oy = m.y - c.y, od = Math.hypot(ox, oy) || 1, min = 46 * c.k;
      if (od < min) { m.x = c.x + (ox / od) * min; m.y = c.y + (oy / od) * min; }
    }
    for (const f of pads) {
      const ox = m.x - f.x, oy = m.y - f.y, od = Math.hypot(ox, oy) || 1, min = f.r + 16;
      if (od < min) { m.x = f.x + (ox / od) * min; m.y = f.y + (oy / od) * min; }
    }
    if (m.leaving) m.alpha -= dt;
  }
  if (mandarins.some((m) => m.alpha <= 0)) { mandarins = mandarins.filter((m) => m.alpha > 0); }
  for (const b of blossoms) {
    const cur = current(b.x, b.y);
    b.x += (cur.x * 1.3 + sky.wind * 5) * dt; b.y += cur.y * dt * 1.3; b.rot += b.vr * dt;
    for (const p of pads) driftAround(b, p.x, p.y, p.r + b.size + 15, dt);
    for (const c of capys) {
      const ax = Math.cos(c.a), ay = Math.sin(c.a);
      const along = clamp((b.x - c.x) * ax + (b.y - c.y) * ay, -66 * c.k, 10 * c.k);
      driftAround(b, c.x + ax * along, c.y + ay * along, 33 * c.k + b.size, dt);
    }
    for (const other of blossoms) if (other !== b) driftAround(b, other.x, other.y, b.size + other.size + 14, dt);
    b.x = clamp(b.x, 100, VW - 100); b.y = clamp(b.y, 100, 500);
    if (b.leaving) b.alpha -= dt * 0.5;
  }
  if (blossoms.some((b) => b.alpha <= 0)) blossoms = blossoms.filter((b) => b.alpha > 0);
  // In the wind, petals (or the season's leaves or snow) blow sideways across the spring, even in summer.
  // On Christmas Day, once the present's open, it snows.
  const windy = sky.wind > 0 && !weather.kind, snowing = weather.kind === 'snow' || xmasSnow();
  // In cherry blossom time, pink petals fall all day.
  const petals = festivalPetals();
  const fallKind = snowing ? 'snow' : petals ? 'petal' : season.falling || (windy ? 'petal' : null);
  // Only one frame's worth at a time, so a slow or paused phone doesn't pile them up.
  if (nextFall < t - dt) nextFall = t - dt;
  while (fallKind && t > nextFall && !reduce) {
    const snow = fallKind === 'snow', real = snowing;
    falling.push({
      kind: fallKind, x: windy ? rand(0, VW * 0.6) : rand(60, VW - 60), y: rand(40, 520), vx: rand(-14, 8) + (windy ? rand(50, 80) * sky.wind : 0), vy: snow ? rand(6, 16) : rand(4, 12),
      age: 0, life: snow ? rand(2.5, 4.5) : rand(3, 4.5), size: snow ? (real ? rand(2.6, 4.6) : rand(1.6, 3.2)) : rand(6, 9),
      rot: rand(0, TAU), vr: rand(-1.4, 1.4), colour: (!snow && petals ? petals : season.colours)[Math.floor(rand(0, (!snow && petals ? petals : season.colours).length))],
    });
    nextFall += (real ? 0.06 / (weather.kind === 'snow' ? weather.strength : 0.5) : petals ? 0.4 : windy && fallKind !== 'snow' ? Math.min(season.every || 0.6, 0.6) : season.every) * rand(0.6, 1.4);
  }
  for (const f of falling) {
    f.age += dt;
    f.x += (f.vx + Math.sin(f.age * 1.8 + f.rot) * 12) * dt; f.y += f.vy * dt; f.rot += f.vr * dt;
    const w = toWorld(f);
    if (f.age >= f.life && f.kind !== 'snow' && w.x > 100 && w.x < VW - 100 && w.y > 100 && w.y < 500 && clearOf(pads, w.x, w.y, f.size + 10)) {
      // Landed on the water: it floats now, with a little ring.
      addRipple(w.x, w.y, 0.25, t);
      const b = newFloater(w.x, w.y, 0);
      b.color = f.colour; b.rot = f.rot; b.size = f.kind === 'leaf' ? f.size * 1.25 : f.size * 1.2;
      blossoms.push(b);
      const staying = blossoms.filter((o) => !o.leaving);
      if (staying.length > MAX_FLOATERS) staying[0].leaving = true;
    }
  }
  falling = falling.filter((f) => f.age < f.life);
  idleSpring.moveSteam(dt);
  idleSpring.visit(t);
  for (const h of hearts) { h.age += dt; if (h.age > 0) { h.y += dt * (h.sink ? 16 : -34); h.x += h.vx * dt; } }
  for (const f of flights) { f.age += dt; f.y -= dt * (40 + f.age * 420); f.x += Math.sin(f.age * 7 + f.wob) * dt * 30; }
  flights = flights.filter((f) => f.y > -60);
  updateLucky(t, dt);
  updateNight(t, dt);
  updateBoats(t, dt, pads);
  updateWeather(t, dt);
  updateParty(t, dt);
  updateNewYear(t, dt);
  updateFestivals(t, dt);
  hearts = hearts.filter((h) => h.age < 1.8);
  for (const z of zs) { z.age += dt; z.y -= dt * 40; z.x += (z.side * 22 + Math.sin(z.age * 3) * 10) * dt; }
  zs = zs.filter((z) => z.age < 2.4);
  for (const d of drops) { d.age += dt; d.x += d.vx * dt; d.y += d.vy * dt; }
  drops = drops.filter((d) => d.age < 0.45);
  for (const f of flies) {
    f.x = clamp(f.x + Math.cos(t * f.speed + f.phase) * dt * 14, 110, VW - 110);
    f.y = clamp(f.y + Math.sin(t * f.speed * 1.3 + f.phase * 2) * dt * 10, 100, 500);
  }
  if (t > nextLightCheck) followClock(t);
  light = mixLight(light, goalLight, Math.min(1, dt * 1.5));
  if (basketHeld && t > basketUntil) basketHeld = 0;
  if (specialDay && t > signHeartAt) {
    hearts.push({ ...signHeart(14, -34), vx: rand(-10, 4), age: 0 });
    signHeartAt = t + 1.6;
  }
};

// Water pouring out of the bamboo's open end: it fills the mouth, runs out along the tube's line
// and curls down into the spring, with streaks sliding along it.
const spoutWater = (t) => {
  const ca = Math.cos(TUBE_ANGLE), sa = Math.sin(TUBE_ANGLE);
  const mx = TUBE.x1 - ca * 1.5, my = TUBE.y1 - sa * 1.5;
  const cx = TUBE.x1 + ca * 20, cy = TUBE.y1 + sa * 20;
  ctx.save();
  ctx.translate(TUBE.x1, TUBE.y1); ctx.rotate(TUBE_ANGLE);
  ctx.fillStyle = 'rgba(225,248,248,.9)'; ellipse(ctx, 0.8, 1.5, 2.6, 6.2); ctx.fill();
  ctx.restore();
  const stream = () => { ctx.beginPath(); ctx.moveTo(mx, my); ctx.quadraticCurveTo(cx, cy, SPOUT.x, SPOUT.y); };
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(220,246,246,.6)'; ctx.lineWidth = 11 + Math.sin(t * 9) * 1;
  stream(); ctx.stroke();
  ctx.strokeStyle = 'rgba(250,255,255,.85)'; ctx.lineWidth = 5;
  stream(); ctx.stroke();
  ctx.setLineDash([3, 9]); ctx.lineDashOffset = -t * 70;
  ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = 2;
  stream(); ctx.stroke();
  ctx.setLineDash([]);
};

// What's cooking: bubbles swell and pop in anything with broth or water, much busier while they're
// cooking, and steam rises from it.
let potLast = 0;
const pot = (t) => {
  const cooking = activity === 'cook';
  ctx.save();
  ctx.translate(POT.x, POT.y + 1);
  const dt = Math.min(0.1, Math.max(0, t - (potLast || t))); potLast = t;
  const d = DISH[dish];
  // Some dishes are tossed or turned every few seconds while they cook.
  if (d.every && cooking && t > tossAt + d.every) tossAt = t;
  d.pot(t, cooking ? 1 : 0);
  for (const b of d.wet ? bubbles : []) {
    b.k = ((b.k ?? b.phase) + dt * b.speed * (cooking ? 1.6 : 0.35)) % 1;
    const k = b.k;
    const r = Math.max(0, (cooking ? 4.5 : 2.6) * Math.sin(k * Math.PI));
    ctx.fillStyle = 'rgba(255,240,210,.85)'; ellipse(ctx, b.x, b.y, r, r * 0.9); ctx.fill();
    ctx.strokeStyle = 'rgba(214,130,70,.35)'; ctx.lineWidth = 1; ellipse(ctx, b.x, b.y, r, r * 0.9); ctx.stroke();
  }
  d.tool();
  ctx.restore();
  for (const p of potPuffs) {
    ctx.globalAlpha = Math.sin(Math.min(1, p.age / 2.2) * Math.PI) * 0.95;
    ctx.drawImage(steamSprite, p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
  }
  ctx.globalAlpha = 1;
};

// What's in the basket, its handle, and any mandarins on their way in, arcing up toward us and down.
const basket = (t) => {
  ctx.save();
  ctx.translate(BASKET.x, BASKET.y);
  rockTaps.wobble(BASKET, t);
  ctx.translate(-BASKET.x, -BASKET.y);
  basketBase(ctx);
  const fade = Math.min(1, (basketUntil - t) / 0.6);
  for (let i = 0; i < basketHeld; i++) {
    const a = i * 2.4, r = i ? 9 : 0;
    ctx.save();
    ctx.globalAlpha = Math.max(0, fade);
    ctx.translate(BASKET.x + Math.cos(a) * r, BASKET.y + Math.sin(a) * r * 0.8);
    ctx.rotate(a);
    ctx.scale(0.62, 0.62);
    mandarinBody();
    ctx.restore();
  }
  // Seen from above, the handle is a band arching across the middle.
  const handle = (dy) => { ctx.beginPath(); ctx.moveTo(BASKET.x - 35, BASKET.y + 2 + dy); ctx.quadraticCurveTo(BASKET.x, BASKET.y - 22 + dy, BASKET.x + 35, BASKET.y + 2 + dy); };
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(120,80,60,.18)'; ctx.lineWidth = 9; handle(5); ctx.stroke();
  ctx.strokeStyle = '#efcfa6'; ctx.lineWidth = 8; handle(0); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,250,240,.8)'; ctx.lineWidth = 2.5; handle(-1.5); ctx.stroke();
  // A pink bow tied where the handle meets the rim.
  ctx.fillStyle = '#f7a8c4';
  for (const s of [-1, 1]) { ellipse(ctx, BASKET.x - 30 + s * 6, BASKET.y - 4, 6.5, 4.5, s * 0.5); ctx.fill(); }
  ctx.fillStyle = '#f28cb1'; ellipse(ctx, BASKET.x - 30, BASKET.y - 4, 3, 3); ctx.fill();
  ctx.restore();
  for (const m of mandarins) {
    if (!m.flying || m.fly <= 0 || m.alpha <= 0) continue;
    const p = Math.min(1, m.fly), e = p * p * (3 - 2 * p), up = Math.sin(p * Math.PI);
    const x = m.fromX + (BASKET.x - m.fromX) * e, y = m.fromY + (BASKET.y - m.fromY) * e;
    softShadow(x + 6, y + 8, 18 * (1 - up * 0.4), 18 * (1 - up * 0.4), 0.5);
    ctx.save();
    ctx.translate(x, y - up * 70);
    ctx.rotate(m.rot + p * 4);
    ctx.scale(1 + up * 0.5 - p * 0.35, 1 + up * 0.5 - p * 0.35);
    mandarinBody();
    ctx.restore();
  }
};

// The number of days on the sign, shrunk to fit if it ever runs to four digits.
const drawSign = () => {
  const { days } = timeTogether();
  ctx.save();
  ctx.translate(SIGN.x, SIGN.y); ctx.rotate(0.1);
  // A pink painted board with a heart at the top (gold on the 100th day, the 200th and so on).
  const gold = signGold();
  ctx.drawImage(shadowSprite, -38, -38, 88, 90);
  ctx.fillStyle = gold ? '#ffd978' : '#ffd0de'; rrect(ctx, -33, -36, 66, 72, 15); ctx.fill();
  ctx.strokeStyle = gold ? 'rgba(190,140,40,.35)' : 'rgba(200,110,140,.25)'; ctx.lineWidth = 2; rrect(ctx, -33, -36, 66, 72, 15); ctx.stroke();
  ctx.fillStyle = gold ? '#fffaea' : '#fff6f8'; rrect(ctx, -27, -30, 54, 60, 11); ctx.fill();
  ctx.fillStyle = gold ? '#f2b93f' : '#f28cb1'; heartPath(ctx, 0, -18, 6); ctx.fill();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '600 28px Fredoka, Figtree, sans-serif';
  const fit = Math.min(1, 46 / ctx.measureText(String(days)).width);
  ctx.fillStyle = gold ? '#a36a0c' : '#b8466a';
  ctx.save(); ctx.translate(0, 3); ctx.scale(fit, fit); ctx.fillText(String(days), 0, 0); ctx.restore();
  ctx.font = '600 11px Fredoka, Figtree, sans-serif';
  ctx.fillStyle = '#987d8b';
  ctx.fillText(days === 1 ? 'day' : 'days', 0, 21);
  ctx.restore();
};

// Hearts from the sign rise from just under it when it's along the top of the screen, else from above it.
const signHeart = (spread, dy) => { const v = toView(SIGN); return { x: v.x + rand(-spread, spread), y: v.y + (v.y < 160 ? 46 : dy) }; };
// Tapped, the sign shows the whole count beside it, in a bubble that stays readable on a small screen.
const signBubble = (t) => {
  const left = signUntil - t;
  if (left <= 0) return;
  const shown = SIGN_SECONDS - left, pop = Math.min(1, shown / 0.18), fade = Math.min(1, left / 0.5);
  const { days, hours, minutes } = timeTogether();
  const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
  const line1 = `${plural(days, 'day')}, ${plural(hours, 'hour')}, ${plural(minutes, 'minute')}`;
  const line2 = 'since 17 Oct 2026, 4:11am';
  const fs = Math.min(26, 12 * pondPerPx), fs2 = fs * 0.8;
  ctx.font = `600 ${fs.toFixed(1)}px Fredoka, Figtree, sans-serif`;
  const w1 = ctx.measureText(line1).width;
  ctx.font = `500 ${fs2.toFixed(1)}px Fredoka, Figtree, sans-serif`;
  const w = Math.max(w1, ctx.measureText(line2).width) + fs * 1.4, h = fs * 1.4 + fs2 * 1.3 + fs * 0.6;
  // It opens toward the middle of the spring: below the sign when it's along the top, beside it
  // when it's down a side.
  const sv = toView(SIGN), dx = VW / 2 - sv.x, dy = VH / 2 - sv.y, slide = (1 - pop) * 10;
  let x, y;
  if (Math.abs(dx) / VW > Math.abs(dy) / VH) {
    x = clamp(dx < 0 ? sv.x - 46 - w + slide : sv.x + 46 - slide, 8, VW - w - 8);
    y = clamp(sv.y - h / 2, 8, VH - h - 8);
  } else {
    x = clamp(sv.x - w / 2, 8, VW - w - 8);
    y = dy > 0 ? sv.y + 50 - slide : sv.y - 50 - h + slide;
  }
  ctx.globalAlpha = 0.96 * fade * pop;
  ctx.fillStyle = '#ffffff'; rrect(ctx, x, y, w, h, Math.min(18, h / 2)); ctx.fill();
  ctx.strokeStyle = '#ffc2d5'; ctx.lineWidth = 2; rrect(ctx, x, y, w, h, Math.min(18, h / 2)); ctx.stroke();
  ctx.globalAlpha = fade * pop;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#b8466a';
  ctx.font = `600 ${fs.toFixed(1)}px Fredoka, Figtree, sans-serif`;
  ctx.fillText(line1, x + w / 2, y + fs * 0.3 + fs * 0.7);
  ctx.fillStyle = '#987d8b';
  ctx.font = `500 ${fs2.toFixed(1)}px Fredoka, Figtree, sans-serif`;
  ctx.fillText(line2, x + w / 2, y + h - fs * 0.3 - fs2 * 0.65);
  ctx.globalAlpha = 1;
};

const draw = (t) => {
  if (gl) {
    gl.uniform2f(uRes, water.width, water.height);
    gl.uniform1f(uTime, t);
    const arr = new Float32Array(32);
    ripples.forEach((r, i) => arr.set([r.x / VW, r.y / VH, r.t, r.s], i * 4));
    gl.uniform4fv(uRip, arr);
    gl.uniform3fv(uTint, light.tint);
    gl.uniform1f(uSun, light.sun);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  } else {
    // The painted fallback floor takes the same tint as the water would (deep blue at night).
    const flat = flatWater(light.tint);
    if (flat !== flatDim) { water.style.background = flat; flatDim = flat; }
  }
  worldTransform(ctx, scene.width, scene.height);
  ctx.clearRect(0, 0, VW, VH);
  for (const r of ripples) {
    const age = t - r.t;
    if (age < 0 || age > 2.4) continue;
    ctx.strokeStyle = `rgba(255,255,255,${(0.45 * (1 - age / 2.4) * Math.min(1, r.s * 1.4)).toFixed(3)})`;
    ctx.lineWidth = 1.6;
    ellipse(ctx, r.x, r.y, age * 132, age * 132); ctx.stroke();
  }
  for (const c of capys) softShadow(c.x + 18, c.y + 22, 70 * c.k, 46 * c.k, 0.9);
  for (const m of mandarins) if (m.drop >= 1 && !m.flying) softShadow(m.x + 10, m.y + 14, 20, 20, 0.7 * m.alpha);
  for (const b of blossoms) softShadow(b.x + 7, b.y + 9, b.size, b.size, 0.45 * b.alpha);
  if (glinting()) for (const g of glints) glint(g, t);
  for (const b of blossoms) blossom(b);
  for (const c of capys) capyUnderwater(c, t);
  drawTray(t);
  drawLetter(t);
  drawLucky(t);
  drawBoats(t);
  drawCake(t);
  drawPresent(t);
  drawTree(t);
  drawFestival(t);
  drawYearScroll(t);
  drawLantern(t);
  drawDuck(t);
  for (const m of mandarins) if (!m.flying && !springPlay.grabbed(m)) mandarin(m, t);
  for (const c of capys) capyHead(c, t);
  idleSpring.drawBloom(t);
  springPlay.drawPlay(t);
  cornerPlay.draw(t);
  ctx.fillStyle = 'rgba(255,255,255,.8)';
  for (const d of drops) {
    const size = Math.max(0, 2.2 * (1 - d.age / 0.45));
    ellipse(ctx, d.x, d.y, size, size); ctx.fill();
  }
  // Where the spout's water lands: a churning white splash.
  ctx.fillStyle = 'rgba(255,255,255,.5)';
  ellipse(ctx, SPOUT.x, SPOUT.y, 11 + Math.sin(t * 7) * 2, 8 + Math.cos(t * 6) * 1.5); ctx.fill();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(rim, 0, 0);
  worldTransform(ctx, scene.width, scene.height);
  spoutWater(t);
  pot(t);
  basket(t);
  drawSign();
  drawNotepad(t);
  drawWardrobe(t);
  drawSuitcase(t);
  if (party) drawBunting(t);
  idleSpring.drawVisitor(t);
  drawClouds();
  drawMist(t);
  // Evening and night: a veil over everything already drawn, then lantern light and fireflies on top.
  const [vr, vg, vb, va] = light.veil;
  if (va > 0.005) {
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = `rgba(${vr | 0},${vg | 0},${vb | 0},${va.toFixed(3)})`;
    ctx.fillRect(0, 0, VW, VH);
  }
  ctx.globalCompositeOperation = 'lighter';
  if (light.glow > 0.01) {
    for (const L of LANTERNS) {
      const flicker = 0.92 + Math.sin(t * 7 + L.x) * 0.05 + Math.sin(t * 11.3 + L.y) * 0.03;
      ctx.globalAlpha = light.glow * 0.5 * flicker;
      ctx.drawImage(glowSprite, L.x - 140, L.y - 140, 280, 280);
      ctx.globalAlpha = light.glow * 0.9 * flicker;
      ctx.drawImage(glowSprite, L.x - 34, L.y - 34, 68, 68);
    }
  }
  if (light.flies > 0.02) {
    const pads = floaters(t);
    for (const f of flies) {
      let visibility = 1;
      for (const p of pads) visibility = Math.min(visibility, Math.max(0, (Math.hypot(f.x - p.x, f.y - p.y) - p.r) / 26));
      ctx.globalAlpha = light.flies * visibility * Math.max(0, Math.sin(t * 1.3 + f.phase)) ** 2;
      ctx.drawImage(flySprite, f.x - 14, f.y - 14, 28, 28);
    }
  }
  drawTreeGlow(t);
  drawFestivalGlow(t);
  drawLanternGlow(t);
  drawFireworks();
  drawNightFlies(t);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  if (festive && !party) drawBunting(t);
  rockTaps.draw(t);
  // From here on, the screen's own way up.
  viewTransform(ctx, scene.width, scene.height);
  ctx.fillStyle = 'rgba(200,236,255,.95)';
  for (const d of sweat) {
    const size = Math.max(0, 2.6 * (1 - d.age / 0.6));
    ellipse(ctx, d.x, d.y, size, size * 1.3); ctx.fill();
  }
  // Pixel stars stay square and upright, like the ones on a game screen.
  for (const px of pixels) {
    const life = 1 - px.age / 0.9, size = px.s * (0.6 + 0.4 * life);
    ctx.globalAlpha = Math.min(1, life * 1.6);
    ctx.fillStyle = px.colour;
    ctx.fillRect(px.x - size / 2, px.y - size / 2, size, size);
    ctx.fillStyle = 'rgba(255,255,255,.7)';
    ctx.fillRect(px.x - size / 2, px.y - size / 2, size / 3, size / 3);
  }
  ctx.globalAlpha = 1;
  for (const h of hearts) if (h.age > 0) heart(h);
  for (const f of flights) flight(f);
  holdHeart(t);
  for (const z of zs) sleepyZ(z);
  drawPaws(t);
  drawFestivalTop(t);
  drawFlowerDrop(t);
  for (const sp of sparkles) sparkle(sp);
  for (const f of falling) fallingThing(f);
  drawRain(t);
  drawConfetti(t);
  drawCountdown();
  for (const c of capys) moodBubble(c, t);
  for (const c of capys) travelTicket(c, t);
  for (const c of capys) farCloud(c, t);
  for (const c of capys) nameTag(c, t);
  signBubble(t);
  drawPicker(t);
  drawFlash(t);
  const brightness = (light.tint[0] + light.tint[1] + light.tint[2]) / 3;
  for (const p of steam) {
    ctx.globalAlpha = Math.min(1, Math.sin(Math.min(1, p.age / p.life) * Math.PI) * 0.5 * (0.4 + 0.6 * Math.min(1, brightness)) * season.steam);
    ctx.drawImage(steamSprite, p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
  }
  ctx.globalAlpha = 1;
};
