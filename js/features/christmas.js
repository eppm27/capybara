// ---------- Christmas: a tree on its own snowy island, Christmas hats, and a present on Christmas Day ----------
// From the 12th of December to Boxing Day (days at home, in Sydney), a little tree twinkles on its island in the
// water, and whoever has nothing on their head wears a Christmas hat. On Christmas Day a present
// floats on a lily pad: the first one to tap it unwraps it for both of you, and then it snows on the
// spring for the rest of the day (unless it's really raining). It all goes away by itself after
// Boxing Day. ?day=12-25 previews a date.
const XMAS_FROM = 12, XMAS_TO = 26, XMAS_DAY = 25;
let festive = false, xmasDayNow = false;
const checkChristmas = () => {
  const n = homeNow();
  let m = n.getMonth(), d = n.getDate();
  if (dayAsked && /^\d\d-\d\d$/.test(dayAsked)) { m = Number(dayAsked.slice(0, 2)) - 1; d = Number(dayAsked.slice(3)); }
  festive = m === 11 && d >= XMAS_FROM && d <= XMAS_TO;
  xmasDayNow = m === 11 && d === XMAS_DAY;
};
checkChristmas();

// The tree: on a little snowy island of its own in the water, on the left where there's room. The
// capybaras swim round it. Tap it and the star shines.
const TREE = onLayout({ x: 218, y: 208 });
// The star sits well above the bottom boughs. Both should light the tree.
const treeAt = (p) => Math.hypot(p.x - TREE.x, p.y - clamp(p.y, TREE.y - 105, TREE.y - 12)) < 46;
// Baubles hung on the tiers (x, y from the island's middle), and the lights between them.
const BAUBLES = [[-20, -22, '#f2648f'], [14, -20, '#ffcc4d'], [-4, -15, '#b9a3f5'], [-14, -45, '#ffcc4d'], [12, -47, '#f2648f'], [-1, -66, '#9fd8cb'], [7, -84, '#f2648f']];
const TREE_LIGHTS = [[-28, -30], [-8, -27], [8, -32], [26, -28], [-19, -55], [1, -52], [20, -57], [-10, -76], [10, -74], [-2, -93]];
const LIGHT_COLOURS = ['#ffe9a8', '#ffc2d5', '#c8f0e4', '#e2d6ff', '#ffffff'];
let treeShineAt = -9;
const shineTree = (t) => {
  treeShineAt = t;
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU, v = rand(50, 95);
    sparkles.push({ x: TREE.x, y: TREE.y - 112, vx: Math.cos(a) * v, vy: Math.sin(a) * v, age: 0 });
  }
  if (navigator.vibrate) navigator.vibrate(12);
  if (reduce) draw(t);
};
// One tier of the tree: soft sides curving out to a scalloped edge, darker underneath, with snow
// resting along the top of each scallop.
const treeTier = (top, bottom, hw) => {
  const n = Math.max(3, Math.round(hw / 8));
  const edge = (i) => hw - (2 * hw * i) / n;
  const tier = () => {
    ctx.beginPath(); ctx.moveTo(0, top);
    ctx.bezierCurveTo(hw * 0.25, top + 4, hw * 0.8, bottom - 10, hw, bottom);
    for (let i = 0; i < n; i++) ctx.quadraticCurveTo((edge(i) + edge(i + 1)) / 2, bottom + 6, edge(i + 1), bottom);
    ctx.bezierCurveTo(-hw * 0.8, bottom - 10, -hw * 0.25, top + 4, 0, top);
  };
  ctx.fillStyle = '#3f8a5c'; ctx.save(); ctx.translate(0, 2.5); tier(); ctx.fill(); ctx.restore();
  const g = ctx.createLinearGradient(-hw, top, hw * 0.6, bottom);
  g.addColorStop(0, '#8fd3a2'); g.addColorStop(0.5, '#62b37f'); g.addColorStop(1, '#4a9a68');
  ctx.fillStyle = g; tier(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.9)';
  for (let i = 0; i < n; i++) { const mx = (edge(i) + edge(i + 1)) / 2; ellipse(ctx, mx, bottom + 1.5, hw / n * 0.75, 2.2); ctx.fill(); }
  ctx.fillStyle = 'rgba(255,255,255,.18)';
  ctx.beginPath(); ctx.moveTo(-1, top + 6); ctx.bezierCurveTo(-hw * 0.3, top + 10, -hw * 0.6, bottom - 8, -hw * 0.72, bottom - 3); ctx.lineTo(-hw * 0.35, bottom - 3); ctx.closePath(); ctx.fill();
};
// A little wrapped box, its bottom middle at (x, y).
const tinyGift = (x, y, w, h, box, ribbon) => {
  ctx.fillStyle = 'rgba(0,0,0,.08)'; ellipse(ctx, x + 1.5, y + 1, w * 0.6, 2.2); ctx.fill();
  ctx.fillStyle = box; rrect(ctx, x - w / 2, y - h, w, h, 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(x - w / 2 + 1, y - h + 1, w - 2, 1.6);
  ctx.fillStyle = ribbon; ctx.fillRect(x - 1.4, y - h, 2.8, h);
  ellipse(ctx, x - 3, y - h - 1.2, 3, 2, -0.4); ctx.fill(); ellipse(ctx, x + 3, y - h - 1.2, 3, 2, 0.4); ctx.fill();
};
const drawTree = (t) => {
  if (!festive) return;
  const shine = Math.max(0, 1 - (t - treeShineAt) / 1.2);
  softShadow(TREE.x + 12, TREE.y + 12, 54, 30, 0.7);
  ctx.save();
  ctx.translate(TREE.x, TREE.y);
  // The island: a round mossy rock under a blanket of snow, meeting the water.
  waterline(0, 50, 28, t, 0.6);
  ctx.fillStyle = '#9a8f9e'; ellipse(ctx, 0, 4, 48, 25); ctx.fill();
  const snow = ctx.createRadialGradient(-14, -8, 4, 0, 0, 48);
  snow.addColorStop(0, '#ffffff'); snow.addColorStop(1, '#e3e9f4');
  ctx.fillStyle = snow;
  ctx.beginPath();
  for (let i = 0; i <= 24; i++) {
    const a = (i / 24) * TAU, r = 1 + 0.06 * Math.sin(a * 5 + 1);
    const x = Math.cos(a) * 45 * r, y = Math.sin(a) * 21 * r - 1;
    if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
  }
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(160,180,215,.35)'; ellipse(ctx, 8, 9, 30, 8); ctx.fill();
  // The trunk, then three tiers, widest at the bottom.
  ctx.fillStyle = '#8a5a3c'; rrect(ctx, -5, -14, 10, 14, 2); ctx.fill();
  treeTier(-50, -12, 34);
  treeTier(-74, -38, 26);
  treeTier(-98, -63, 18);
  // A ribbon of tinsel swooping round each tier.
  ctx.strokeStyle = 'rgba(255,226,150,.95)'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
  for (const [y0, sag, hw] of [[-30, 9, 28], [-56, 8, 21], [-80, 6, 13]]) {
    ctx.beginPath(); ctx.moveTo(-hw, y0 - 3); ctx.quadraticCurveTo(0, y0 + sag, hw, y0 - 6); ctx.stroke();
  }
  // Baubles, each with a little shine.
  for (const [x, y, c] of BAUBLES) {
    ctx.fillStyle = c; ellipse(ctx, x, y, 3.6, 3.6); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.75)'; ellipse(ctx, x - 1.2, y - 1.2, 1.2, 1.2); ctx.fill();
  }
  // Twinkling lights, all bright for a moment when the tree's tapped.
  TREE_LIGHTS.forEach(([x, y], i) => {
    const on = reduce ? 0.9 : 0.5 + 0.5 * Math.sin(t * 2.4 + i * 1.9);
    ctx.fillStyle = LIGHT_COLOURS[i % LIGHT_COLOURS.length];
    ctx.globalAlpha = Math.min(1, on + shine) * 0.45; ellipse(ctx, x, y, 4.2, 4.2); ctx.fill();
    ctx.globalAlpha = Math.min(1, 0.4 + on + shine); ellipse(ctx, x, y, 1.9, 1.9); ctx.fill();
  });
  ctx.globalAlpha = 1;
  // The star on top: it glows, and spins and grows a little when the tree's tapped.
  ctx.save();
  ctx.translate(0, -102);
  ctx.rotate(shine * Math.sin(shine * 9) * 0.3);
  ctx.scale(1 + shine * 0.35, 1 + shine * 0.35);
  ctx.fillStyle = `rgba(255,214,110,${(0.22 + 0.3 * shine + (reduce ? 0 : 0.06 * Math.sin(t * 2))).toFixed(3)})`; ellipse(ctx, 0, 0, 15, 15); ctx.fill();
  ctx.lineWidth = 2.6; ctx.strokeStyle = '#ffffff'; ctx.lineJoin = 'round'; starPath(0, 0, 10); ctx.stroke();
  ctx.fillStyle = '#ffcc4d'; starPath(0, 0, 10); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.55)'; ellipse(ctx, -2.2, -2.8, 2.2, 1.4); ctx.fill();
  ctx.restore();
  // Presents in the snow round the foot of the tree.
  tinyGift(-26, 6, 15, 11, '#ff9fbf', '#fff7e6');
  tinyGift(24, 7, 13, 12, '#b9a3f5', '#ffd36e');
  tinyGift(-10, 13, 10, 8, '#9fd8cb', '#ffffff');
  tinyGift(10, 12, 9, 7, '#ffd36e', '#f2648f');
  ctx.restore();
};
// At night the tree's lights and star glow, like the lanterns.
const drawTreeGlow = (t) => {
  if (!festive || light.glow < 0.01) return;
  const flicker = 0.9 + Math.sin(t * 5) * 0.06;
  ctx.globalAlpha = light.glow * 0.55 * flicker;
  ctx.drawImage(glowSprite, TREE.x - 80, TREE.y - 130, 160, 160);
  ctx.globalAlpha = light.glow * 0.9 * flicker;
  ctx.drawImage(glowSprite, TREE.x - 22, TREE.y - 124, 44, 44);
};

