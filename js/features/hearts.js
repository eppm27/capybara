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
  api('send').catch((err) => {
    // No signal: it waits, and goes on its own once there is.
    if (err.reason === 'offline') { queue('heart', { at: Date.now() }); return; }
    // It didn't go: a few grey hearts sink back into the water instead.
    const hh = headPoint(c);
    for (let i = 0; i < 3; i++) hearts.push({ ...viewAt(hh, rand(-12, 12), -(10)), vx: rand(-6, 6), age: -i * 0.15, grey: true, sink: true });
    if (reduce) draw(now());
  });
};
