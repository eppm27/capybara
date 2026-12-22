// ---------- Size, input and the loop ----------
// A phone on its side fills its screen with a wider spring; anything else shows it as a 3:2 card.
// This measures how much of each side a notch or rounded corner takes.
const safeArea = document.createElement('div');
safeArea.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) 0 env(safe-area-inset-left)';
document.body.append(safeArea);
// The shape the pond should have now, from its own box on the screen (which the page's styles have
// already settled), never from the window's size, which an iPhone updates a little late on turning.
const measure = () => {
  const box = pond.getBoundingClientRect();
  const full = getComputedStyle(pond.parentElement).getPropertyValue('--full').trim() === '1' && box.height > 0;
  // Full screen means a phone on its side, so a box taller than it's wide is one the phone hasn't
  // caught up with yet: it's left as it is until the real one comes.
  if (full && box.width <= box.height) return { full, stale: true, width: VW, edgeL: EDGE_L, edgeR: EDGE_R, same: true };
  let width = full ? Math.round((VH * box.width) / box.height) : 900;
  const inset = getComputedStyle(safeArea), perPx = VH / Math.max(1, box.height);
  const edgeL = full ? Math.round(parseFloat(inset.paddingLeft) * perPx) : 0, edgeR = full ? Math.round(parseFloat(inset.paddingRight) * perPx) : 0;
  // A browser's toolbar sliding in or out changes the height a little. That only stretches the picture
  // a touch; laying everything out again would make the capybaras jump.
  if (full && VW !== 900 && Math.abs(width - VW) / VW < 0.08) width = VW;
  return { full, width, edgeL, edgeR, same: width === VW && Math.abs(edgeL - EDGE_L) < 4 && Math.abs(edgeR - EDGE_R) < 4 };
};
const setShape = () => {
  const { full, width, edgeL, edgeR, same } = measure();
  pond.parentElement.classList.toggle('full', full);
  if (same) return;
  const stretch = width / VW;
  VW = width; EDGE_L = edgeL; EDGE_R = edgeR;
  for (const [o, keys, was] of laidOut) keys.forEach((k, i) => { o[k] = lx(was[i]); });
  // Everything already in the water spreads out (or closes in) with it.
  for (const list of [capys, mandarins, blossoms, glints, flies, boats, clouds, mist]) for (const o of list) o.x *= stretch;
  for (const c of capys) { c.wander = null; if (c.goal) c.goal = null; }
  pair = null;
  if (reduce && activity) cornerPlay.pose(now());
  // Anything floating over the spring starts afresh.
  for (const list of [hearts, zs, sweat, sparkles, pixels, falling, flights, rain, splashes, confetti]) list.length = 0;
  steam.forEach((_, i) => { steam[i] = newPuff(true); });
  picker = null;
};
const resize = () => {
  setShape();
  const r = pond.getBoundingClientRect();
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  scene.width = Math.max(1, Math.round(r.width * dpr));
  scene.height = Math.max(1, Math.round(r.height * dpr));
  const gd = Math.min(1.5, dpr);
  water.width = Math.max(1, Math.round(r.width * gd));
  water.height = Math.max(1, Math.round(r.height * gd));
  pondPerPx = VW / Math.max(1, r.width);
  if (gl) gl.viewport(0, 0, water.width, water.height);
  buildRim();
  draw(now());
  drawnFor = `${Math.round(r.width)}x${Math.round(r.height)}`;
};
// An iPhone turning back upright can leave the whole page pushed up by the status bar, out of reach
// (the page itself never scrolls). Two ways it happens, both put right here:
// - the page is left scrolled: it's put back at the top (unless someone has zoomed in to look);
// - the app is left reaching up under the status bar, which then says it takes no room: the room it
//   took before is remembered, and kept clear above the spring.
let barRoom = (() => { try { return Number(localStorage.getItem('spring.barRoom')) || 0; } catch { return 0; } })();
// Typing in one of the boxes (a paper boat note, the code): the keyboard's up, and the phone may
// scroll to keep what's being typed in view, so it's left be.
const typingInBox = () => { const a = document.activeElement; return !!a?.closest?.('dialog[open]') && a.matches('textarea, input:not([type=radio]):not([type=checkbox])'); };
// With the keyboard up, the box being typed in sits in the room left above it (an iPhone puts the
// keyboard over the page without making the page any shorter, so the bottom of the screen is behind
// it). On an upright phone, where boxes are sheets at the bottom (css/boxes.css), it sits right on top
// of the keyboard; anywhere else, in the middle of that room.
const boxSheets = window.matchMedia('(orientation:portrait) and (max-width:600px)');
// An iPhone puts a bar of its own above the keyboard (the arrows and the tick), which a web app can't
// take away, on a strip in the app's colour. While typing in a box that strip takes the box's colour,
// so the box seems to run on down to the keyboard.
const themeMetas = [...document.querySelectorAll('meta[name="theme-color"]')];
themeMetas.forEach((m) => { m.dataset.usual = m.content; });
const tintKeyboard = (box) => {
  const colour = box ? getComputedStyle(box).backgroundColor : '';
  themeMetas.forEach((m) => { const want = colour || m.dataset.usual; if (m.content !== want) m.content = want; });
};
const aboveKeyboard = () => {
  const vv = window.visualViewport, typing = vv && typingInBox();
  // While typing the keyboard covers the home bar, so a sheet keeps no room for it.
  document.documentElement.classList.toggle('typing', !!typing);
  tintKeyboard(typing ? document.activeElement.closest('dialog.box') : null);
  for (const d of document.querySelectorAll('dialog')) {
    if (!typing || !d.contains(document.activeElement)) {
      if (d.style.top) Object.assign(d.style, { top: '', bottom: '', margin: '', maxHeight: '' });
      continue;
    }
    const sheet = boxSheets.matches && d.classList.contains('box'), room = vv.height - (sheet ? 12 : 24);
    Object.assign(d.style, { margin: sheet ? '0' : '0 auto', bottom: 'auto', maxHeight: `${room}px` });
    const h = Math.min(d.offsetHeight, room);
    d.style.top = `${Math.round(vv.offsetTop + (sheet ? vv.height - h : Math.max(12, (vv.height - h) / 2)))}px`;
    // A tall box scrolls, so the field being typed in stays in sight (like the flowers' tag).
    const field = document.activeElement.getBoundingClientRect(), shown = d.getBoundingClientRect();
    if (field.bottom > shown.bottom - 12) d.scrollTop += field.bottom - shown.bottom + 16;
    else if (field.top < shown.top + 12) d.scrollTop -= shown.top - field.top + 16;
  }
};
const settle = () => {
  aboveKeyboard();
  if (typingInBox()) return;
  if ((window.visualViewport?.scale ?? 1) < 1.01 && (window.scrollX || window.scrollY)) window.scrollTo(0, 0);
  if (!navigator.standalone) return;
  const upright = window.matchMedia('(orientation:portrait)').matches;
  const inset = parseFloat(getComputedStyle(safeArea).paddingTop) || 0;
  const under = Math.round(screen.height - window.innerHeight);
  if (upright && !inset && under >= 20 && under <= 80 && under !== barRoom) { barRoom = under; try { localStorage.setItem('spring.barRoom', String(under)); } catch {} }
  const fix = upright && !inset && under < 5 && barRoom ? `${barRoom}px` : '';
  if (document.body.style.getPropertyValue('--bar') !== fix) document.body.style.setProperty('--bar', fix);
};
// Drawn again only if the pond's box isn't what's drawn now, so it can be asked as often as needed.
let drawnFor = '';
const fit = () => {
  settle();
  const m = measure();
  if (m.stale) return;
  const r = pond.getBoundingClientRect();
  if (`${Math.round(r.width)}x${Math.round(r.height)}` !== drawnFor || !m.same) resize();
};
const t0 = performance.now();
const now = () => (performance.now() - t0) / 1000;
// Laid out again as soon as anything says the screen has changed: an iPhone turning round tells the
// page late and bit by bit, so every sign is listened for (whichever comes first wins) and the pond
// is looked at again over the next few frames and moments, in case the size or the room kept for a
// notch settles after.
let later = [];
const fitSoon = () => {
  fit();
  later.forEach(clearTimeout);
  requestAnimationFrame(() => { fit(); requestAnimationFrame(fit); });
  later = [120, 300, 700].map((ms) => setTimeout(fit, ms));
};
const ro = new ResizeObserver(fitSoon);
addEventListener('resize', fitSoon);
addEventListener('orientationchange', fitSoon);
window.visualViewport?.addEventListener('resize', fitSoon);
window.visualViewport?.addEventListener('scroll', aboveKeyboard);
addEventListener('scroll', settle, { passive: true });
// Leaving the box (sending, or tapping away) puts the page back as it was once the keyboard's gone.
addEventListener('focusin', () => requestAnimationFrame(aboveKeyboard));
addEventListener('focusout', () => setTimeout(settle, 60));
for (const d of document.querySelectorAll('dialog')) d.addEventListener('close', () => setTimeout(aboveKeyboard));
// A box that grows while typing in it (towns found as you type, say) is placed again, so what's new
// stays above the keyboard instead of going down behind it.
const boxGrows = new ResizeObserver(() => { if (typingInBox()) aboveKeyboard(); });
for (const d of document.querySelectorAll('dialog.box')) boxGrows.observe(d);
ro.observe(pond);
// The name tags use Fredoka; redraw once it has loaded.
document.fonts.ready.then(() => { if (reduce) draw(now()); });

// Where a finger is: on the screen (view), and in the pond (world).
const toViewPt = (e) => {
  const r = pond.getBoundingClientRect();
  return { x: ((e.clientX - r.left) / r.width) * VW, y: ((e.clientY - r.top) / r.height) * VH };
};
const toPond = (e) => toWorld(toViewPt(e));