// ---- Christmas Day's present ----
// What the server says: who unwrapped it and when ({ by, at, year }), or null while it's still wrapped.
let present = null, presentOpenedAt = -99, presentWobbleAt = -9, unwrapping = false;
const presentHere = () => xmasDayNow && !party;
const presentAt = (p, t) => presentHere() && cakeAt(p, t);
const openPresent = (t) => {
  presentOpenedAt = t;
  const c = cakeSpot(t);
  throwConfetti(60, c.x, c.y - 24);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU, v = rand(60, 110);
    sparkles.push({ x: c.x, y: c.y - 20, vx: Math.cos(a) * v, vy: Math.sin(a) * v, age: 0 });
  }
  for (const cap of capys) {
    const h = headPoint(cap);
    cap.happy = 1;
    for (let i = 0; i < 3; i++) hearts.push({ ...viewAt(h, rand(-14, 14), -8), vx: rand(-12, 12), age: -i * 0.12 });
  }
  if (navigator.vibrate) navigator.vibrate([15, 40, 15]);
  if (reduce) draw(t);
};
// What the inbox says. Unwrapped on the other phone just now, while this one's open: it opens here
// too. Opened a while ago, it's simply open.
const takePresent = (p) => {
  if (!p || present) return;
  present = p;
  if (document.visibilityState === 'visible' && presentHere() && Date.now() - (p.at || 0) < 60e3) openPresent(now());
};
const tapPresent = async (t) => {
  if (present) {
    // Already open: whoever unwrapped it shows their name, with a little sparkle.
    const c = capyNamed(present.by);
    if (c) { c.tagFrom = t; c.tagUntil = t + TAG_SECONDS + 1; }
    const s = cakeSpot(t);
    for (let i = 0; i < 5; i++) sparkles.push({ x: s.x + rand(-10, 10), y: s.y - 26, vx: rand(-40, 40), vy: rand(-80, -40), age: 0 });
    if (reduce) draw(t);
    return;
  }
  if (unwrapping) return;
  unwrapping = true;
  try {
    const r = await api('unwrap');
    if (r.present && !present) { present = r.present; openPresent(now()); }
  } catch {
    // No signal (or it isn't Christmas Day on the server yet): it just wobbles.
    presentWobbleAt = now();
    if (reduce) draw(presentWobbleAt);
  } finally {
    unwrapping = false;
  }
};
// It snows on Christmas Day once the present's open, unless the real weather's doing something.
const xmasSnow = () => xmasDayNow && !!present && !weather.kind;
// A bow: two loops and a knot, sitting on (0, 0).
const giftBow = (colour) => {
  ctx.fillStyle = colour;
  ellipse(ctx, -5, -3, 5.2, 3.4, -0.45); ctx.fill();
  ellipse(ctx, 5, -3, 5.2, 3.4, 0.45); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,.08)'; ellipse(ctx, -4.4, -2.6, 2.2, 1.4, -0.45); ctx.fill(); ellipse(ctx, 4.4, -2.6, 2.2, 1.4, 0.45); ctx.fill();
  ctx.fillStyle = colour; ellipse(ctx, 0, -1.2, 2.6, 2.4); ctx.fill();
};
const drawPresent = (t) => {
  if (!presentHere()) return;
  const { x, y } = cakeSpot(t);
  softShadow(x + 10, y + 12, 44, 38, 0.7);
  ctx.save();
  ctx.translate(x, y);
  waterline(0, 36, 36, t, 1.9);
  const g = ctx.createRadialGradient(-8, -8, 4, 0, 0, 40);
  g.addColorStop(0, '#bfe6a4'); g.addColorStop(1, '#86c470');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 38, 2.2, 2.2 + TAU - 0.56); ctx.closePath(); ctx.fill();
  const open = !!present, k = open ? clamp((t - presentOpenedAt) / 0.7, 0, 1) : 0;
  // Still wrapped, it gives a little hop now and then, and wobbles if it can't be opened yet.
  const w = t - presentWobbleAt;
  const shake = w < 0.5 ? Math.sin(w * 40) * 2.5 * (1 - w / 0.5) : 0;
  const hop = open || reduce ? 0 : Math.max(0, Math.sin(t * 2.2)) ** 10 * 3;
  ctx.translate(shake, -hop);
  ctx.fillStyle = 'rgba(60,90,50,.25)'; ellipse(ctx, 2, 6, 20, 6); ctx.fill();
  // The box: pink, with a cream ribbon down the front.
  const side = ctx.createLinearGradient(-15, 0, 15, 0);
  side.addColorStop(0, '#f07aa0'); side.addColorStop(0.4, '#ff9fbf'); side.addColorStop(1, '#ea6d95');
  ctx.fillStyle = side; rrect(ctx, -15, -20, 30, 25, 3); ctx.fill();
  ctx.fillStyle = '#fff7e6'; ctx.fillRect(-3, -20, 6, 25);
  if (open) {
    // Inside: tissue paper, and a heart rising out of it.
    ctx.fillStyle = '#d9577f'; ellipse(ctx, 0, -20, 14, 3.6); ctx.fill();
    ctx.fillStyle = '#ffffff';
    for (const [tx, r] of [[-9, -0.5], [-2, 0.2], [6, 0.6]]) { ctx.save(); ctx.translate(tx, -21); ctx.rotate(r); ctx.beginPath(); ctx.moveTo(-4, 1); ctx.lineTo(0, -7); ctx.lineTo(4, 1); ctx.closePath(); ctx.fill(); ctx.restore(); }
    const rise = 4 + 8 * k + (reduce ? 0 : Math.sin(t * 2) * 1.5);
    ctx.fillStyle = 'rgba(255,214,110,.35)'; ellipse(ctx, 0, -24 - rise, 10, 10); ctx.fill();
    ctx.lineWidth = 2.4; ctx.strokeStyle = '#ffffff'; heartPath(ctx, 0, -22 - rise, 9); ctx.stroke();
    ctx.fillStyle = '#ff6f9a'; heartPath(ctx, 0, -22 - rise, 9); ctx.fill();
  }
  // The lid: on top while it's wrapped; unwrapped, it flips off and lands on the pad beside the box.
  ctx.save();
  if (open) {
    ctx.translate(k * 25, -22 - Math.sin(k * Math.PI) * 26 + k * 32);
    ctx.rotate(k * 0.9);
  } else ctx.translate(0, -22);
  ctx.fillStyle = '#ffb3cc'; rrect(ctx, -17, -4, 34, 8, 2.5); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(-15, -3, 30, 1.6);
  ctx.fillStyle = '#fff7e6'; ctx.fillRect(-3, -4, 6, 8);
  ctx.translate(0, -4);
  giftBow('#fff7e6');
  ctx.restore();
  ctx.restore();
};
