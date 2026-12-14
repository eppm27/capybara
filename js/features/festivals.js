// ---------- Festivals: Lunar New Year and Songkran ----------
// For a few days each, something stands on the little island on the left (where the Christmas tree
// stands in December), and then goes away by itself.
// - Lunar New Year, from its eve to the fifteenth day (the Lantern Festival): a mandarin tree in a red
//   pot, hung with red packets and two lanterns that glow at night, and red packets floating on the
//   water. Tap the tree and a red packet drops off with a wish for the year. Just after midnight on
//   the first day, fireworks, like New Year's.
// - Songkran, the 13th to the 15th of April: a silver water bowl with a jasmine garland. Tap it and
//   your capybara splashes the other one; now and then they splash each other on their own. Jasmine
//   floats on the water, and a bare neck wears a garland.
// ?day=02-06 (or 04-13) previews a date.
// The first day of the lunar year, by year (month, day), as kept in Sydney.
const LUNAR_NEW_YEAR = { 2026: [2, 17], 2027: [2, 6], 2028: [1, 26], 2029: [2, 13], 2030: [2, 3], 2031: [1, 23], 2032: [2, 11], 2033: [1, 31], 2034: [2, 19], 2035: [2, 8], 2036: [1, 28] };
const ISLAND = TREE;
let feast = null, feastDay = 0, feastPreviewed = false;
const checkFestivals = (t) => {
  const n = homeNow();
  const y = n.getFullYear();
  let m = n.getMonth() + 1, d = n.getDate();
  if (dayAsked && /^\d\d-\d\d$/.test(dayAsked)) { m = Number(dayAsked.slice(0, 2)); d = Number(dayAsked.slice(3)); }
  feast = null;
  const lunar = LUNAR_NEW_YEAR[y];
  const k = lunar ? Math.round((Date.UTC(y, m - 1, d) - Date.UTC(y, lunar[0] - 1, lunar[1])) / 864e5) : -9;
  if (k >= -1 && k <= 14) { feast = 'lunar'; feastDay = k + 1; }
  else if (m === 4 && d >= 13 && d <= 15) feast = 'songkran';
  // Fireworks for the first twenty minutes of the lunar year (or once, when a preview opens on it).
  if (feast === 'lunar' && feastDay === 1) {
    if (!dayAsked && n.getHours() === 0 && n.getMinutes() < 20) { showUntil = Math.max(showUntil, t + 3); showBusy = true; }
    if (dayAsked && !feastPreviewed && t > 0) { feastPreviewed = true; showUntil = t + 25; showBusy = true; nextRocket = t; }
  }
};
checkFestivals(0);
const festivalAt = (p) => feast && Math.hypot(p.x - ISLAND.x, p.y - (ISLAND.y - 40)) < 56;

// The island itself: a round mossy rock meeting the water.
const islandRock = (t) => {
  softShadow(ISLAND.x + 12, ISLAND.y + 12, 54, 30, 0.7);
  waterline(0, 50, 28, t, 0.6);
  ctx.fillStyle = '#9a8f9e'; ellipse(ctx, 0, 4, 48, 25); ctx.fill();
  const moss = ctx.createRadialGradient(-14, -8, 4, 0, 0, 48);
  moss.addColorStop(0, '#b5dc9c'); moss.addColorStop(1, '#86b977');
  ctx.fillStyle = moss; ellipse(ctx, 0, -1, 44, 20); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.18)'; ellipse(ctx, -14, -8, 16, 5, -0.2); ctx.fill();
};

