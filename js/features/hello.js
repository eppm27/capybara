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

