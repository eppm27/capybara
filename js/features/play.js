// Drag your own capybara over for a cuddle, or a floating mandarin to a nose.
// Only the finished gesture travels. Each phone animates from its own positions.
const springPlay = (() => {
  let drag = null, cuddleUntil = 0, snack = null;
  const waiting = new Map();
  let retry = null;
  // With motion reduced there is no animation loop to retire the hearts.
  const sparkle = (h) => {
    hearts.push(h);
    if (!reduce) return;
    setTimeout(() => {
      hearts = hearts.filter((other) => other !== h);
      if (!document.hidden) draw(now());
    }, 1900);
  };
  const nose = (c) => viewAt(c, Math.cos(c.a) * c.k * 39, Math.sin(c.a) * c.k * 39);
  const feedTarget = (p) => capys.find((c) => {
    const n = nose(c);
    return Math.hypot(n.x - p.x, n.y - p.y) < 60;
  });
  const cuddle = (t) => {
    if (activity) return;
    cuddleUntil = t + 15;
    pair = makePair();
    for (const c of capys) {
      c.goal = null;
      c.happy = 1;
      if (reduce) {
        const spot = pairSpot(c);
        c.x = spot.x; c.y = spot.y; c.a = spot.face; c.snug = true;
      }
      sparkle({ ...viewAt(headPoint(c), 0, -30), age: .35, vx: 0, big: true });
    }
  };
  const feed = (c, t) => {
    c.happy = 1;
    c.goal = null;
    snack = { c, start: t };
    const n = nose(c);
    if (reduce) sparkle({ ...viewAt(n, 0, -35), age: .35, vx: 0 });
    else for (let i = 0; i < 4; i++) sparkle({ ...viewAt(n, rand(-16, 16), -8), age: -i * .17, vx: rand(-7, 7) });
  };
  const share = (kind) => {
    if (paired()) api('play', { kind }).catch(() => {});
  };
  const deliver = () => {
    clearTimeout(retry);
    if (document.hidden) return;
    for (const [kind, item] of waiting) {
      if (now() > item.until) { waiting.delete(kind); continue; }
      if (drag || hold || pawsNow(now()) || (kind === 'cuddle' && activity)) continue;
      waiting.delete(kind);
      if (kind === 'feed') feed(capyNamed(me), now());
      else cuddle(now());
      if (reduce) draw(now());
    }
    if (waiting.size) retry = setTimeout(deliver, 600);
  };
  const receive = (event) => {
    if (!event || event.from === me || !['feed', 'cuddle'].includes(event.kind)) return;
    const key = 'play.seen.' + event.kind;
    if (event.at <= Number(saved.get(key))) return;
    saved.set(key, String(event.at));
    waiting.set(event.kind, { until: now() + 30 });
    deliver();
  };
  document.addEventListener('visibilitychange', deliver);
  const pickFruit = (e, p) => {
    const m = mandarins.find((item) => !item.flying && !item.leaving && item.drop === 1 && Math.hypot(item.x - p.x, item.y - p.y) < 32);
    if (!m || drag || hold) return false;
    drag = { id: e.pointerId, m, origin: p };
    try { pond.setPointerCapture(e.pointerId); } catch {}
    return true;
  };
  const move = (e, p) => {
    if (!drag && hold && !hold.done && hold.id === e.pointerId && !activity && !pawsNow(now()) &&
        hold.capy.name === me && Math.hypot(p.x - hold.x, p.y - hold.y) > 30) {
      drag = { id: hold.id, c: hold.capy, other: capys.find((c) => c !== hold.capy) };
      hold = null;
      pair = null;
      for (const c of capys) c.goal = null;
    }
    if (!drag || drag.id !== e.pointerId) return;
    const { m, c, other } = drag;
    if (m) {
      m.x = clamp(p.x, 60, VW - 60);
      m.y = clamp(p.y, 60, VH - 60);
      m.vx = m.vy = 0;
    } else {
      const dx = p.x - other.x, dy = p.y - other.y, distance = Math.hypot(dx, dy);
      if (distance > 5) c.a = Math.atan2(-dy, -dx);
      const gap = Math.max(130, distance);
      c.x = clamp(other.x - Math.cos(c.a) * gap, BOUNDS.x0, BOUNDS.x1);
      c.y = clamp(other.y - Math.sin(c.a) * gap, BOUNDS.y0, BOUNDS.y1);
      c.vx = c.vy = 0;
      drag.ready = distance < 148;
    }
    if (reduce) draw(now());
  };
  const end = (e, cancel) => {
    if (!drag || e.pointerId !== drag.id) return;
    const { m, ready, origin } = drag, p = toPond(e), t = now();
    drag = null;
    pickedAt = performance.now();
    if (cancel) return;
    if (m) {
      const c = feedTarget(p);
      if (c && Math.hypot(p.x - origin.x, p.y - origin.y) > 18) {
        mandarins = mandarins.filter((other) => other !== m);
        feed(c, t);
        if (c.name !== me) share('feed');
      } else if (Math.hypot(p.x - origin.x, p.y - origin.y) <= 18) dropMandarin(m.x, m.y, t);
      else addRipple(m.x, m.y, .4, t);
    } else if (ready) {
      cuddle(t);
      share('cuddle');
    }
    if (reduce) draw(t);
  };
  addEventListener('pointerup', (e) => end(e, false));
  addEventListener('pointercancel', (e) => end(e, true));
  const chew = (c, t) => {
    if (snack?.c !== c || t - snack.start > 1.8) return 0;
    return reduce ? 1 : Math.sin((t - snack.start) * 6) ** 2;
  };
  const drawPlay = (t) => {
    if (drag?.m) mandarin(drag.m, t);
    if (drag?.ready) {
      const h = headPoint(drag.other);
      ctx.fillStyle = '#ff92af'; heartPath(ctx, h.x, h.y - 56, 17); ctx.fill();
    }
    if (!snack || t - snack.start >= 1.8) return;
    const h = nose(snack.c), f = reduce ? .5 : (t - snack.start) / 1.8;
    ctx.save();
    ctx.translate(h.x, h.y);
    const scale = 1 - f * .95;
    ctx.scale(scale, scale);
    mandarinBody();
    ctx.restore();
  };
  return { pickFruit, move, receive, drawPlay, chew, grabbed: (o) => drag?.m === o || drag?.c === o,
    holding: () => !!drag, reset: () => { drag = null; }, cuddling: (t) => t < cuddleUntil };
})();