// ---- Lunar New Year ----
// A red packet: red, a gold square in the middle, a little shine. Its middle at (0, 0).
const redPacket = (w, h) => {
  ctx.fillStyle = '#e0403f'; rrect(ctx, -w / 2, -h / 2, w, h, w * 0.14); ctx.fill();
  ctx.fillStyle = '#c42f33'; rrect(ctx, -w / 2, -h / 2, w, h * 0.3, w * 0.14); ctx.fill();
  ctx.fillStyle = '#ffd36e'; rrect(ctx, -w * 0.2, -h * 0.08, w * 0.4, w * 0.4, w * 0.06); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fillRect(-w / 2 + 1, -h / 2 + 1, w * 0.18, h - 2);
};
// A round red lantern with gold ends and a tassel, hanging from (0, 0).
const redLantern = (s, sway) => {
  ctx.save(); ctx.rotate(sway);
  ctx.strokeStyle = '#c99a3c'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 4 * s); ctx.stroke();
  const g = ctx.createRadialGradient(-2 * s, 9 * s, 1, 0, 10 * s, 8 * s);
  g.addColorStop(0, '#ff7a63'); g.addColorStop(1, '#d42f35');
  ctx.fillStyle = g; ellipse(ctx, 0, 10.5 * s, 7.5 * s, 6.5 * s); ctx.fill();
  ctx.strokeStyle = 'rgba(150,20,30,.35)'; ctx.lineWidth = 0.8;
  for (const k of [-0.5, 0, 0.5]) { ctx.beginPath(); ctx.ellipse(0, 10.5 * s, Math.abs(k) * 7.5 * s + 0.01, 6.5 * s, 0, 0, TAU); ctx.stroke(); }
  ctx.fillStyle = '#ffcc4d'; rrect(ctx, -3.4 * s, 3.6 * s, 6.8 * s, 1.8 * s, 0.8); ctx.fill(); rrect(ctx, -3.4 * s, 16 * s, 6.8 * s, 1.8 * s, 0.8); ctx.fill();
  ctx.strokeStyle = '#e8483f'; ctx.lineWidth = 1.2;
  for (const x of [-1.2, 0, 1.2]) { ctx.beginPath(); ctx.moveTo(x * s, 17.8 * s); ctx.lineTo(x * s * 1.3, 23 * s); ctx.stroke(); }
  ctx.restore();
};
// Where the red packets and the mandarins hang, about the canopy's middle.
const TREE_PACKETS = [[-18, 2], [16, -4], [-2, 12], [6, -20]];
const TREE_FRUIT = [[-10, -14], [12, 8], [-22, -6], [2, -2], [20, -16], [-12, 14], [10, -28], [-4, -28], [24, 2]];
let packetDropAt = -9, packetWish = '', packetOpenAt = -9;
const WISHES = ['A sweet year ahead', 'Good luck all year', 'Lots of love', 'Good health', 'Happy days together', 'Plenty of mandarins'];
const drawLunarTree = (t) => {
  const shake = Math.max(0, 1 - (t - packetDropAt) / 0.6), wob = reduce ? 0 : Math.sin((t - packetDropAt) * 30) * shake * 0.06;
  // The pot: red, a gold band, sitting on the island.
  ctx.fillStyle = '#b83236'; ctx.beginPath(); ctx.moveTo(-16, -22); ctx.lineTo(16, -22); ctx.lineTo(12, 2); ctx.quadraticCurveTo(0, 6, -12, 2); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e0403f'; ctx.beginPath(); ctx.moveTo(-16, -22); ctx.lineTo(4, -22); ctx.lineTo(1, 4); ctx.quadraticCurveTo(-6, 4, -12, 2); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffcc4d'; rrect(ctx, -18, -25, 36, 5, 2); ctx.fill();
  ctx.fillStyle = '#ffd36e'; ctx.beginPath(); ctx.arc(0, -10, 4, 0, TAU); ctx.fill();
  ctx.fillStyle = '#e0403f'; ctx.beginPath(); ctx.arc(0, -10, 2, 0, TAU); ctx.fill();
  ctx.save(); ctx.translate(0, -26); ctx.rotate(wob);
  ctx.fillStyle = '#7a5236'; rrect(ctx, -2.5, -16, 5, 16, 2); ctx.fill();
  // The canopy: round clumps of leaves, darker underneath.
  ctx.translate(0, -44);
  ctx.fillStyle = '#3f8a5c';
  for (const [x, y, r] of [[-20, 8, 17], [20, 6, 17], [0, 14, 18]]) { ellipse(ctx, x, y + 2, r, r * 0.9); ctx.fill(); }
  for (const [x, y, r, c] of [[-20, 4, 17, '#5aa874'], [20, 2, 17, '#5aa874'], [0, 10, 18, '#62b37f'], [-10, -14, 18, '#6dbc87'], [12, -16, 17, '#6dbc87'], [0, -28, 14, '#7cc792']]) {
    ctx.fillStyle = c; ellipse(ctx, x, y, r, r * 0.9); ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,.16)'; ellipse(ctx, -10, -22, 9, 5, -0.4); ctx.fill();
  for (const [x, y] of TREE_FRUIT) { ctx.save(); ctx.translate(x, y); ctx.scale(0.42, 0.42); mandarinBody(); ctx.restore(); }
  TREE_PACKETS.forEach(([x, y], i) => {
    const sway = reduce ? 0 : Math.sin(t * 1.6 + i * 1.7) * 0.12;
    ctx.save(); ctx.translate(x, y); ctx.rotate(sway);
    ctx.strokeStyle = '#c99a3c'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(0, -3); ctx.lineTo(0, 2); ctx.stroke();
    ctx.translate(0, 8); redPacket(9, 13); ctx.restore();
  });
  // A lantern hanging off each side.
  for (const [x, s] of [[-34, 1], [34, -1]]) { ctx.save(); ctx.translate(x, 6); redLantern(1, reduce ? 0 : Math.sin(t * 1.3 + s) * 0.1); ctx.restore(); }
  ctx.restore();
};
// Red packets drifting slowly round the spring.
const DRIFTING = [{ x: 360, y: 420, p: 0 }, { x: 640, y: 210, p: 2.1 }, { x: 560, y: 470, p: 4.2 }].map((f) => onLayout(f));
const drawDrifting = (t) => {
  for (const f of DRIFTING) {
    const x = f.x + Math.sin(t * 0.13 + f.p) * 26, y = f.y + Math.cos(t * 0.11 + f.p) * 14;
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 0.4 + f.p) * 0.25 + f.p);
    waterline(0, 9, 7, t, f.p);
    redPacket(15, 21);
    ctx.restore();
  }
};
// Tapped: the tree gives a shake and a red packet drops off, opens with a little gold, and a wish
// for the year rises out of it.
const tapLunar = (t) => {
  if (t - packetDropAt < 0.8) return;
  packetDropAt = t; packetOpenAt = t + 0.7;
  let w; do { w = WISHES[Math.floor(rand(0, WISHES.length))]; } while (w === packetWish && WISHES.length > 1);
  packetWish = w;
  const c = capyNamed(me);
  if (c) { c.happy = 1; }
  if (navigator.vibrate) navigator.vibrate(12);
  if (reduce) draw(t);
};
// The packet falling and opening, and the wish, over everything else.
const drawPacketWish = (t) => {
  const k = t - packetDropAt;
  if (k < 0 || k > 4.2) return;
  const x0 = ISLAND.x + 16, y0 = ISLAND.y - 74, x1 = ISLAND.x + 52, y1 = ISLAND.y + 22;
  if (k < 0.7) {
    const e = k / 0.7;
    ctx.save(); ctx.translate(x0 + (x1 - x0) * e, y0 + (y1 - y0) * e * e - Math.sin(e * Math.PI) * 20); ctx.rotate(e * 2.4);
    redPacket(10, 15); ctx.restore();
    return;
  }
  if (!drawPacketWish.done || drawPacketWish.done !== packetDropAt) {
    drawPacketWish.done = packetDropAt;
    addRipple(x1, y1, 0.6, t);
    for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU - Math.PI / 2, v = rand(50, 90); sparkles.push({ x: x1, y: y1 - 6, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20, age: 0 }); }
  }
  // The wish, in a little red tag with gold writing.
  const m = k - 0.7, a = Math.min(1, m / 0.25) * Math.min(1, (4.2 - k) / 0.6);
  const fs = Math.min(28, 11.5 * pondPerPx);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.font = `600 ${fs.toFixed(1)}px Fredoka, Figtree, sans-serif`;
  const w = ctx.measureText(packetWish).width + fs * 1.2, h = fs * 1.6, y = y1 - 30 - m * 6;
  const x = clamp(x1, w / 2 + 8, VW - w / 2 - 8);
  ctx.fillStyle = '#d93a3c'; rrect(ctx, x - w / 2, y - h / 2, w, h, h / 2); ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = '#ffd36e'; rrect(ctx, x - w / 2 + 2, y - h / 2 + 2, w - 4, h - 4, h / 2 - 2); ctx.stroke();
  ctx.fillStyle = '#ffe9a8'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(packetWish, x, y + 1);
  ctx.restore();
};
// At night the lanterns glow.
const drawLunarGlow = (t) => {
  if (feast !== 'lunar' || light.glow < 0.01) return;
  const flicker = 0.9 + Math.sin(t * 5) * 0.06;
  for (const x of [-34, 34]) {
    ctx.globalAlpha = light.glow * 0.7 * flicker;
    ctx.drawImage(glowSprite, ISLAND.x + x - 26, ISLAND.y - 96 - 26, 52, 52);
  }
  ctx.globalAlpha = light.glow * 0.35 * flicker;
  ctx.drawImage(glowSprite, ISLAND.x - 70, ISLAND.y - 140, 140, 140);
  ctx.globalAlpha = 1;
};

