// Holding the other one: a heart above their head fills up, and once it's full the heart is sent.
// Holding your own capybara sends nothing; the faces to pick a mood from fan out instead.
// A quick tap still stacks a mandarin on their head, as it always has.
const HOLD_SECONDS = 0.6;
let hold = null;
const holdHeart = (t) => {
  if (!hold || hold.done || (paired() && hold.capy.name === me)) return;
  const held = t - hold.start;
  if (held < 0.12) return;
  const fill = Math.min(1, (held - 0.12) / (HOLD_SECONDS - 0.12));
  const h = toView(headPoint(hold.capy)), x = h.x, y = h.y - 38 * hold.capy.k, s = 13;
  ctx.save();
  heartPath(ctx, x, y, s);
  ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fill();
  ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.stroke();
  heartPath(ctx, x, y, s);
  ctx.clip();
  const top = y - s * 1.05, bottom = y + s * 0.4;
  ctx.fillStyle = '#f26e96';
  ctx.fillRect(x - s * 1.2, bottom - (bottom - top) * fill, s * 2.4, (bottom - top) * fill);
  ctx.restore();
};
// A hold can start on their head or their body. A quick tap on the head still stacks a mandarin,
// and a quick tap on the body plays along once they're settled in a corner.
const startHold = (capy, e, p, t, onBody) => {
  hold = { capy, id: e.pointerId, x: p.x, y: p.y, start: t, done: false, onBody };
  try { pond.setPointerCapture(e.pointerId); } catch {}
  const mine = hold;
  setTimeout(() => {
    if (hold !== mine) return;
    mine.done = true;
    if (paired() && capy.name === me) { openPicker(capy); return; }
    if (navigator.vibrate) navigator.vibrate(20);
    if (paired()) sendLove(capy);
    else if (reduce) draw(now());
  }, HOLD_SECONDS * 1000);
};
const endHold = (e, cancelled) => {
  if (!hold || e.pointerId !== hold.id) return;
  const { capy, done, onBody, x, y } = hold;
  hold = null;
  if (cancelled) return;
  // Sliding onto a face and letting go picks it.
  const spot = picker && done && pickAt(toViewPt(e));
  if (spot) { choose(spot); pickedAt = performance.now(); return; }
  // The setup opens once the finger lifts, so the end of the hold can't land in it.
  if (done) { if (!paired()) openPair(); }
  else if (onBody) {
    const t = now();
    if (!cornerPlay.tap(capy, t)) dropMandarin(clamp(x, 90, VW - 90), clamp(y, 90, 510), t);
  }
  else stackOn(capy, now());
  if (reduce) draw(now());
};
addEventListener('pointerup', (e) => endHold(e, false));
addEventListener('pointercancel', (e) => endHold(e, true));

const near = (p, spot) => Math.hypot(p.x - spot.x, p.y - spot.y) < spot.hit;
// The letter opens on a whole tap, once the finger lifts, so that tap is spent on the spring
// and can't carry on to open the card.
const onLetter = (p, t) => {
  const lp = letterAt(t);
  return Math.hypot(p.x - lp.x, p.y - lp.y) < LETTER.r;
};
// A tap spent on the faces (picking one, or tapping away to close them) is only that: it doesn't
// carry on to the love letter, the notepad or a boat under the finger once it lifts.
// Anything that opens a box opens on a whole tap, once the finger lifts: opened as the finger went
// down, an Android phone sends the tap on to the box that just appeared under it, which can shut it
// again or press whatever's there.
let pickedAt = -1e9;
pond.addEventListener('click', (e) => {
  const p = toPond(e);
  if (picker || performance.now() - pickedAt < 800) return;
  if (onLetter(p, now())) openLetter();
  else if (near(p, NOTEPAD)) openBoat();
  else if (near(p, SUITCASE)) openFly();
  else if (near(p, WARDROBE)) { if (paired()) openWear(); else openPair(); }
  else if (yearScrollAt(p, now())) openYear();
  else if (lanternAt(p)) { tapLantern(now()); openWish(); }
  else { const b = boatAt(p); if (b) openRead(b); }
});
pond.addEventListener('pointerdown', (e) => {
  if (!e.isPrimary || springPlay.holding()) return;
  const p = toPond(e), t = now();
  idleSpring.stir(p);
  if (picker) {
    pickedAt = performance.now();
    const spot = pickAt(toView(p));
    if (spot) choose(spot);
    else picker = null;
    if (reduce) draw(t);
    return;
  }
  if (near(p, WARDROBE)) { rockTaps.bump(WARDROBE, t); return; }
  if (near(p, SUITCASE)) { rockTaps.bump(SUITCASE, t); return; }
  if (party && cakeAt(p, t)) { blowCandles(t); return; }
  if (presentAt(p, t)) { tapPresent(t); return; }
  if (festive && treeAt(p)) { shineTree(t); return; }
  if (festivalTouch(p, t)) return;
  if (festivalAt(p)) { tapFestival(t); return; }
  if (lanternAt(p) || yearScrollAt(p, t)) return;
  if (onLetter(p, t)) return;
  if (near(p, NOTEPAD) || boatAt(p)) return;
  if (near(p, SIGN)) {
    signUntil = t + SIGN_SECONDS;
    for (let i = 0; i < 5; i++) hearts.push({ ...signHeart(16, -30), vx: rand(-14, 6), age: -i * 0.12 });
    if (reduce) draw(t);
    return;
  }
  if (near(p, BASKET)) {
    rockTaps.bump(BASKET, t);
    clearIntoBasket(t);
    if (reduce) draw(t);
    return;
  }
  if (near(p, LUCKY)) {
    spinLucky();
    return;
  }
  const corner = cornerAt(p);
  if (corner) {
    setActivity(corner, t);
    if (reduce) draw(t);
    return;
  }
  if (rockTaps.touch(p, t)) return;
  if (activity === 'cook' && tray > .5 && trayAt && Math.hypot(p.x - trayAt.x, p.y - trayAt.y) < 44 &&
      cornerPlay.tap(pair?.left, t)) {
    if (reduce) draw(t);
    return;
  }
  const capy = capyAt(p);
  if (!capy && springPlay.pickFruit(e, p)) return;
  const body = capy ? null : bodyAt(p);
  if (capy) startHold(capy, e, p, t, false);
  else if (body) startHold(body, e, p, t, true);
  else dropMandarin(clamp(p.x, 90, VW - 90), clamp(p.y, 90, 510), t);
  if (reduce) draw(t);
});
let lastTrail = 0;
pond.addEventListener('pointermove', (e) => {
  if (hold || springPlay.holding()) springPlay.move(e, toPond(e));
  if (!reduce && (e.buttons || e.pointerType === 'touch')) idleSpring.stir(toPond(e));
  // Sliding off a capybara lets go of it.
  if (hold && e.pointerId === hold.id && !hold.done) {
    const p = toPond(e);
    if (Math.hypot(p.x - hold.x, p.y - hold.y) > 34) hold = null;
  }
  if (reduce || e.pointerType === 'touch') return;
  const t = now();
  if (t - lastTrail < 0.14) return;
  lastTrail = t;
  const p = toPond(e);
  addRipple(p.x, p.y, 0.22, t);
});

// Keep the cake, present or New Year scroll easy to reach on the first frame.
if (party || presentHere() || yearScrollHere()) addMandarin(lx(405), 409, 1, 0);
else addMandarin(lx(300), 200, 1, 0);
addMandarin(lx(663), 435, 1, 0);
