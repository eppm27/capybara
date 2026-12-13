// ---------- Good night: late at night, with the spring open on both phones ----------
// They curl up together on the nap mat, and fireflies gather round them.
let together = false, goodnight = false, napForNight = false, nightGlow = 0;
const lateNight = () => { const h = new Date().getHours(); return h >= 22 || h < 4 || new URLSearchParams(location.search).has('late'); };
const nightFlies = Array.from({ length: 14 }, (_, i) => ({ a: rand(0, TAU), r: rand(40, 140), speed: rand(0.12, 0.3) * (i % 2 ? 1 : -1), phase: rand(0, TAU), size: rand(24, 34) }));
const checkGoodnight = () => {
  const was = goodnight, t = now();
  goodnight = together && lateNight();
  if (napForNight && activity !== 'nap') napForNight = false;
  if (goodnight && !was && activity !== 'nap') { setActivity('nap', t); napForNight = true; }
  if (!goodnight && was && napForNight) { setActivity('nap', t); napForNight = false; }
};
const updateNight = (t, dt) => {
  nightGlow += ((goodnight ? 1 : 0) - nightGlow) * Math.min(1, dt * 0.6);
  for (const f of nightFlies) f.a += f.speed * dt;
};
const drawNightFlies = (t) => {
  if (nightGlow < 0.02) return;
  const cx = (CORNERS.nap.at.x + CORNERS.nap.prop.x) / 2 + 40, cy = (CORNERS.nap.at.y + CORNERS.nap.prop.y) / 2 - 30;
  for (const f of nightFlies) {
    const x = cx + Math.cos(f.a) * f.r * 1.4, y = cy + Math.sin(f.a) * f.r * 0.7 + Math.sin(t * 1.1 + f.phase) * 8;
    ctx.globalAlpha = nightGlow * (0.35 + 0.65 * Math.max(0, Math.sin(t * 1.6 + f.phase)) ** 2);
    ctx.drawImage(flySprite, x - f.size / 2, y - f.size / 2, f.size, f.size);
  }
};
