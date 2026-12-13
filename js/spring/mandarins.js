// ---------- Mandarins in the water, and on heads ----------
const addMandarin = (x, y, drop, t) => {
  const m = { x, y, vx: 0, vy: 0, bob: rand(0, TAU), rot: rand(0, TAU), drop: reduce ? 1 : drop, alpha: 1, leaving: false };
  mandarins.push(m);
  const floating = mandarins.filter((o) => !o.leaving);
  if (floating.length > 7) floating[0].leaving = true;
  if (reduce) addRipple(x, y, 1, t);
  return m;
};

const dropMandarin = (x, y, t) => {
  const m = addMandarin(x, y, 0, t);
  // Both notice, unless they're busy in a corner; whoever gets there first is delighted.
  if (!activity) {
    for (const c of capys) c.goal = m;
    lastTouch = t;
  }
};

const headPoint = (c) => ({ x: c.x + Math.cos(c.a) * 10 * c.k, y: c.y + Math.sin(c.a) * 10 * c.k });
const bodyAt = (p) => capys.find((c) => {
  const dx = p.x - c.x, dy = p.y - c.y;
  const lx = (dx * Math.cos(c.a) + dy * Math.sin(c.a)) / c.k;
  const ly = (-dx * Math.sin(c.a) + dy * Math.cos(c.a)) / c.k;
  return ((lx + 30) / 62) ** 2 + (ly / 40) ** 2 <= 1;
});
const capyAt = (p) => capys.find((c) => {
  const h = headPoint(c);
  return Math.hypot(p.x - h.x, p.y - h.y) < 30 * c.k;
});

// How long a name tag shows under a capybara: when their heart arrives, or this phone joins as them.
const TAG_SECONDS = 2.6;
const landOnHead = (c, item, t) => {
  item.landed = true;
  c.squish = 1;
  const h = headPoint(c);
  addRipple(h.x, h.y, 0.5, t);
  if (c.stack.length === MAX_STACK) {
    // A full tower: a proud moment, then it wobbles and topples a few seconds later.
    c.happy = 1;
    c.toppleAt = t + 3.2;
    for (let i = 0; i < 6; i++) hearts.push({ ...viewAt(h, rand(-16, 16), -(6)), vx: rand(-14, 14), age: -i * 0.12 });
  }
};

const topple = (c, t) => {
  const h = headPoint(c);
  for (let i = 0; i < c.stack.length; i++) {
    const a = rand(0, TAU), r = rand(50, 78) * c.k;
    addMandarin(clamp(h.x + Math.cos(a) * r, 90, VW - 90), clamp(h.y + Math.sin(a) * r, 90, 510), 0.4 - i * 0.15, t);
  }
  c.stack = [];
  c.toppleAt = 0;
};

// Every mandarin hops into the basket, one after another; towers come down off their heads too.
const clearIntoBasket = (t) => {
  for (const c of capys) {
    const h = headPoint(c);
    c.stack.forEach(() => mandarins.push({ x: h.x, y: h.y, vx: 0, vy: 0, bob: rand(0, TAU), rot: rand(0, TAU), drop: 1, alpha: 1, leaving: false }));
    c.stack = [];
    c.toppleAt = 0;
    c.goal = null;
  }
  let order = 0;
  for (const m of mandarins) {
    if (m.flying || m.leaving) continue;
    m.flying = true;
    m.fromX = m.x; m.fromY = m.y;
    m.fly = -order * 0.12;
    order += 1;
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU, v = rand(60, 90);
    sparkles.push({ ...viewAt(BASKET, 0, 0), vx: Math.cos(a) * v, vy: Math.sin(a) * v, age: 0 });
  }
  if (reduce) { mandarins = []; basketHeld = Math.min(5, order); basketUntil = t + 4; }
};

const stackOn = (c, t) => {
  if (activity === 'gym') {
    // Mid-workout there's no room for mandarins up there, so a tap is a little cheer instead.
    const h = headPoint(c);
    c.happy = 1;
    for (let i = 0; i < 3; i++) hearts.push({ ...viewAt(h, rand(-12, 12), -(8)), vx: rand(-10, 10), age: -i * 0.12 });
    return;
  }
  if (c.stack.length >= MAX_STACK) {
    topple(c, t);
    return;
  }
  const item = { drop: reduce ? 1 : 0, rot: rand(0, TAU), landed: false };
  c.stack.push(item);
  if (reduce) landOnHead(c, item, t);
};