// ---- Songkran ----
// A silver water bowl with a jasmine garland, on the island.
const drawWaterBowl = (t) => {
  ctx.fillStyle = 'rgba(70,80,100,.2)'; ellipse(ctx, 2, -2, 26, 7); ctx.fill();
  // The bowl: a wide, shallow silver bowl on a little foot.
  ctx.fillStyle = '#aeb6c6'; rrect(ctx, -9, -10, 18, 8, 2); ctx.fill();
  const g = ctx.createLinearGradient(-26, 0, 26, 0);
  g.addColorStop(0, '#c9d1de'); g.addColorStop(0.35, '#f4f7fb'); g.addColorStop(0.7, '#cfd6e2'); g.addColorStop(1, '#a9b2c3');
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-27, -30); ctx.quadraticCurveTo(-24, -8, 0, -8); ctx.quadraticCurveTo(24, -8, 27, -30); ctx.closePath(); ctx.fill();
  // A pattern pressed round its side.
  ctx.strokeStyle = 'rgba(120,130,150,.45)'; ctx.lineWidth = 1;
  for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.arc(i * 7, -21, 2.6, 0, Math.PI); ctx.stroke(); }
  // The water inside, catching the light.
  ctx.fillStyle = '#e6eef7'; ellipse(ctx, 0, -30, 27, 7); ctx.fill();
  const water = ctx.createRadialGradient(-6, -32, 2, 0, -30, 24);
  water.addColorStop(0, '#d9f5f6'); water.addColorStop(1, '#8fd3d6');
  ctx.fillStyle = water; ellipse(ctx, 0, -30, 24, 5.6); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1;
  const r = reduce ? 0.5 : (t * 0.6) % 1;
  ctx.globalAlpha = 1 - r; ctx.beginPath(); ctx.ellipse(4, -30, 4 + r * 14, 1 + r * 3, 0, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1;
  // A few petals floating in it.
  for (const [x, y, c] of [[-12, -31, '#ffffff'], [9, -29, '#e6a6f0'], [-2, -28, '#fff3c4']]) { ctx.save(); ctx.translate(x, y); ctx.scale(0.5, 0.35); drawFloater('flower', 10, c); ctx.restore(); }
  // The garland of jasmine draped over the front, with a rose at the bottom.
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i <= 10; i++) { const a = i / 10, x = -24 + 48 * a, y = -24 + Math.sin(a * Math.PI) * 10; ellipse(ctx, x, y, 2.6, 2.2); ctx.fill(); }
  ctx.fillStyle = '#fff3c4'; for (let i = 0; i < 10; i++) { const a = (i + 0.5) / 10, x = -24 + 48 * a, y = -24 + Math.sin(a * Math.PI) * 10; ellipse(ctx, x, y, 1, 1); ctx.fill(); }
  ctx.fillStyle = '#ff7f9e'; ellipse(ctx, 0, -12, 4.5, 4); ctx.fill();
  ctx.fillStyle = '#e95f84'; ellipse(ctx, 0.5, -12, 2, 1.8); ctx.fill();
  ctx.strokeStyle = '#8fcf72'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(-2, -8); ctx.lineTo(-4, -3); ctx.moveTo(2, -8); ctx.lineTo(4, -3); ctx.stroke();
  // An orchid on the rock beside it.
  ctx.save(); ctx.translate(30, -4);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU - Math.PI / 2; ctx.fillStyle = '#d58ae6'; ellipse(ctx, Math.cos(a) * 4.5, Math.sin(a) * 4.5, 4, 2.8, a); ctx.fill(); }
  ctx.fillStyle = '#fff3c4'; ellipse(ctx, 0, 0, 2.2, 2.2); ctx.fill();
  ctx.restore();
};
// A splash: water thrown from one capybara to the other, in an arc of drops, landing with a sparkle.
let throws = [], nextThrow = 0;
const THROW_SECONDS = 0.9;
const throwWater = (from, to, t) => {
  if (!from || !to) return;
  throws.push({ from, to, at: t, landed: false });
  from.happy = 1;
};
const tapSongkran = (t) => {
  const mine = capyNamed(me), theirs = capys.find((c) => c !== mine);
  // The bowl ripples and the water's thrown.
  addRipple(ISLAND.x, ISLAND.y - 30, 0.5, t);
  throwWater(mine || capys[0], theirs || capys[1], t);
  if (navigator.vibrate) navigator.vibrate(10);
  if (reduce) draw(t);
};
const updateSongkran = (t) => {
  if (feast !== 'songkran' || reduce) return;
  // Now and then, one throws the other, unless they're asleep.
  if (!nextThrow) nextThrow = t + rand(8, 14);
  if (t > nextThrow) {
    nextThrow = t + rand(18, 32);
    if (activity !== 'nap') { const i = Math.random() < 0.5 ? 0 : 1; throwWater(capys[i], capys[1 - i], t); }
  }
};
const drawThrows = (t) => {
  throws = throws.filter((s) => t - s.at < THROW_SECONDS + 0.8);
  for (const s of throws) {
    const k = (t - s.at) / THROW_SECONDS;
    const a = toView(headPoint(s.from)), b = toView(headPoint(s.to));
    if (k >= 1 && !s.landed) {
      s.landed = true;
      s.to.happy = 1;
      addRipple(b.x, b.y, 0.8, t);
      for (let i = 0; i < 8; i++) { const ang = rand(-Math.PI, 0), v = rand(40, 90); sparkles.push({ x: b.x, y: b.y - 6, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v, age: 0 }); }
    }
    // Drops along the arc, each a little behind the one before.
    for (let i = 0; i < 9; i++) {
      const e = k - i * 0.05;
      if (e < 0 || e > 1) continue;
      const lift = Math.sin(e * Math.PI) * (70 + Math.abs(a.x - b.x) * 0.15);
      const x = a.x + (b.x - a.x) * e + Math.sin(i * 2.3) * 4, y = a.y + (b.y - a.y) * e - lift + Math.cos(i * 1.7) * 3;
      const r = 3.6 - i * 0.22;
      ctx.fillStyle = 'rgba(150,215,240,.85)'; ellipse(ctx, x, y, r, r * 1.25); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.85)'; ellipse(ctx, x - r * 0.3, y - r * 0.4, r * 0.35, r * 0.35); ctx.fill();
    }
  }
};
// Jasmine and orchids floating on the water.
const FLOATING = [{ x: 330, y: 400, p: 0, c: '#ffffff' }, { x: 610, y: 190, p: 1.3, c: '#e6a6f0' }, { x: 520, y: 480, p: 2.6, c: '#ffffff' }, { x: 700, y: 380, p: 3.9, c: '#fff3c4' }, { x: 420, y: 250, p: 5.2, c: '#ffffff' }].map((f) => onLayout(f));
const drawFloating = (t) => {
  for (const f of FLOATING) {
    const x = f.x + Math.sin(t * 0.12 + f.p) * 22, y = f.y + Math.cos(t * 0.1 + f.p) * 12;
    ctx.save(); ctx.translate(x, y); ctx.rotate(t * 0.05 + f.p);
    drawFloater('flower', 11, f.c);
    ctx.restore();
  }
};

// ---- Drawn from the spring's loop ----
const updateFestivals = (t) => { updateSongkran(t); };
// On the water: the island and what's on it, and what's floating.
const drawFestival = (t) => {
  if (!feast) return;
  if (feast === 'lunar') drawDrifting(t); else drawFloating(t);
  ctx.save();
  ctx.translate(ISLAND.x, ISLAND.y);
  islandRock(t);
  if (feast === 'lunar') drawLunarTree(t); else drawWaterBowl(t);
  ctx.restore();
};
// Over everything: the red packet's wish, and the throws.
const drawFestivalTop = (t) => {
  if (feast === 'lunar') drawPacketWish(t);
  if (throws.length) drawThrows(t);
};
const drawFestivalGlow = (t) => drawLunarGlow(t);
const tapFestival = (t) => (feast === 'lunar' ? tapLunar(t) : tapSongkran(t));
