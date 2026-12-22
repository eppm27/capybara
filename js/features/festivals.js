// ---------- Festivals ----------
// For a day or a few, something stands on the little island on the left (where the Christmas tree
// stands in December), with things floating on the water or in the air round it, and then it all goes
// away by itself. Only one festival at a time has the island (the shortest, then first in FESTIVALS); the
// floating things and the ones in the air come with every festival that's on.
// - Days together: the 100th, 200th, 365th, then every 500th, a jar of paper stars (tap it
//   and they burst out), the sign in gold and paper stars on the water.
// - Our own days: the day we matched (a little phone, first hellos on the water), our first date (a
//   café table for two) and 520 (5, 2 and 0 heart balloons). Tap them for a note.
// - Lunar New Year, its eve to the fifteenth day: a mandarin tree hung with red packets and lanterns
//   (tap it for a red packet with a wish), red packets on the water, fireworks for the first twenty
//   minutes of the year. On the fifteenth, the Lantern Festival, lanterns float up into the sky.
// - Tết: apricot and peach blossoms on the tree, a pair of bánh chưng and a New Year greeting.
// - Valentine's Day: a pink postbox (tap it and the two of them swap cards), hearts on the water.
// - Holi: bowls of coloured powder (tap them for a cloud of colour), bright petals on the water.
// - Songkran: a silver water bowl (tap it and your capybara splashes the other), jasmine on the water,
//   and a garland on a bare neck.
// - Thingyan: golden padauk among the jasmine, then a flower-filled clay pot on the last day.
// - Tanabata: tap the wish slips on the bamboo to bring two stars together.
// - Easter, Good Friday to Easter Monday: a basket of eggs, and six more hidden on the rocks to find.
//   Bunny ears on a bare head.
// - Vivid Sydney, late May to mid June: coloured lights playing over the rocks at night.
// - Dragon Boat Festival: zongzi on a bamboo leaf, and a dragon boat paddling round the spring (tap
//   either and the drum speeds it up).
// - Qixi: magpies make a bridge between the two of them every so often, and stars on the water.
// - Cherry blossom time, the start of September: pink petals falling all day.
// - Mid-Autumn Festival: a rabbit lantern and mooncakes, and the full moon on the water at night.
// - White Day (14 March): a white gift box with a lilac bow (tap it for marshmallows and cookies),
//   white hearts on the water.
// - Dongzhi: a bowl of tangyuan on a lily pad of its own (tap it and they each get one), more
//   tangyuan bobbing in the spring.
// - Halloween: a jack-o'-lantern (tap it and bats fly out), and a witch's hat on a bare head.
// - Diwali: a rangoli with little lamps round it (tap it and they flare), lamps floating on the water.
// - Loy Krathong: krathongs on the island; tap one and it's set floating off across the water.
// ?day=MM-DD previews a date (this year's dates).

// ---- When ----
// The festivals that move: their day each year (month, day), as kept in Sydney. Lunar New Year,
// Mid-Autumn, Dragon Boat and Qixi follow the Chinese calendar; Diwali and Holi the Hindu one; Loy
// Krathong the Thai one (the full moon of its twelfth month).
const LUNAR_NEW_YEAR = { 2026: [2, 17], 2027: [2, 6], 2028: [1, 26], 2029: [2, 13], 2030: [2, 3], 2031: [1, 23], 2032: [2, 11], 2033: [1, 31], 2034: [2, 19], 2035: [2, 8], 2036: [1, 28] };
const MID_AUTUMN = { 2026: [9, 25], 2027: [9, 15], 2028: [10, 3], 2029: [9, 22], 2030: [9, 12], 2031: [10, 1], 2032: [9, 19], 2033: [9, 8], 2034: [9, 27], 2035: [9, 16] };
const DRAGON_BOAT = { 2026: [6, 19], 2027: [6, 9], 2028: [5, 28], 2029: [6, 16], 2030: [6, 5], 2031: [6, 24], 2032: [6, 12], 2033: [6, 1], 2034: [6, 20], 2035: [6, 10] };
const QIXI = { 2026: [8, 19], 2027: [8, 8], 2028: [8, 26], 2029: [8, 16], 2030: [8, 5], 2031: [8, 24], 2032: [8, 12], 2033: [8, 1], 2034: [8, 20], 2035: [8, 10] };
const DIWALI = { 2026: [11, 8], 2027: [10, 29], 2028: [10, 17], 2029: [11, 5], 2030: [10, 26] };
const HOLI = { 2026: [3, 4], 2027: [3, 22], 2028: [3, 11], 2029: [3, 1], 2030: [3, 20] };
const LOY_KRATHONG = { 2026: [11, 24], 2027: [11, 13], 2028: [11, 2], 2029: [11, 21], 2030: [11, 10] };
// Easter Sunday (the usual reckoning for the western churches).
const easterOf = (y) => {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
  return [month, day];
};
// How many days today is from a festival's day this year (null when the year isn't in its list).
const daysFrom = (when, y, m, d) => (when ? Math.round((Date.UTC(y, m - 1, d) - Date.UTC(y, when[0] - 1, when[1])) / 864e5) : null);
const within = (k, a, b) => k !== null && k >= a && k <= b;

const ISLAND = TREE;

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
// Tết and Lunar New Year share the same start dates for the years in the table above.
const tetNow = () => festivalsOn.some(f => f.key === 'tet');
const riceParcel = (x, y, angle) => {
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
  ctx.fillStyle = '#396947'; rrect(ctx, -9, -7, 18, 16, 3); ctx.fill();
  ctx.fillStyle = '#779f47'; rrect(ctx, -9, -9, 18, 15, 3); ctx.fill();
  ctx.fillStyle = '#fff0ae';
  for (const n of [-4, 3]) { ctx.fillRect(n, -9, 1.6, 17); ctx.fillRect(-9, n, 18, 1.6); }
  ctx.restore();
};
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
  const tet = tetNow();
  for (const [x, y] of TREE_FRUIT) {
    if (tet && (y < -15 || Math.abs(x) > 18)) flower(ctx, x, y, 7, x < 0 ? '#ffb2be' : '#ffe266');
    else { ctx.save(); ctx.translate(x, y); ctx.scale(0.42, 0.42); mandarinBody(); ctx.restore(); }
  }
  TREE_PACKETS.forEach(([x, y], i) => {
    const sway = reduce ? 0 : Math.sin(t * 1.6 + i * 1.7) * 0.12;
    ctx.save(); ctx.translate(x, y); ctx.rotate(sway);
    ctx.strokeStyle = '#c99a3c'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(0, -3); ctx.lineTo(0, 2); ctx.stroke();
    ctx.translate(0, 8); redPacket(9, 13); ctx.restore();
  });
  // A lantern hanging off each side.
  for (const [x, s] of [[-34, 1], [34, -1]]) { ctx.save(); ctx.translate(x, 6); redLantern(1, reduce ? 0 : Math.sin(t * 1.3 + s) * 0.1); ctx.restore(); }
  ctx.restore();
  if (tet) { riceParcel(-22, 2, -.18); riceParcel(22, 2, .18); }
};
// Red packets drifting slowly round the spring.
const DRIFTING = [{ x: 260, y: 419, p: 0 }, { x: 710, y: 224, p: 2.1 }, { x: 446, y: 479, p: 4.2 }].map((f) => onLayout(f));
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
  if (tetNow() && packetWish !== 'Chúc mừng năm mới') packetWish = 'Chúc mừng năm mới';
  else {
    const choices = WISHES.filter(w => w !== packetWish);
    packetWish = choices[Math.floor(rand(0, choices.length))];
  }
  const c = capyNamed(me);
  if (c) { c.happy = 1; }
  if (navigator.vibrate) navigator.vibrate(12);
  if (reduce) stillFestival(t, 4.2);
};
// On a still spring, show the result straight away and clear it without starting the frame loop.
const stillFestival = (t, seconds) => {
  draw(t);
  setTimeout(() => { if (!document.hidden) draw(now()); }, seconds * 1000 + 30);
};
// The packet falling and opening, and the wish, over everything else.
const drawPacketWish = (t) => {
  const k = reduce && t - packetDropAt < 4.2 ? 1.5 : t - packetDropAt;
  if (k < 0 || k > 4.2) return;
  const x0 = ISLAND.x + 16, y0 = ISLAND.y - 74, x1 = ISLAND.x + 52, y1 = ISLAND.y + 22;
  if (k < 0.7) {
    const e = k / 0.7;
    ctx.save(); ctx.translate(x0 + (x1 - x0) * e, y0 + (y1 - y0) * e * e - Math.sin(e * Math.PI) * 20); ctx.rotate(e * 2.4);
    redPacket(10, 15); ctx.restore();
    return;
  }
  if (!reduce && drawPacketWish.done !== packetDropAt) {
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
  const w = ctx.measureText(packetWish).width + fs * 1.2, h = fs * 1.6, y = y1 + 38 - m * 5;
  const x = clamp(x1, w / 2 + 8, VW - w / 2 - 8);
  ctx.fillStyle = '#d93a3c'; rrect(ctx, x - w / 2, y - h / 2, w, h, h / 2); ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = '#ffd36e'; rrect(ctx, x - w / 2 + 2, y - h / 2 + 2, w - 4, h - 4, h / 2 - 2); ctx.stroke();
  ctx.fillStyle = '#ffe9a8'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(packetWish, x, y + 1);
  ctx.restore();
};
// At night the lanterns glow.
const drawLunarGlow = (t) => {
  if (light.glow < 0.01) return;
  const flicker = 0.9 + Math.sin(t * 5) * 0.06;
  for (const x of [-34, 34]) {
    ctx.globalAlpha = light.glow * 0.7 * flicker;
    ctx.drawImage(glowSprite, ISLAND.x + x - 26, ISLAND.y - 96 - 26, 52, 52);
  }
  ctx.globalAlpha = light.glow * 0.35 * flicker;
  ctx.drawImage(glowSprite, ISLAND.x - 70, ISLAND.y - 140, 140, 140);
  ctx.globalAlpha = 1;
};

// ---- Songkran and Thingyan ----
// Short sprays of golden padauk. On the shared days they sit by the silver bowl.
const padaukSpray = (x, y, tilt) => {
  ctx.save(); ctx.translate(x, y); ctx.rotate(tilt);
  ctx.fillStyle = '#387358'; ellipse(ctx, -6, -1, 11, 4, .48); ctx.fill();
  ctx.fillStyle = '#75ae69'; ellipse(ctx, 1, -6, 11, 4, -1.23); ctx.fill();
  for (const [dx, dy] of [[-7,-6],[3,-8],[8,0],[-4,3],[1,-2]]) {
    flower(ctx, dx, dy, 5.6, dy === -2 ? '#ffef83' : '#ffc739');
    ctx.fillStyle = '#e88b31'; ellipse(ctx, dx, dy, 1.5, 1.5); ctx.fill();
  }
  ctx.restore();
};
const drawThingyan = t => {
  // A round earthenware water pot with a painted band and a leafy spray.
  ctx.fillStyle = '#49603444'; ellipse(ctx, 1, 2, 28, 7); ctx.fill();
  const glaze = ctx.createLinearGradient(-24, 0, 24, 0);
  glaze.addColorStop(0, '#b45138'); glaze.addColorStop(.38, '#ffac76'); glaze.addColorStop(1, '#ad4c38');
  ctx.fillStyle = glaze; ellipse(ctx, 0, -16, 25, 20); ctx.fill();
  ctx.fillStyle = '#ef8958'; rrect(ctx, -17, -40, 34, 14, 4); ctx.fill();
  ctx.fillStyle = '#ffbe7e'; ellipse(ctx, 0, -40, 20, 6); ctx.fill();
  ctx.fillStyle = '#75cfd1'; ellipse(ctx, 0, -40, 16, 4); ctx.fill();
  ctx.strokeStyle = '#ffe7a3'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-24,-18); ctx.quadraticCurveTo(0,-10,24,-18); ctx.stroke();
  for (let i = -2; i <= 2; i++) {
    ctx.fillStyle = '#fff0ae'; ellipse(ctx, i * 8, -8 - i * i * .65, 2, 2); ctx.fill();
  }
  ctx.save(); ctx.translate(0,-40); ctx.rotate(reduce ? 0 : .04 * Math.sin(t * 1.7));
  for (const side of [-1,1]) {
    ctx.fillStyle = '#4a9262'; ellipse(ctx, side * 10,-15, 20, 5.5, -side * .96); ctx.fill();
    padaukSpray(side * 19, -9, side * .8);
  }
  padaukSpray(0,-24,0);
  ctx.restore();
  padaukSpray(27, 0, 1.2);
};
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
  if (festivalsOn.some(f => f.key === 'thingyan')) padaukSpray(-27, -3, -.6);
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
  const from = mine || capys[0], to = mine ? theirs : capys[1];
  throwWater(from, to, t);
  if (feast === 'thingyan' && !reduce) throwWater(to, from, t + .95);
  if (navigator.vibrate) navigator.vibrate(10);
  if (reduce) stillFestival(t, 1.7);
};
const updateSongkran = (t) => {
  if (reduce) return;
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
    if (t < s.at) continue;
    const k = reduce ? .72 : (t - s.at) / THROW_SECONDS;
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
      const r = 6.1 - i * 0.38;
      ctx.fillStyle = '#59c9f8'; ellipse(ctx, x, y, r, r * 1.25); ctx.fill();
      ctx.lineWidth = 1.6; ctx.strokeStyle = '#e4fbff'; ctx.stroke();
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


// A word or two in a little rounded tag, its middle at (x, y).
const festTag = (text, x, y, alpha, bg, edge, ink) => {
  const fs = Math.min(28, 11.5 * pondPerPx);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `600 ${fs.toFixed(1)}px Fredoka, Figtree, sans-serif`;
  const w = ctx.measureText(text).width + fs * 1.2, h = fs * 1.6;
  const cx = clamp(x, w / 2 + 8, VW - w / 2 - 8);
  ctx.fillStyle = bg; rrect(ctx, cx - w / 2, y - h / 2, w, h, h / 2); ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = edge; rrect(ctx, cx - w / 2 + 2, y - h / 2 + 2, w - 4, h - 4, h / 2 - 2); ctx.stroke();
  ctx.fillStyle = ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, cx, y + 1);
  ctx.restore();
};
// A small flame, its foot at (0, 0), flickering.
const festFlame = (s, t, i = 0) => {
  const f = reduce ? 1 : 1 + Math.sin(t * 11 + i * 2.1) * 0.08 + Math.sin(t * 17 + i) * 0.05;
  ctx.save(); ctx.scale(s, s * f);
  ctx.fillStyle = 'rgba(255,190,80,.35)'; ellipse(ctx, 0, -4, 4.5, 6); ctx.fill();
  ctx.fillStyle = '#ffb347'; ctx.beginPath(); ctx.moveTo(0, -10); ctx.quadraticCurveTo(3.2, -3, 0, 0.5); ctx.quadraticCurveTo(-3.2, -3, 0, -10); ctx.fill();
  ctx.fillStyle = '#fff2b0'; ctx.beginPath(); ctx.moveTo(0, -6); ctx.quadraticCurveTo(1.6, -2, 0, 0); ctx.quadraticCurveTo(-1.6, -2, 0, -6); ctx.fill();
  ctx.restore();
};
// Things that drift slowly round the spring, each in its own small loop: a list of { x, y, p }.
const driftAt = (f, t, k = 1) => ({ x: f.x + Math.sin(t * 0.12 * k + f.p) * 24, y: f.y + Math.cos(t * 0.1 * k + f.p) * 13 });
const driftSpots = (list) => list.map(([x, y], i) => onLayout({ x, y, p: i * 1.37 }));
const FLOAT_SPOTS = driftSpots([[340, 410], [620, 205], [492, 472], [705, 385], [420, 255], [270, 330]]);

// ---- Lantern Festival: the fifteenth day of the lunar year ----
let skyLanterns = [], nextSkyLantern = 0;
const updateSkyLanterns = (t, dt) => {
  if (!reduce && t > nextSkyLantern && skyLanterns.length < 9) {
    nextSkyLantern = t + rand(1.4, 2.6);
    skyLanterns.push({ x: rand(140, VW - 140), y: rand(380, 520), vx: rand(-6, 6), vy: rand(-22, -14), age: 0, s: rand(0.8, 1.2), p: rand(0, TAU) });
  }
  for (const l of skyLanterns) { l.age += dt; l.x += (l.vx + Math.sin(l.age * 0.7 + l.p) * 6) * dt; l.y += l.vy * dt; }
  skyLanterns = skyLanterns.filter((l) => l.y > -60);
};
const drawSkyLanterns = (t) => {
  for (const l of skyLanterns) {
    // Bigger as it starts (nearer), smaller as it rises away.
    const s = l.s * (0.6 + 0.4 * clamp((l.y + 60) / 560, 0, 1)), a = Math.min(1, l.age / 0.8) * clamp((l.y + 60) / 160, 0, 1);
    ctx.save(); ctx.globalAlpha = a; ctx.translate(l.x, l.y); ctx.scale(s, s);
    ctx.globalAlpha = a * (0.25 + light.glow * 0.5); ctx.drawImage(glowSprite, -26, -24, 52, 52); ctx.globalAlpha = a;
    const g = ctx.createLinearGradient(0, -12, 0, 10);
    g.addColorStop(0, '#ffcf7a'); g.addColorStop(1, '#ff9a4d');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-8, -12); ctx.quadraticCurveTo(0, -15, 8, -12); ctx.lineTo(6, 9); ctx.quadraticCurveTo(0, 11, -6, 9); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff3c4'; ellipse(ctx, 0, 8.5, 5, 1.8); ctx.fill();
    ctx.restore();
  }
};

// ---- Valentine's Day ----
// A pink postbox with a heart on it. Tap it and the two of them swap little cards.
let cardSwapAt = -9;
const drawPostbox = (t) => {
  const wob = Math.max(0, 1 - (t - cardSwapAt) / 0.5), shake = reduce ? 0 : Math.sin((t - cardSwapAt) * 30) * wob * 0.08;
  ctx.save(); ctx.rotate(shake);
  ctx.fillStyle = '#7c6a78'; rrect(ctx, -3, -14, 6, 14, 2); ctx.fill();
  ctx.fillStyle = '#e8789c'; rrect(ctx, -17, -62, 34, 50, 6); ctx.fill();
  ctx.fillStyle = '#ff9fbf'; rrect(ctx, -17, -62, 26, 50, 6); ctx.fill();
  ctx.fillStyle = '#ff9fbf'; ctx.beginPath(); ctx.ellipse(0, -62, 17, 10, 0, Math.PI, TAU); ctx.fill();
  ctx.fillStyle = '#ffb8cf'; ctx.beginPath(); ctx.ellipse(-3, -62, 12, 8, 0, Math.PI, TAU); ctx.fill();
  ctx.fillStyle = '#5b3d55'; rrect(ctx, -9, -52, 18, 3.5, 1.7); ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = '#ffffff'; heartPath(ctx, 0, -32, 9); ctx.stroke();
  ctx.fillStyle = '#ff6f9a'; heartPath(ctx, 0, -32, 9); ctx.fill();
  // A card poking out of the slot.
  ctx.fillStyle = '#fff7f2'; ctx.save(); ctx.translate(4, -53); ctx.rotate(-0.25); rrect(ctx, -6, -8, 12, 8, 1.5); ctx.fill(); ctx.restore();
  ctx.restore();
};
const tapValentine = (t) => {
  if (t - cardSwapAt < 1.6) return;
  cardSwapAt = t;
  if (navigator.vibrate) navigator.vibrate(12);
  if (reduce) draw(t);
};
// The two cards crossing, each from one's head to the other's, then hearts.
const drawCardSwap = (t) => {
  const k = (t - cardSwapAt) / 1.2;
  if (k < 0 || k > 1.05) return;
  const [a, b] = capys.map((c) => toView(headPoint(c)));
  if (k >= 1 && drawCardSwap.done !== cardSwapAt) {
    drawCardSwap.done = cardSwapAt;
    for (const [c, h] of [[capys[0], a], [capys[1], b]]) {
      c.happy = 1;
      for (let i = 0; i < 4; i++) hearts.push({ x: h.x + rand(-14, 14), y: h.y - 8, vx: rand(-14, 14), age: -i * 0.12, big: i === 0 });
    }
  }
  if (k >= 1) return;
  const e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
  [[a, b, -1], [b, a, 1]].forEach(([p, q, side], i) => {
    const x = p.x + (q.x - p.x) * e, y = p.y + (q.y - p.y) * e - Math.sin(e * Math.PI) * 60 + side * Math.sin(e * Math.PI) * 14;
    ctx.save(); ctx.translate(x, y); ctx.rotate((e - 0.5) * side * 0.8);
    ctx.fillStyle = 'rgba(80,40,60,.15)'; rrect(ctx, -10, -6, 22, 16, 2.5); ctx.fill();
    ctx.fillStyle = i ? '#fff0f5' : '#fff7ea'; rrect(ctx, -11, -8, 22, 16, 2.5); ctx.fill();
    ctx.fillStyle = capys[i].tag; heartPath(ctx, 0, -1, 5.5); ctx.fill();
    ctx.restore();
  });
};
const VALENTINE_HEARTS = driftSpots([[330, 420], [610, 215], [492, 472], [700, 370], [430, 250]]);
const drawFloatingHearts = (t) => {
  VALENTINE_HEARTS.forEach((f, i) => {
    const { x, y } = driftAt(f, t);
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 0.3 + f.p) * 0.3);
    waterline(0, 10, 7, t, f.p);
    ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,255,255,.9)'; heartPath(ctx, 0, 0, 8); ctx.stroke();
    ctx.fillStyle = ['#ff8fb1', '#ffb3c9', '#ff6f9a'][i % 3]; heartPath(ctx, 0, 0, 8); ctx.fill();
    ctx.restore();
  });
};

// ---- Holi ----
// Bowls of coloured powder heaped up. Tap them and a soft cloud of colour drifts over the two of them.
const HOLI_COLOURS = ['#ff6fa8', '#ffd23f', '#4ccf8f', '#5ab0ff', '#b27bff', '#ff8a3d'];
let colourPuffs = [], nextColour = 0;
const drawPowderBowls = (t) => {
  for (const [x, y, c] of [[-20, -6, 0], [18, -8, 1], [0, 6, 2], [-2, -22, 3]]) {
    ctx.fillStyle = 'rgba(60,40,50,.18)'; ellipse(ctx, x + 1.5, y + 3, 14, 5); ctx.fill();
    ctx.fillStyle = '#c98a5a'; ctx.beginPath(); ctx.ellipse(x, y, 13, 7, 0, 0, Math.PI); ctx.fill();
    ctx.fillStyle = '#e0a676'; ellipse(ctx, x, y, 13, 4.5); ctx.fill();
    ctx.fillStyle = HOLI_COLOURS[c]; ctx.beginPath(); ctx.ellipse(x, y - 1, 11, 9, 0, Math.PI, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.3)'; ellipse(ctx, x - 4, y - 5, 3.5, 2, -0.3); ctx.fill();
  }
  // A little spilled colour on the rock.
  for (let i = 0; i < 8; i++) { ctx.fillStyle = HOLI_COLOURS[i % 6]; ctx.globalAlpha = 0.55; ellipse(ctx, -30 + i * 8.5, 16 + Math.sin(i * 2) * 3, 2.2, 1.6); ctx.fill(); }
  ctx.globalAlpha = 1;
};
const puffColour = (x, y, n = 6) => {
  for (let i = 0; i < n; i++) {
    colourPuffs.push({ x: x + rand(-20, 20), y: y + rand(-14, 14), vx: rand(-26, 26), vy: rand(-30, -8), r: rand(14, 22), grow: rand(18, 30), age: 0, life: rand(2.2, 3.2), c: HOLI_COLOURS[Math.floor(rand(0, 6))] });
  }
  if (colourPuffs.length > 60) colourPuffs.splice(0, colourPuffs.length - 60);
};
const tapHoli = (t) => {
  for (const c of capys) { const h = toView(headPoint(c)); puffColour(h.x, h.y - 6, 5); c.happy = 1; }
  puffColour(ISLAND.x, ISLAND.y - 20, 4);
  if (navigator.vibrate) navigator.vibrate(12);
  if (reduce) draw(t);
};
const updateHoli = (t, dt) => {
  // Now and then a puff of colour on its own, over one of them.
  if (!reduce && t > nextColour) {
    nextColour = t + rand(14, 24);
    if (nextColour - t < 30 && activity !== 'nap') { const c = capys[Math.random() < 0.5 ? 0 : 1], h = toView(headPoint(c)); puffColour(h.x, h.y, 4); }
  }
  for (const p of colourPuffs) { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.98; p.vy *= 0.98; }
  if (colourPuffs.some((p) => p.age > p.life)) colourPuffs = colourPuffs.filter((p) => p.age <= p.life);
};
const drawColourPuffs = () => {
  for (const p of colourPuffs) {
    const k = p.age / p.life, r = p.r + p.grow * Math.sqrt(k);
    const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
    g.addColorStop(0, p.c); g.addColorStop(1, `${p.c}00`);
    ctx.globalAlpha = 0.55 * Math.min(1, p.age * 4) * (1 - k);
    ctx.fillStyle = g; ellipse(ctx, p.x, p.y, r, r); ctx.fill();
  }
  ctx.globalAlpha = 1;
};
const drawBrightPetals = (t) => {
  FLOAT_SPOTS.forEach((f, i) => {
    const { x, y } = driftAt(f, t);
    ctx.save(); ctx.translate(x, y); ctx.rotate(t * 0.05 + f.p);
    drawFloater('flower', 11, HOLI_COLOURS[i % 6]);
    ctx.restore();
  });
};

// ---- Easter ----
// A basket of eggs on the island, and six more tucked among the rocks. Tap one to find it; find them
// all and there's a little cheer. What's been found is kept on this phone for the day.
const EGG_COLOURS = [['#ffb3c9', '#fff'], ['#b8e3ff', '#ffe28a'], ['#c9b2f5', '#fff'], ['#bde8b0', '#ffb3c9'], ['#ffe28a', '#9fd8cb'], ['#ffc6a8', '#c9b2f5']];
const EGG_SPOTS = [[370, 38], [714, 38], [858, 201], [863, 455], [456, 558], [37, 452]].map(([x, y]) => onLayout({ x, y }));
const eggKey = () => { const n = homeNow(); return `eggs.${n.getFullYear()}`; };
let eggsFound = (() => { try { const v = JSON.parse(saved.get(eggKey()) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } })();
let eggFoundAt = -9, eggsAllAt = -9;
const easterEgg = (x, y, s, [base, band], rot = 0) => {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  ctx.fillStyle = 'rgba(40,30,40,.18)'; ellipse(ctx, 1.5, 2, 6.5, 8.5); ctx.fill();
  ctx.fillStyle = base; ctx.beginPath(); ctx.moveTo(0, -10); ctx.bezierCurveTo(7, -10, 8, 8, 0, 8); ctx.bezierCurveTo(-8, 8, -7, -10, 0, -10); ctx.fill();
  ctx.strokeStyle = band; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-6.6, 0); ctx.quadraticCurveTo(-3, -3, 0, 0); ctx.quadraticCurveTo(3, 3, 6.6, 0); ctx.stroke();
  ctx.fillStyle = band; ellipse(ctx, -3, -5, 1.2, 1.2); ctx.fill(); ellipse(ctx, 2.5, 4, 1.2, 1.2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.55)'; ellipse(ctx, -2.5, -5.5, 1.6, 2.4, -0.4); ctx.fill();
  ctx.restore();
};
const drawEggBasket = (t) => {
  ctx.fillStyle = '#c98a5a'; ctx.beginPath(); ctx.ellipse(0, -10, 24, 15, 0, 0, Math.PI); ctx.fill();
  ctx.strokeStyle = 'rgba(120,70,40,.4)'; ctx.lineWidth = 1;
  for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(i * 7, -10); ctx.lineTo(i * 6, 3); ctx.stroke(); }
  ctx.fillStyle = '#9fd38a';
  for (let i = 0; i < 9; i++) { ctx.beginPath(); const x = -20 + i * 5; ctx.moveTo(x - 2, -10); ctx.lineTo(x, -16 - (i % 2) * 3); ctx.lineTo(x + 2, -10); ctx.fill(); }
  easterEgg(-11, -17, 1, EGG_COLOURS[0], -0.3); easterEgg(2, -20, 1.05, EGG_COLOURS[1], 0.1); easterEgg(13, -16, 0.95, EGG_COLOURS[2], 0.35);
  ctx.fillStyle = '#e0a676'; ctx.beginPath(); ctx.ellipse(0, -10, 24, 5, 0, 0, TAU); ctx.lineWidth = 3; ctx.strokeStyle = '#e0a676'; ctx.stroke();
  // The handle.
  ctx.lineWidth = 3.5; ctx.strokeStyle = '#b97a4c'; ctx.beginPath(); ctx.ellipse(0, -12, 22, 26, 0, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
  ctx.fillStyle = '#ffb3c9'; ellipse(ctx, -18, -26, 4.5, 3, -0.5); ctx.fill(); ellipse(ctx, -12, -28, 4.5, 3, 0.5); ctx.fill();
};
const drawHiddenEggs = (t) => {
  EGG_SPOTS.forEach((e, i) => {
    if (eggsFound.includes(i)) return;
    const peek = reduce ? 0 : Math.max(0, Math.sin(t * 0.8 + i * 1.9)) ** 12 * 2;
    easterEgg(e.x, e.y - peek, 1.92, EGG_COLOURS[i], (i % 2 ? 0.3 : -0.3));
  });
};
const touchEgg = (p, t) => {
  // Let a finger cover a little more than the tiny egg itself.
  const i = EGG_SPOTS.findIndex((e, j) => !eggsFound.includes(j) && Math.hypot(p.x - e.x, p.y - e.y) < 46);
  if (i < 0) return false;
  eggsFound = [...eggsFound, i];
  saved.set(eggKey(), JSON.stringify(eggsFound));
  eggFoundAt = t;
  const e = EGG_SPOTS[i];
  for (let j = 0; j < 8; j++) { const a = (j / 8) * TAU, v = rand(50, 90); sparkles.push({ x: e.x, y: e.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, age: 0 }); }
  if (eggsFound.length === EGG_SPOTS.length) { eggsAllAt = t; throwConfetti(50, ISLAND.x, ISLAND.y - 30); for (const c of capys) c.happy = 1; }
  if (navigator.vibrate) navigator.vibrate(12);
  if (reduce) draw(t);
  return true;
};
const tapEaster = (t) => {
  const left = EGG_SPOTS.length - eggsFound.length;
  eggFoundAt = t;
  if (!left) eggsAllAt = t;
  if (reduce) draw(t);
};
const drawEggCount = (t) => {
  const k = t - eggFoundAt;
  if (k < 0 || k > 2.4) return;
  const left = EGG_SPOTS.length - eggsFound.length;
  const text = left ? `${eggsFound.length} of ${EGG_SPOTS.length} eggs found` : 'You found them all!';
  festTag(text, ISLAND.x, ISLAND.y - 92 - k * 4, Math.min(1, k / 0.2) * Math.min(1, (2.4 - k) / 0.5), '#fff7ea', '#ffb3c9', '#7a4b63');
};

// ---- Vivid Sydney ----
// At night, slow washes of colour sweep over the rocks round the edge, like the light shows.
const VIVID_COLOURS = ['#ff4fa3', '#4fd1ff', '#9b6bff', '#45e0a0', '#ffcf4f'];
const rimPoint = (u) => {
  // Round the rock ring, u from 0 to 1, clockwise from the top left.
  const w = VW - 60, h = VH - 60, per = 2 * (w + h);
  let d = ((u % 1) + 1) % 1 * per;
  if (d < w) return { x: 30 + d, y: 30 };
  d -= w; if (d < h) return { x: VW - 30, y: 30 + d };
  d -= h; if (d < w) return { x: VW - 30 - d, y: VH - 30 };
  d -= w; return { x: 30, y: VH - 30 - d };
};
const drawVivid = (t) => {
  if (light.glow < 0.05) return;
  for (let i = 0; i < 7; i++) {
    const u = (reduce ? i / 7 : t * 0.018 + i / 7), p = rimPoint(u), c = VIVID_COLOURS[(i + Math.floor(t / 6)) % VIVID_COLOURS.length];
    const r = 90 + (reduce ? 0 : Math.sin(t * 0.9 + i) * 20);
    const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
    g.addColorStop(0, c); g.addColorStop(1, `${c}00`);
    ctx.globalAlpha = light.glow * 0.42;
    ctx.fillStyle = g; ellipse(ctx, p.x, p.y, r, r); ctx.fill();
  }
  // Beams sweeping slowly across from the corners.
  for (let i = 0; i < 2; i++) {
    // Up and to the right from the bottom left corner, up and to the left from the bottom right.
    const a = reduce ? 0.6 : Math.sin(t * 0.25 + i * 2) * 0.5 + 0.6, x0 = i ? VW : 0, y0 = VH;
    ctx.save(); ctx.translate(x0, y0); ctx.rotate(i ? a - Math.PI : -a);
    const g = ctx.createLinearGradient(0, 0, 700, 0);
    g.addColorStop(0, `${VIVID_COLOURS[(i * 2 + Math.floor(t / 8)) % 5]}55`); g.addColorStop(1, `${VIVID_COLOURS[0]}00`);
    ctx.globalAlpha = light.glow * 0.5; ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(700, -60); ctx.lineTo(700, 60); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  ctx.globalAlpha = 1;
};

// ---- Dragon Boat Festival ----
// Zongzi on a bamboo leaf, and a dragon boat paddling round the spring. Tap either and the drum
// beats faster and the boat sprints for a moment.
const dragon = { u: 0, x: 0, y: 0, heading: 0, sprintAt: -9 };
const BOAT_PATH = { x: 470, y: 310, rx: 285, ry: 175 };
const dragonAt = (u) => ({ x: BOAT_PATH.x * VW / 900 + Math.cos(u) * BOAT_PATH.rx * VW / 900, y: BOAT_PATH.y + Math.sin(u) * BOAT_PATH.ry });
const updateDragon = (t, dt) => {
  const sprint = t - dragon.sprintAt < 3;
  dragon.u += dt * (reduce ? 0 : sprint ? 0.32 : 0.11);
  const p = dragonAt(dragon.u), q = dragonAt(dragon.u + 0.01);
  dragon.x = p.x; dragon.y = p.y; dragon.heading = Math.atan2(q.y - p.y, q.x - p.x);
};
const drawDragonBoat = (t) => {
  const sprint = t - dragon.sprintAt < 3, stroke = t * (sprint ? 9 : 4.5);
  softShadow(dragon.x + 8, dragon.y + 10, 60, 20, 0.5);
  ctx.save(); ctx.translate(dragon.x, dragon.y); ctx.rotate(dragon.heading);
  waterline(0, 50, 11, t, 1.1);
  // Paddles out each side, dipping together.
  ctx.strokeStyle = '#8a5a3c'; ctx.lineWidth = 1.6;
  for (let i = 0; i < 5; i++) {
    const x = -24 + i * 11, dip = Math.sin(stroke + i * 0.3) * 4;
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x, s * 5); ctx.lineTo(x - 4 + dip, s * 14); ctx.stroke(); }
  }
  // The hull: long and narrow, red with gold scales along it.
  ctx.fillStyle = '#c8333a'; ctx.beginPath(); ctx.moveTo(-40, 0); ctx.quadraticCurveTo(-36, -8, -20, -8); ctx.lineTo(28, -8); ctx.quadraticCurveTo(40, -7, 44, 0); ctx.quadraticCurveTo(40, 7, 28, 8); ctx.lineTo(-20, 8); ctx.quadraticCurveTo(-36, 8, -40, 0); ctx.fill();
  ctx.fillStyle = '#e8484c'; ctx.beginPath(); ctx.moveTo(-36, 0); ctx.quadraticCurveTo(-32, -5, -20, -5); ctx.lineTo(28, -5); ctx.quadraticCurveTo(38, -4, 40, 0); ctx.quadraticCurveTo(38, 4, 28, 5); ctx.lineTo(-20, 5); ctx.quadraticCurveTo(-32, 5, -36, 0); ctx.fill();
  ctx.fillStyle = '#ffcc4d'; for (let i = 0; i < 7; i++) { ellipse(ctx, -26 + i * 9, -6.5, 2, 1.2); ctx.fill(); ellipse(ctx, -26 + i * 9, 6.5, 2, 1.2); ctx.fill(); }
  // Paddlers, little round heads in a row, and the drummer at the front.
  for (let i = 0; i < 5; i++) { ctx.fillStyle = i % 2 ? '#ffd36e' : '#9fd8cb'; ellipse(ctx, -24 + i * 11, 0, 3.3, 3.3); ctx.fill(); }
  ctx.fillStyle = '#c98a5a'; ellipse(ctx, 32, 0, 4.2, 4.2); ctx.fill();
  ctx.fillStyle = '#ffe9c9'; ellipse(ctx, 32, 0, 3, 3); ctx.fill();
  // The dragon's head at the front, and its tail curling up at the back.
  ctx.fillStyle = '#3fa86a'; ellipse(ctx, 47, 0, 7, 5.5); ctx.fill();
  ctx.fillStyle = '#5cc486'; ellipse(ctx, 49, -1, 4.5, 3.5); ctx.fill();
  ctx.fillStyle = '#ffcc4d'; ctx.beginPath(); ctx.moveTo(43, -4); ctx.lineTo(38, -9); ctx.lineTo(45, -6); ctx.fill(); ctx.beginPath(); ctx.moveTo(43, 4); ctx.lineTo(38, 9); ctx.lineTo(45, 6); ctx.fill();
  ctx.fillStyle = '#2b2030'; ellipse(ctx, 50, -2.5, 1.1, 1.1); ctx.fill(); ellipse(ctx, 50, 2.5, 1.1, 1.1); ctx.fill();
  ctx.fillStyle = '#3fa86a'; ctx.beginPath(); ctx.moveTo(-40, 0); ctx.quadraticCurveTo(-50, -2, -52, -8); ctx.quadraticCurveTo(-47, -3, -38, -3); ctx.fill();
  ctx.restore();
};
const dragonTouched = (p) => Math.hypot(p.x - dragon.x, p.y - dragon.y) < 46;
const sprintDragon = (t) => {
  dragon.sprintAt = t;
  addRipple(dragon.x, dragon.y, 0.8, t);
  if (navigator.vibrate) navigator.vibrate([10, 60, 10, 60, 10]);
  if (reduce) draw(t);
};
const drawZongzi = (t) => {
  // A broad bamboo leaf, then three zongzi: green pyramids tied with string.
  ctx.fillStyle = '#5aa874'; ctx.beginPath(); ctx.ellipse(0, -2, 34, 13, -0.1, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.3)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-32, 1); ctx.lineTo(32, -5); ctx.stroke();
  for (const [x, y, s] of [[-12, -4, 1], [12, -6, 0.95], [0, -18, 1.05]]) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = '#3f8a5c'; ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(12, 6); ctx.lineTo(-12, 6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#6dbc87'; ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(4, 6); ctx.lineTo(-12, 6); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#e8d2a6'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(-8, -1); ctx.lineTo(8, 1); ctx.moveTo(-3, -10); ctx.lineTo(5, -4); ctx.stroke();
    ctx.restore();
  }
};

// ---- Qixi ----
// Now and then magpies fly in and make a bridge between the two of them for a few seconds, the way
// they do for the cowherd and the weaver girl; at night two bright stars shine over them.
let bridgeAt = -99, nextBridge = 0;
const updateQixi = (t) => {
  if (!nextBridge) nextBridge = t + 4;
  if (t > nextBridge) { bridgeAt = t; nextBridge = t + rand(22, 36); }
};
const magpie = (x, y, a, flap) => {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.scale(1.5, 1.5);
  ctx.fillStyle = '#2a2838'; ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(-13, -2); ctx.lineTo(-13, 2); ctx.closePath(); ctx.fill();
  ellipse(ctx, 0, 0, 6.5, 3.6); ctx.fill();
  ctx.fillStyle = '#ffffff'; ellipse(ctx, 0.5, 1.2, 3.6, 1.8); ctx.fill();
  ctx.fillStyle = '#2a2838'; ellipse(ctx, 6, -0.5, 3, 2.8); ctx.fill();
  ctx.fillStyle = '#4a6fb5';
  for (const s of [-1, 1]) { ctx.save(); ctx.scale(1, s); ctx.rotate(-0.3 - flap * 0.6); ellipse(ctx, -1, -4.5, 5, 2.2, -0.4); ctx.fill(); ctx.restore(); }
  ctx.fillStyle = '#ffcc4d'; ctx.beginPath(); ctx.moveTo(8.6, -1); ctx.lineTo(11, -0.3); ctx.lineTo(8.6, 0.5); ctx.fill();
  ctx.restore();
};
const BRIDGE_SECONDS = 7;
const drawMagpieBridge = (t) => {
  const k = t - bridgeAt;
  if (k < 0 || k > BRIDGE_SECONDS) return;
  const [a, b] = capys.map((c) => toView(headPoint(c)));
  const n = 8, gather = clamp(k / 1.6, 0, 1), leave = clamp((k - (BRIDGE_SECONDS - 1.4)) / 1.4, 0, 1);
  const lift = 60 + Math.hypot(a.x - b.x, a.y - b.y) * 0.2;
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n, bx = a.x + (b.x - a.x) * u, by = a.y + (b.y - a.y) * u - Math.sin(u * Math.PI) * lift;
    // Each flies in from off the top, and away again.
    const from = { x: bx + (i - n / 2) * 30, y: -40 }, to = { x: bx + (i - n / 2) * 40, y: -60 };
    const e = 1 - (1 - clamp(gather * 1.4 - i * 0.05, 0, 1)) ** 2, l = clamp(leave * 1.3 - (n - i) * 0.03, 0, 1) ** 2;
    const x = from.x + (bx - from.x) * e + (to.x - bx) * l, y = from.y + (by - from.y) * e + (to.y - by) * l;
    const settled = e >= 1 && l <= 0, flap = settled ? 0.15 : 0.5 + Math.sin(t * 20 + i) * 0.5;
    const ang = settled ? Math.atan2(b.y - a.y, b.x - a.x) + (u - 0.5) * -1.2 : Math.atan2(by - from.y, bx - from.x);
    magpie(x, y, ang, flap);
  }
  // Once it's made, a little heart over the middle.
  if (gather >= 1 && leave <= 0) {
    const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 - lift - 18 }, s = Math.min(1, (k - 1.6) / 0.3);
    ctx.globalAlpha = s; ctx.fillStyle = '#ff8fb1'; heartPath(ctx, mid.x, mid.y + (reduce ? 0 : Math.sin(t * 3) * 2), 7 * s); ctx.fill(); ctx.globalAlpha = 1;
  }
};
const drawQixiStars = (t) => {
  // Two stars, one over each of them, brighter at night.
  const a = 0.25 + light.glow * 0.75;
  capys.forEach((c, i) => {
    const h = toView(headPoint(c)), tw = reduce ? 1 : 0.8 + Math.sin(t * 2.5 + i * 2) * 0.2;
    ctx.globalAlpha = a * 0.5 * tw; ctx.drawImage(glowSprite, h.x - 30, h.y - 88, 60, 60);
    ctx.globalAlpha = a * tw; ctx.fillStyle = i ? '#ffe9a8' : '#cfe3ff'; starPath(h.x, h.y - 58, 9 * tw); ctx.fill();
  });
  ctx.globalAlpha = 1;
};
const QIXI_STARS = driftSpots([[300, 380], [640, 190], [492, 472], [720, 330], [420, 230], [250, 300], [500, 360]]);
const drawWaterStars = (t) => {
  QIXI_STARS.forEach((f, i) => {
    const { x, y } = driftAt(f, t, 0.6), tw = reduce ? 1 : 0.6 + Math.sin(t * 2 + i * 1.3) * 0.4;
    ctx.globalAlpha = (0.35 + light.glow * 0.5) * tw; ctx.fillStyle = '#fff6c9'; starPath(x, y, 4); ctx.fill();
  });
  ctx.globalAlpha = 1;
};

// ---- Mid-Autumn Festival ----
// A rabbit lantern and a plate of mooncakes on the island, and the full moon on the water at night.
// Tap the rabbit and it gives a hop and glows brighter.
let rabbitHopAt = -9;
const mooncake = (x, y, s) => {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = '#b8763a'; ellipse(ctx, 0, 2, 10, 5); ctx.fill();
  ctx.fillStyle = '#d99a52'; ellipse(ctx, 0, 0, 10, 5); ctx.fill();
  ctx.strokeStyle = '#b8763a'; ctx.lineWidth = 0.8;
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; ctx.beginPath(); ctx.ellipse(Math.cos(a) * 7.5, Math.sin(a) * 3.6, 1.6, 0.9, a, 0, TAU); ctx.stroke(); }
  ctx.beginPath(); ctx.ellipse(0, 0, 4.2, 2, 0, 0, TAU); ctx.stroke();
  ctx.restore();
};
const drawRabbitLantern = (t) => {
  const k = t - rabbitHopAt, hop = k < 0.5 ? Math.sin((k / 0.5) * Math.PI) * 12 : 0;
  // The plate of mooncakes.
  ctx.fillStyle = '#f4f1ea'; ellipse(ctx, 14, 2, 18, 7); ctx.fill();
  ctx.fillStyle = '#e2ddd2'; ellipse(ctx, 14, 2, 13, 4.5); ctx.fill();
  mooncake(8, -1, 0.85); mooncake(21, 0, 0.8); mooncake(14, -6, 0.85);
  // The rabbit: a white paper lantern with pink ears, sitting up.
  ctx.save(); ctx.translate(-16, -hop);
  const g = ctx.createRadialGradient(-2, -14, 2, 0, -12, 18);
  g.addColorStop(0, '#fffaf0'); g.addColorStop(1, '#ffe0c4');
  ctx.fillStyle = g; ellipse(ctx, 0, -12, 15, 11); ctx.fill();
  ellipse(ctx, 11, -20, 7.5, 7); ctx.fill();
  for (const [x, r] of [[8, -0.5], [13, 0.1]]) { ctx.fillStyle = '#fffaf0'; ellipse(ctx, x, -31, 2.8, 8, r); ctx.fill(); ctx.fillStyle = '#ffb3c9'; ellipse(ctx, x, -31, 1.3, 5.5, r); ctx.fill(); }
  ctx.fillStyle = '#e0403f'; ellipse(ctx, 14, -21, 1.3, 1.3); ctx.fill();
  ctx.fillStyle = '#ffb3c9'; ellipse(ctx, 17.5, -18.5, 1.2, 1); ctx.fill();
  ctx.strokeStyle = 'rgba(220,120,90,.35)'; ctx.lineWidth = 0.8;
  for (const x of [-7, 0, 7]) { ctx.beginPath(); ctx.ellipse(x * 0.5, -12, Math.abs(x) + 3, 10.5, 0, 0, TAU); ctx.stroke(); }
  ctx.fillStyle = '#e0403f'; ellipse(ctx, -14, -12, 2.4, 2.4); ctx.fill();
  ctx.fillStyle = '#c99a3c'; rrect(ctx, -9, -1.5, 2.5, 4, 1); ctx.fill(); rrect(ctx, 6, -1.5, 2.5, 4, 1); ctx.fill();
  ctx.restore();
};
const tapMidAutumn = (t) => {
  rabbitHopAt = t;
  for (let i = 0; i < 6; i++) sparkles.push({ x: ISLAND.x - 16 + rand(-10, 10), y: ISLAND.y - 30, vx: rand(-40, 40), vy: rand(-80, -40), age: 0 });
  if (navigator.vibrate) navigator.vibrate(10);
  if (reduce) draw(t);
};
// The moon on the water: soft by day, bright at night, its edge broken up by little ripples.
const MOON_SPOT = onLayout({ x: 700, y: 205 });
const drawMoonOnWater = (t) => {
  const a = 0.14 + light.glow * 0.5;
  const g = ctx.createRadialGradient(MOON_SPOT.x, MOON_SPOT.y, 0, MOON_SPOT.x, MOON_SPOT.y, 120);
  g.addColorStop(0, 'rgba(255,244,200,.55)'); g.addColorStop(1, 'rgba(255,244,200,0)');
  ctx.globalAlpha = a; ctx.fillStyle = g; ellipse(ctx, MOON_SPOT.x, MOON_SPOT.y, 120, 120); ctx.fill();
  ctx.fillStyle = '#fff6d6'; ellipse(ctx, MOON_SPOT.x, MOON_SPOT.y, 38, 38); ctx.fill();
  ctx.fillStyle = 'rgba(230,214,170,.5)'; ellipse(ctx, MOON_SPOT.x - 12, MOON_SPOT.y - 8, 9, 7); ctx.fill(); ellipse(ctx, MOON_SPOT.x + 14, MOON_SPOT.y + 12, 6, 5); ctx.fill(); ellipse(ctx, MOON_SPOT.x + 8, MOON_SPOT.y - 18, 4, 3.5); ctx.fill();
  // Ripples crossing it.
  ctx.strokeStyle = 'rgba(160,210,220,.6)'; ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    const y = MOON_SPOT.y - 30 + i * 20 + (reduce ? 0 : Math.sin(t * 0.8 + i) * 3), w = 38 - Math.abs(i - 1.5) * 8;
    ctx.beginPath(); ctx.moveTo(MOON_SPOT.x - w, y); ctx.quadraticCurveTo(MOON_SPOT.x, y + (reduce ? 0 : Math.sin(t * 1.3 + i) * 3), MOON_SPOT.x + w, y); ctx.stroke();
  }
  ctx.globalAlpha = 1;
};
const drawMidAutumnGlow = (t) => {
  if (light.glow < 0.01) return;
  const bright = 1 + Math.max(0, 1 - (t - rabbitHopAt) / 1.5);
  ctx.globalAlpha = light.glow * 0.5 * bright; ctx.drawImage(glowSprite, ISLAND.x - 16 - 40, ISLAND.y - 52 - 40, 80, 80);
  ctx.globalAlpha = light.glow * 0.45; ctx.drawImage(glowSprite, MOON_SPOT.x - 110, MOON_SPOT.y - 110, 220, 220);
  ctx.globalAlpha = 1;
};

// ---- Halloween ----
// A jack-o'-lantern on the island, glowing from inside. Tap it and bats flutter out.
let bats = [], pumpkinAt = -9;
const drawPumpkin = (t) => {
  const k = t - pumpkinAt, jump = k < 0.4 ? Math.sin((k / 0.4) * Math.PI) * 6 : 0;
  ctx.save(); ctx.translate(0, -jump);
  ctx.fillStyle = 'rgba(60,40,30,.2)'; ellipse(ctx, 2, 2, 28, 7); ctx.fill();
  for (const [x, rx, c] of [[-14, 13, '#e8782e'], [14, 13, '#e8782e'], [-6, 13, '#f28c3a'], [6, 13, '#f28c3a'], [0, 12, '#ff9d48']]) { ctx.fillStyle = c; ellipse(ctx, x, -18, rx, 19); ctx.fill(); }
  ctx.fillStyle = 'rgba(255,255,255,.18)'; ellipse(ctx, -8, -28, 4, 7, 0.2); ctx.fill();
  ctx.fillStyle = '#5a7a3a'; rrect(ctx, -2.5, -42, 5, 8, 2); ctx.fill();
  ctx.strokeStyle = '#6fa84a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(2, -38); ctx.quadraticCurveTo(10, -44, 12, -36); ctx.stroke();
  // The face, lit from inside: brighter at night, and flaring when tapped.
  const lit = Math.min(1, 0.55 + light.glow * 0.45 + Math.max(0, 1 - k / 0.8) * 0.5) * (reduce ? 1 : 0.92 + Math.sin(t * 9) * 0.08);
  ctx.fillStyle = `rgba(255,${Math.round(200 + 40 * lit)},90,${lit.toFixed(3)})`;
  ctx.beginPath(); ctx.moveTo(-11, -24); ctx.lineTo(-5, -24); ctx.lineTo(-8, -30); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(5, -24); ctx.lineTo(11, -24); ctx.lineTo(8, -30); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-12, -15); ctx.lineTo(-8, -12); ctx.lineTo(-4, -15); ctx.lineTo(0, -11); ctx.lineTo(4, -15); ctx.lineTo(8, -12); ctx.lineTo(12, -15); ctx.quadraticCurveTo(0, -3, -12, -15); ctx.fill();
  ctx.restore();
};
const tapHalloween = (t) => {
  pumpkinAt = t;
  for (let i = 0; i < 5; i++) bats.push({ x: ISLAND.x + rand(-8, 8), y: ISLAND.y - 30, vx: rand(-60, 90), vy: rand(-90, -50), age: -i * 0.08, p: rand(0, TAU) });
  if (navigator.vibrate) navigator.vibrate(12);
  if (reduce) draw(t);
};
const updateBats = (t, dt) => {
  for (const b of bats) { b.age += dt; if (b.age < 0) continue; b.x += (b.vx + Math.sin(b.age * 6 + b.p) * 30) * dt; b.y += (b.vy + Math.cos(b.age * 5 + b.p) * 20) * dt; }
  if (bats.some((b) => b.age > 3)) bats = bats.filter((b) => b.age <= 3);
};
const drawBats = (t) => {
  for (const b of bats) {
    if (b.age < 0) continue;
    const flap = Math.sin(b.age * 22 + b.p), a = Math.min(1, b.age * 5) * Math.min(1, (3 - b.age) / 0.6);
    ctx.save(); ctx.globalAlpha = a; ctx.translate(b.x, b.y); ctx.fillStyle = '#3a2b45';
    ellipse(ctx, 0, 0, 3.4, 4); ctx.fill();
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(0, -1); ctx.quadraticCurveTo(s * 7, -6 - flap * 5, s * 13, -2 - flap * 6); ctx.quadraticCurveTo(s * 9, 0, s * 8, 3); ctx.quadraticCurveTo(s * 5, 0, 0, 2); ctx.fill();
    }
    ctx.beginPath(); ctx.moveTo(-2.5, -3); ctx.lineTo(-1.5, -6.5); ctx.lineTo(-0.5, -3.5); ctx.moveTo(2.5, -3); ctx.lineTo(1.5, -6.5); ctx.lineTo(0.5, -3.5); ctx.fill();
    ctx.fillStyle = '#ffe28a'; ellipse(ctx, -1.2, -1.5, 0.7, 0.7); ctx.fill(); ellipse(ctx, 1.2, -1.5, 0.7, 0.7); ctx.fill();
    ctx.restore();
  }
};
const drawHalloweenGlow = (t) => {
  if (light.glow < 0.01) return;
  ctx.globalAlpha = light.glow * 0.6 * (reduce ? 1 : 0.9 + Math.sin(t * 9) * 0.08);
  ctx.drawImage(glowSprite, ISLAND.x - 50, ISLAND.y - 70, 100, 100);
  ctx.globalAlpha = 1;
};
const TINY_PUMPKINS = driftSpots([[350, 420], [640, 200], [492, 472]]);
const drawTinyPumpkins = (t) => {
  for (const f of TINY_PUMPKINS) {
    const { x, y } = driftAt(f, t);
    ctx.save(); ctx.translate(x, y); waterline(0, 11, 8, t, f.p);
    for (const [dx, c] of [[-4, '#e8782e'], [4, '#e8782e'], [0, '#ff9d48']]) { ctx.fillStyle = c; ellipse(ctx, dx, 0, 5, 6); ctx.fill(); }
    ctx.fillStyle = '#5a7a3a'; rrect(ctx, -1, -8, 2, 3, 1); ctx.fill();
    ctx.restore();
  }
};

// ---- Diwali ----
// A rangoli on the island with little clay lamps round it, and lamps floating on the water. Tap the
// rangoli and every flame flares up, with sparkles.
let diyaFlareAt = -9;
const diya = (x, y, s, t, i) => {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = '#a5532e'; ctx.beginPath(); ctx.moveTo(-8, -2); ctx.quadraticCurveTo(0, 7, 8, -2); ctx.quadraticCurveTo(10, -3, 9, -4); ctx.lineTo(-9, -4); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#d77a45'; ellipse(ctx, 0, -3.5, 8.5, 2.6); ctx.fill();
  ctx.fillStyle = '#ffd36e'; ellipse(ctx, 0, -3.5, 5.5, 1.5); ctx.fill();
  ctx.translate(5, -4);
  const flare = 1 + Math.max(0, 1 - (t - diyaFlareAt) / 1.2) * 0.8;
  festFlame(0.9 * flare, t, i);
  ctx.restore();
};
const RANGOLI = ['#ff6f9a', '#ffcc4d', '#4ccf8f', '#5ab0ff', '#b27bff', '#ff8a3d'];
const drawRangoli = (t) => {
  ctx.save(); ctx.scale(1, 0.46);
  for (let ring = 3; ring >= 0; ring--) {
    const r = 10 + ring * 9, n = 6 + ring * 4;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + ring * 0.3;
      ctx.fillStyle = RANGOLI[(i + ring) % RANGOLI.length];
      ctx.save(); ctx.translate(Math.cos(a) * r, Math.sin(a) * r); ctx.rotate(a); ellipse(ctx, 0, 0, 5.5, 2.6); ctx.fill(); ctx.restore();
    }
  }
  ctx.fillStyle = '#fff3c4'; ellipse(ctx, 0, 0, 6, 6); ctx.fill();
  ctx.fillStyle = '#ff6f9a'; ellipse(ctx, 0, 0, 3, 3); ctx.fill();
  ctx.restore();
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.5; diya(Math.cos(a) * 40, Math.sin(a) * 17 - 2, 1, t, i); }
};
const tapDiwali = (t) => {
  diyaFlareAt = t;
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, v = rand(60, 110); sparkles.push({ x: ISLAND.x, y: ISLAND.y - 8, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20, age: 0 }); }
  if (navigator.vibrate) navigator.vibrate(12);
  if (reduce) draw(t);
};
const FLOATING_DIYAS = driftSpots([[330, 415], [615, 205], [492, 472], [705, 380], [425, 255], [260, 330]]);
const drawFloatingDiyas = (t) => {
  FLOATING_DIYAS.forEach((f, i) => { const { x, y } = driftAt(f, t, 0.8); ctx.save(); ctx.translate(x, y); waterline(0, 12, 6, t, f.p); ctx.restore(); diya(x, y, 1.1, t, i + 6); });
};
const drawDiwaliGlow = (t) => {
  const a = 0.15 + light.glow * 0.85, flare = 1 + Math.max(0, 1 - (t - diyaFlareAt) / 1.2);
  for (const f of FLOATING_DIYAS) { const { x, y } = driftAt(f, t, 0.8); ctx.globalAlpha = a * 0.6; ctx.drawImage(glowSprite, x - 22, y - 30, 44, 44); }
  ctx.globalAlpha = a * 0.55 * flare; ctx.drawImage(glowSprite, ISLAND.x - 64, ISLAND.y - 50, 128, 100);
  ctx.globalAlpha = 1;
};

// ---- Loy Krathong ----
// Krathongs (little lotus boats of banana leaf, with flowers, a candle and incense) wait on the
// island. Tap it and one's set on the water, and floats slowly away across the spring with its
// candle lit, the way you'd let go of your worries.
let krathongs = [];
const krathong = (s, t, i) => {
  ctx.save(); ctx.scale(s, s);
  ctx.fillStyle = '#3f8a5c'; ellipse(ctx, 0, 2, 13, 6); ctx.fill();
  // Folded leaf points round the edge.
  for (let j = 0; j < 10; j++) {
    const a = (j / 10) * TAU, x = Math.cos(a) * 11, y = Math.sin(a) * 4.6 - 1;
    ctx.fillStyle = j % 2 ? '#5aa874' : '#6dbc87';
    ctx.beginPath(); ctx.moveTo(x * 0.7, y * 0.7); ctx.lineTo(x * 1.12, y * 1.12 - 4); ctx.lineTo(x * 0.9 + 2, y * 0.9); ctx.closePath(); ctx.fill();
  }
  // Flowers: marigolds and white ones.
  for (const [x, y, c] of [[-5, -3, '#ff9d2e'], [5, -3, '#ffffff'], [0, 1, '#ff9d2e'], [-7, 1, '#ffffff'], [7, 1, '#ffb3c9']]) { ctx.fillStyle = c; ellipse(ctx, x, y, 2.6, 2.2); ctx.fill(); }
  // The candle and two sticks of incense.
  ctx.fillStyle = '#fff3c4'; rrect(ctx, -1.2, -10, 2.4, 8, 1); ctx.fill();
  ctx.strokeStyle = '#8a5a3c'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(3, -3); ctx.lineTo(4.5, -13); ctx.moveTo(-3, -3); ctx.lineTo(-4, -12); ctx.stroke();
  ctx.translate(0, -10); festFlame(0.7, t, i);
  ctx.restore();
};
const drawKrathongIsland = (t) => {
  krathong(1.1, t, 0);
  ctx.save(); ctx.translate(-24, 4); krathong(0.95, t, 1); ctx.restore();
  ctx.save(); ctx.translate(24, 5); krathong(0.9, t, 2); ctx.restore();
};
const tapLoyKrathong = (t) => {
  if (krathongs.length >= 6) krathongs.shift();
  krathongs.push({ x: ISLAND.x + 46, y: ISLAND.y + 26, vx: rand(10, 16), vy: rand(-3, 5), at: t, p: rand(0, TAU) });
  addRipple(ISLAND.x + 46, ISLAND.y + 26, 0.6, t);
  if (navigator.vibrate) navigator.vibrate(10);
  if (reduce) draw(t);
};
const updateKrathongs = (t, dt) => {
  for (const k of krathongs) { k.x += (k.vx + Math.sin(t * 0.3 + k.p) * 3) * dt; k.y += (k.vy + Math.cos(t * 0.25 + k.p) * 4) * dt; if (k.y < 130 || k.y > 470) k.vy *= -1; }
  krathongs = krathongs.filter((k) => k.x < VW - 110);
};
const drawKrathongs = (t) => {
  krathongs.forEach((k, i) => {
    const fade = clamp((VW - 110 - k.x) / 80, 0, 1);
    ctx.save(); ctx.globalAlpha = fade; ctx.translate(k.x, k.y); waterline(0, 16, 8, t, k.p); krathong(1.15, t, i + 3); ctx.restore();
  });
};
const drawKrathongGlow = (t) => {
  if (light.glow < 0.01) return;
  for (const k of krathongs) { ctx.globalAlpha = light.glow * 0.7 * clamp((VW - 110 - k.x) / 80, 0, 1); ctx.drawImage(glowSprite, k.x - 26, k.y - 40, 52, 52); }
  ctx.globalAlpha = light.glow * 0.6; ctx.drawImage(glowSprite, ISLAND.x - 55, ISLAND.y - 60, 110, 90);
  ctx.globalAlpha = 1;
};

// ---- Cherry blossom ----
const CHERRY_COLOURS = ['#ffc8d9', '#ffd9e5', '#ffb3c9', '#fff0f5'];

// ---- White Day (14 March) ----
// A month after Valentine's, love given back: a white gift box tied with a lilac ribbon. Tap it and
// the lid pops and marshmallows and little cookies tumble out to the two of them.
let giftOpenAt = -9, treats = [];
const drawGiftBox = (t) => {
  const k = t - giftOpenAt, lid = k >= 0 && k < 0.9 ? Math.sin(Math.min(1, k / 0.35) * Math.PI / 2) * (1 - Math.max(0, (k - 0.5) / 0.4)) : 0;
  ctx.fillStyle = 'rgba(60,40,60,.18)'; ellipse(ctx, 2, 1, 24, 6); ctx.fill();
  ctx.fillStyle = '#efe8f5'; rrect(ctx, -20, -34, 40, 34, 5); ctx.fill();
  ctx.fillStyle = '#ffffff'; rrect(ctx, -20, -34, 28, 34, 5); ctx.fill();
  ctx.fillStyle = '#b9a3f5'; ctx.fillRect(-4, -34, 8, 34);
  // The lid, lifting off when it's tapped.
  ctx.save(); ctx.translate(0, -34 - lid * 18); ctx.rotate(-lid * 0.35);
  ctx.fillStyle = '#f6f1fb'; rrect(ctx, -23, -10, 46, 11, 4); ctx.fill();
  ctx.fillStyle = '#ffffff'; rrect(ctx, -23, -10, 32, 11, 4); ctx.fill();
  ctx.fillStyle = '#b9a3f5'; ctx.fillRect(-4, -10, 8, 11);
  // The bow.
  ctx.fillStyle = '#a68ee6';
  ctx.beginPath(); ctx.moveTo(0, -10); ctx.quadraticCurveTo(-18, -26, -14, -8); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(0, -10); ctx.quadraticCurveTo(18, -26, 14, -8); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c9b7f7'; ellipse(ctx, -8, -16, 3, 2, 0.6); ctx.fill(); ellipse(ctx, 8, -16, 3, 2, -0.6); ctx.fill();
  ctx.fillStyle = '#8f76d6'; ellipse(ctx, 0, -10, 3.2, 3.2); ctx.fill();
  ctx.restore();
};
const tapWhiteDay = (t) => {
  if (t - giftOpenAt < 1) return;
  giftOpenAt = t;
  const from = { x: ISLAND.x, y: ISLAND.y - 40 };
  capys.forEach((c, j) => {
    const h = toView(headPoint(c));
    for (let i = 0; i < 3; i++) treats.push({ from, to: { x: h.x + rand(-12, 12), y: h.y - 6 }, at: t + i * 0.12 + j * 0.05, kind: i % 2 ? 'cookie' : 'mallow', c });
  });
  if (navigator.vibrate) navigator.vibrate(12);
  if (reduce) draw(t);
};
const drawTreats = (t) => {
  if (!treats.length) return;
  for (const tr of treats) {
    const k = (t - tr.at) / 0.8;
    if (k < 0 || k > 1) continue;
    const x = tr.from.x + (tr.to.x - tr.from.x) * k, y = tr.from.y + (tr.to.y - tr.from.y) * k - Math.sin(k * Math.PI) * 70;
    ctx.save(); ctx.translate(x, y); ctx.rotate(k * 5);
    if (tr.kind === 'tangyuan') tangyuan(0, 0, 6, tr.pink);
    else if (tr.kind === 'mallow') { ctx.fillStyle = '#fffaf6'; rrect(ctx, -6, -5, 12, 10, 4); ctx.fill(); ctx.fillStyle = '#ffd9e4'; rrect(ctx, -6, 1, 12, 4, 2); ctx.fill(); }
    else { ctx.fillStyle = '#f1d3a6'; heartPath(ctx, 0, 2, 7); ctx.fill(); ctx.fillStyle = '#fff7fb'; heartPath(ctx, 0, 1.5, 4); ctx.fill(); }
    ctx.restore();
  }
  // Each one that lands gives a heart.
  for (const tr of treats) if (!tr.done && t - tr.at >= 0.8) { tr.done = true; tr.c.happy = 1; hearts.push({ x: tr.to.x, y: tr.to.y - 6, vx: rand(-10, 10), age: 0 }); }
  if (treats.every((tr) => tr.done)) treats = [];
};
// Hearts on the water in white and soft lilac.
const WHITE_HEARTS = ['#ffffff', '#f3edfc', '#e6dafd'];
const drawWhiteHearts = (t) => {
  VALENTINE_HEARTS.forEach((f, i) => {
    const { x, y } = driftAt(f, t);
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 0.3 + f.p) * 0.3);
    waterline(0, 10, 7, t, f.p);
    ctx.lineWidth = 2; ctx.strokeStyle = '#c9b7f7'; heartPath(ctx, 0, 0, 8); ctx.stroke();
    ctx.fillStyle = WHITE_HEARTS[i % 3]; heartPath(ctx, 0, 0, 8); ctx.fill();
    ctx.restore();
  });
};

// ---- Dongzhi (the winter solstice festival) ----
// A bowl of tangyuan, sweet rice balls in pink and white, on a lily pad of its own (the Christmas
// tree has the island then), with a few more bobbing about in the spring. Tap the bowl and each of
// them gets one, with a puff of steam.
const DONGZHI = { 2026: [12, 22], 2027: [12, 22], 2028: [12, 21], 2029: [12, 21], 2030: [12, 22], 2031: [12, 22], 2032: [12, 21], 2033: [12, 21], 2034: [12, 22], 2035: [12, 22] };
const BOWL_PAD = onLayout({ x: 700, y: 330 });
let bowlTapAt = -9;
const tangyuan = (x, y, r, pink) => {
  ctx.fillStyle = pink ? '#ffc6d6' : '#fffaf6'; ellipse(ctx, x, y, r, r * 0.92); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.7)'; ellipse(ctx, x - r * 0.35, y - r * 0.35, r * 0.3, r * 0.22, -0.5); ctx.fill();
};
const drawTangyuanBowl = (t) => {
  const p = BOWL_PAD;
  softShadow(p.x + 10, p.y + 12, 40, 36, 0.6);
  ctx.save(); ctx.translate(p.x, p.y);
  waterline(0, 34, 34, t, 2.3);
  ctx.save(); ctx.rotate(2.1);
  const g = ctx.createRadialGradient(-8, -8, 4, 0, 0, 40);
  g.addColorStop(0, '#bfe6a4'); g.addColorStop(1, '#86c470');
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 36, 0.28, TAU - 0.28); ctx.closePath(); ctx.fill();
  ctx.restore();
  // The bowl, white with a pink rim, full of warm syrup and tangyuan.
  const hop = t - bowlTapAt < 0.4 ? Math.sin(((t - bowlTapAt) / 0.4) * Math.PI) * 4 : 0;
  ctx.translate(0, -hop);
  ctx.fillStyle = '#f2e6ee'; ctx.beginPath(); ctx.ellipse(0, 2, 22, 16, 0, 0, Math.PI); ctx.fill();
  ctx.fillStyle = '#ffffff'; ellipse(ctx, 0, 0, 22, 12); ctx.fill();
  ctx.strokeStyle = '#f7a8c4'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.ellipse(0, 0, 21, 11, 0, 0, TAU); ctx.stroke();
  ctx.fillStyle = '#f9dfc4'; ellipse(ctx, 0, 0.5, 18, 8.5); ctx.fill();
  tangyuan(-8, -1, 5, false); tangyuan(1, 2, 5, true); tangyuan(8, -2, 4.6, false); tangyuan(-1, -4, 4.6, true);
  // Steam curling up, more of it just after a tap.
  const puff = 1 + Math.max(0, 1 - (t - bowlTapAt) / 1.2);
  ctx.strokeStyle = `rgba(255,255,255,${(0.55 * puff / 2 + 0.2).toFixed(2)})`; ctx.lineWidth = 2; ctx.lineCap = 'round';
  for (let i = -1; i <= 1; i++) {
    const s = reduce ? 0 : Math.sin(t * 1.6 + i * 1.3) * 3;
    ctx.beginPath(); ctx.moveTo(i * 8, -8); ctx.bezierCurveTo(i * 8 + 5 + s, -16, i * 8 - 5 + s, -22 * puff * 0.75, i * 8 + s, -30 * puff * 0.75); ctx.stroke();
  }
  ctx.restore();
};
const bowlTouched = (p) => Math.hypot(p.x - BOWL_PAD.x, p.y - BOWL_PAD.y) < 40;
const touchTangyuan = (p, t) => {
  if (!bowlTouched(p)) return false;
  if (t - bowlTapAt < 1) return true;
  bowlTapAt = t;
  capys.forEach((c, j) => {
    const h = toView(headPoint(c));
    treats.push({ from: { x: BOWL_PAD.x, y: BOWL_PAD.y - 10 }, to: { x: h.x, y: h.y - 6 }, at: t + j * 0.15, kind: 'tangyuan', pink: j === 1, c });
  });
  addRipple(BOWL_PAD.x, BOWL_PAD.y, 0.5, t);
  if (navigator.vibrate) navigator.vibrate(10);
  if (reduce) draw(t);
  return true;
};
const TANGYUAN_SPOTS = driftSpots([[340, 420], [560, 200], [492, 472], [420, 260], [260, 330]]);
const drawFloatingTangyuan = (t) => {
  TANGYUAN_SPOTS.forEach((f, i) => {
    const { x, y } = driftAt(f, t, 0.7), bob = reduce ? 0 : Math.sin(t * 1.8 + f.p) * 1.2;
    ctx.save(); ctx.translate(x, y + bob);
    waterline(0, 16, 10, t, f.p);
    tangyuan(-5, 0, 7.5, i % 2 === 0); tangyuan(6, 1, 7, i % 2 === 1);
    ctx.restore();
  });
};

// ---- Our own days ----
// Days together: on the 100th, 200th and 365th day, and every 500th (500, 1000, 1500...), a jar of paper stars stands on the island, the sign
// turns gold, and paper stars float on the water. Tap the jar and the stars burst out of it.
// The days count from the 17th of October 2026, as the sign does.
const milestoneDay = (n) => n === 100 || n === 200 || n === 365 || (n > 0 && n % 500 === 0);
let milestoneNow = 0;
const milestoneOf = (y, m, d) => {
  let n = Math.round((Date.UTC(y, m - 1, d) - Date.UTC(TOGETHER_DAY.y, TOGETHER_DAY.m, TOGETHER_DAY.d)) / 864e5);
  // A preview (?day=01-25) of a day before they met this year means next year's.
  if (dayAsked && n <= 0) n = Math.round((Date.UTC(y + 1, m - 1, d) - Date.UTC(TOGETHER_DAY.y, TOGETHER_DAY.m, TOGETHER_DAY.d)) / 864e5);
  return milestoneDay(n) ? n : 0;
};
const milestoneOn = (y, m, d) => milestoneOf(y, m, d) > 0;
const STAR_COLOURS = ['#ffd36e', '#ffb3c9', '#c9b2f5', '#9fd8cb', '#ffc6a8', '#b8e3ff'];
// A little puffy paper star.
const paperStar = (x, y, r, colour, rot = 0) => {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  ctx.fillStyle = colour; starPath(0, 0, r); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.45)'; starPath(-r * 0.12, -r * 0.12, r * 0.45); ctx.fill();
  ctx.restore();
};
let starJarAt = -9, jarStars = [];
const drawStarJar = (t) => {
  const k = t - starJarAt, hop = k >= 0 && k < 0.45 ? Math.sin((k / 0.45) * Math.PI) * 6 : 0;
  ctx.save(); ctx.translate(0, -hop);
  ctx.fillStyle = 'rgba(60,40,60,.16)'; ellipse(ctx, 2, 1, 22, 6); ctx.fill();
  // The glass, full of stars.
  ctx.fillStyle = 'rgba(230,245,255,.55)'; rrect(ctx, -19, -52, 38, 52, 10); ctx.fill();
  ctx.save(); rrect(ctx, -17, -44, 34, 43, 8); ctx.clip();
  for (let i = 0; i < 26; i++) {
    const x = -13 + ((i * 7.3) % 27), y = -4 - Math.floor(i / 4.3) * 6.4 + ((i * 3) % 3);
    paperStar(x, y, 4.2, STAR_COLOURS[i % STAR_COLOURS.length], i * 0.7);
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 1.6; rrect(ctx, -19, -52, 38, 52, 10); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.55)'; rrect(ctx, -14, -46, 4, 30, 2); ctx.fill();
  // The lid, a ribbon, and a tag with the number.
  ctx.fillStyle = '#f7a8c4'; rrect(ctx, -15, -59, 30, 8, 3); ctx.fill();
  ctx.fillStyle = '#f28bb0'; ellipse(ctx, -5, -55, 4.5, 2.8, 0.5); ctx.fill(); ellipse(ctx, 5, -55, 4.5, 2.8, -0.5); ctx.fill();
  ctx.save(); ctx.translate(14, -40); ctx.rotate(0.2);
  ctx.fillStyle = '#fff8e1'; rrect(ctx, -2, -7, 24, 14, 3); ctx.fill();
  ctx.strokeStyle = '#e8c36a'; ctx.lineWidth = 1; rrect(ctx, -2, -7, 24, 14, 3); ctx.stroke();
  ctx.fillStyle = '#b07a1a'; ctx.font = '700 9px Fredoka, Figtree, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(milestoneNow), 10, 0.5);
  ctx.restore();
  ctx.restore();
};
const tapMilestone = (t) => {
  if (t - starJarAt < 1.2) return;
  starJarAt = t;
  for (let i = 0; i < 18; i++) {
    const a = -Math.PI / 2 + rand(-1.1, 1.1), v = rand(90, 170);
    jarStars.push({ x: ISLAND.x, y: ISLAND.y - 56, vx: Math.cos(a) * v, vy: Math.sin(a) * v, rot: rand(0, TAU), vr: rand(-4, 4), age: 0, c: STAR_COLOURS[i % STAR_COLOURS.length] });
  }
  for (const c of capys) c.happy = 1;
  if (navigator.vibrate) navigator.vibrate([12, 40, 12]);
  if (reduce) draw(t);
};
const updateMilestone = (t, dt) => {
  for (const s of jarStars) { s.age += dt; s.vy += 120 * dt; s.vx *= 1 - dt * 0.8; s.x += s.vx * dt; s.y += s.vy * dt; s.rot += s.vr * dt; }
  if (jarStars.some((s) => s.age > 2)) jarStars = jarStars.filter((s) => s.age <= 2);
};
const drawMilestoneTop = (t) => {
  for (const s of jarStars) { ctx.globalAlpha = Math.min(1, (2 - s.age) / 0.5); paperStar(s.x, s.y, 6, s.c, s.rot); }
  ctx.globalAlpha = 1;
  const k = t - starJarAt;
  if (k >= 0 && k <= 3.2) festTag(`${milestoneNow.toLocaleString('en-AU')} days together`, ISLAND.x, ISLAND.y - 112 - k * 4, Math.min(1, k / 0.2) * Math.min(1, (3.2 - k) / 0.5), '#fff8e1', '#ffd36e', '#8a5a12');
};
const PAPER_STARS = driftSpots([[330, 420], [620, 210], [492, 472], [700, 370], [430, 250], [260, 330]]);
const drawFloatingStars = (t) => {
  PAPER_STARS.forEach((f, i) => {
    const { x, y } = driftAt(f, t, 0.8);
    ctx.save(); ctx.translate(x, y);
    waterline(0, 11, 8, t, f.p);
    paperStar(0, 0, 8, STAR_COLOURS[i % STAR_COLOURS.length], t * 0.06 + f.p);
    ctx.restore();
  });
};
// The sign, in gold for the day.
const signGold = () => festivalsOn.some((f) => f.key === 'milestone');

// The day we matched (5 October), our first date (11 October, the year we got together), and 520
// (20 May: wǔ èr líng sounds like "I love you"). Tap what's on the island for a little note.
const MATCHED = { y: 2026, m: 10, d: 5 }, FIRST_DATE = { y: 2026, m: 10, d: 11 };
let ourDayAt = -9;
const yearsSince = (y0) => homeNow().getFullYear() - y0;
const yearsWords = (n) => (n === 1 ? 'One year' : `${n} years`);
const ourDayWords = () => {
  if (feast === 'matched') { const n = yearsSince(MATCHED.y); return n > 0 ? `${yearsWords(n)} since we matched` : 'The day we matched'; }
  if (feast === 'firstdate') { const n = yearsSince(FIRST_DATE.y); return n > 0 ? `${yearsWords(n)} since our first date` : 'Our first date'; }
  return '520 · I love you';
};
const tapOurDay = (t) => {
  if (t - ourDayAt < 1) return;
  ourDayAt = t;
  for (const c of capys) {
    const h = toView(headPoint(c));
    c.happy = 1;
    for (let i = 0; i < 3; i++) hearts.push({ x: h.x + rand(-12, 12), y: h.y - 8, vx: rand(-12, 12), age: -i * 0.14, big: i === 0 });
  }
  if (navigator.vibrate) navigator.vibrate([10, 50, 10]);
  if (reduce) draw(t);
};
const drawOurDayTag = (t) => {
  const k = t - ourDayAt;
  if (k < 0 || k > 3.2) return;
  festTag(ourDayWords(), ISLAND.x, ISLAND.y - 104 - k * 4, Math.min(1, k / 0.2) * Math.min(1, (3.2 - k) / 0.5), '#fff7ea', '#ffb3c9', '#7a4b63');
};
// How much something on the island jumps for a moment after a tap.
const tapHop = (t) => { const k = t - ourDayAt; return k >= 0 && k < 0.45 ? Math.sin((k / 0.45) * Math.PI) : 0; };

// The day we matched: a little phone with two hearts meeting on its screen, and the first few
// messages floating about on the water.
const drawMatchPhone = (t) => {
  const hop = tapHop(t), wig = reduce ? 0 : Math.sin(t * 30) * hop * 0.07;
  ctx.save(); ctx.translate(0, -hop * 8); ctx.rotate(-0.08 + wig);
  ctx.fillStyle = 'rgba(60,40,60,.18)'; rrect(ctx, -15, -52, 34, 56, 8); ctx.fill();
  ctx.fillStyle = '#c9b2f5'; rrect(ctx, -17, -56, 34, 56, 8); ctx.fill();
  ctx.fillStyle = '#fff7fb'; rrect(ctx, -13.5, -51, 27, 44, 5); ctx.fill();
  ctx.fillStyle = '#b39be8'; rrect(ctx, -4, -54, 8, 1.8, 1); ctx.fill();
  // Two hearts, one each side, coming together and back, overlapping in the middle.
  const meet = reduce ? 1 : (Math.sin(t * 1.6) + 1) / 2, gap = 6 * (1 - meet);
  ctx.fillStyle = capys[0].tag; heartPath(ctx, -3.5 - gap, -31, 7); ctx.fill();
  ctx.globalAlpha = 0.9; ctx.fillStyle = capys[1].tag; heartPath(ctx, 3.5 + gap, -31, 7); ctx.fill(); ctx.globalAlpha = 1;
  ctx.fillStyle = '#f2c4d6'; rrect(ctx, -9, -17, 18, 4, 2); ctx.fill();
  ctx.restore();
  // A notification bubble popping up over it.
  const pop = reduce ? 1 : 0.92 + Math.sin(t * 2.2) * 0.08;
  ctx.save(); ctx.translate(16, -62); ctx.scale(pop, pop);
  ctx.fillStyle = '#ff8fb1'; ellipse(ctx, 0, 0, 8, 8); ctx.fill();
  ctx.fillStyle = '#fff'; heartPath(ctx, 0, 0.5, 4.5); ctx.fill();
  ctx.restore();
};
const HELLOS = ['hi :)', 'hey', '♡', 'hehe', 'hi!'];
const HELLO_SPOTS = driftSpots([[330, 420], [620, 210], [492, 472], [700, 370], [430, 250]]);
const drawHellos = (t) => {
  // Sized to the screen, like the notes, so they can be read on a phone.
  const fs = Math.min(24, 9.5 * pondPerPx), h = fs * 1.7, k = h / 19;
  ctx.save(); ctx.font = `600 ${fs.toFixed(1)}px Fredoka, Figtree, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  HELLO_SPOTS.forEach((f, i) => {
    const { x, y } = driftAt(f, t, 0.7), text = HELLOS[i % HELLOS.length], w = ctx.measureText(text).width + fs * 1.3, mine = i % 2 === 0;
    ctx.save(); ctx.translate(x, y);
    waterline(0, w / 2 + 2, h * 0.45, t, f.p);
    ctx.fillStyle = mine ? '#ffe3ec' : '#ece4fd';
    rrect(ctx, -w / 2, -h / 2, w, h, h / 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(mine ? -w / 2 + 6 * k : w / 2 - 6 * k, 6 * k); ctx.lineTo(mine ? -w / 2 + 2 * k : w / 2 - 2 * k, 13 * k); ctx.lineTo(mine ? -w / 2 + 12 * k : w / 2 - 12 * k, 8 * k); ctx.fill();
    ctx.fillStyle = mine ? '#a3466c' : '#6a54a8'; ctx.fillText(text, 0, 0);
    ctx.restore();
  });
  ctx.restore();
};

// Our first date: a little round café table with two cups and a candle between them.
const cup = (x, s, colour, lean) => {
  ctx.save(); ctx.translate(x, -36); ctx.scale(s, s); ctx.rotate(lean);
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(2, -16); ctx.lineTo(5, -26); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.moveTo(-7, -16); ctx.lineTo(7, -16); ctx.lineTo(5.5, 2); ctx.lineTo(-5.5, 2); ctx.closePath(); ctx.fill();
  ctx.fillStyle = colour; ctx.beginPath(); ctx.moveTo(-6.6, -11); ctx.lineTo(6.6, -11); ctx.lineTo(5.5, 2); ctx.lineTo(-5.5, 2); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#6b4a3a'; for (const [bx, by] of [[-3, -1], [0, -2.5], [3, -1], [-1.5, 0.5], [1.8, 0.5]]) { ellipse(ctx, bx, by, 1.4, 1.4); ctx.fill(); }
  ctx.fillStyle = '#fff7fb'; rrect(ctx, -7.5, -18, 15, 3, 1.5); ctx.fill();
  ctx.restore();
};
const drawDateTable = (t) => {
  const hop = tapHop(t);
  ctx.fillStyle = 'rgba(60,40,50,.18)'; ellipse(ctx, 2, 0, 20, 6); ctx.fill();
  ctx.fillStyle = '#c99a7a'; rrect(ctx, -2.5, -30, 5, 30, 2); ctx.fill();
  ctx.fillStyle = '#b8876a'; ellipse(ctx, 0, -1, 10, 3); ctx.fill();
  ctx.fillStyle = '#f6e7f0'; ellipse(ctx, 0, -32, 30, 9); ctx.fill();
  ctx.fillStyle = '#fff7fb'; ellipse(ctx, 0, -34, 30, 9); ctx.fill();
  ctx.strokeStyle = '#ffc6d6'; ctx.lineWidth = 1.5; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.ellipse(0, -34, 25, 6.5, 0, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
  // The two cups lean in to each other when it's tapped, like a little cheers.
  cup(-14, 0.95, '#f7c9a8', hop * 0.35); cup(14, 0.95, '#d8c4f5', -hop * 0.35);
  ctx.save(); ctx.translate(0, -38); festFlame(0.75, t, 0); ctx.restore();
  ctx.fillStyle = '#fff3c4'; rrect(ctx, -2, -38, 4, 5, 1.5); ctx.fill();
};
const drawDateGlow = (t) => {
  const a = 0.12 + light.glow * 0.6;
  ctx.globalAlpha = a; ctx.drawImage(glowSprite, ISLAND.x - 40, ISLAND.y - 86, 80, 80); ctx.globalAlpha = 1;
};
const DATE_PETALS = ['#ffc8d9', '#ffb3c9', '#fff0f5', '#ffd9e5'];
const drawDatePetals = (t) => {
  FLOAT_SPOTS.forEach((f, i) => {
    const { x, y } = driftAt(f, t, 0.8);
    ctx.save(); ctx.translate(x, y); ctx.rotate(t * 0.05 + f.p);
    drawFloater('flower', 10, DATE_PETALS[i % DATE_PETALS.length]);
    ctx.restore();
  });
};

// 520: three heart balloons, a 5, a 2 and a 0, tied to the island and bobbing about.
const drawBalloons520 = (t) => {
  const hop = tapHop(t);
  ['5', '2', '0'].forEach((n, i) => {
    const sway = reduce ? 0 : Math.sin(t * 1.1 + i * 1.7) * 4, x = (i - 1) * 25 + sway, y = -54 - (i === 1 ? 9 : 0) - hop * 10 + (reduce ? 0 : Math.sin(t * 1.4 + i) * 2.5);
    ctx.strokeStyle = 'rgba(150,110,135,.7)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo((i - 1) * 4, -6); ctx.quadraticCurveTo((i - 1) * 12 + sway * 0.4, (y - 6) / 2, x, y + 5); ctx.stroke();
    ctx.fillStyle = ['#ff8fb1', '#ffb3c9', '#f28bb0'][i]; heartPath(ctx, x, y, 17); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.4)'; ellipse(ctx, x - 8, y - 11, 3, 4.4, -0.6); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '700 15px Fredoka, Figtree, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(n, x, y - 5);
  });
  // A little bow where they're tied.
  ctx.fillStyle = '#f28bb0'; ellipse(ctx, -4, -5, 4, 2.5, 0.4); ctx.fill(); ellipse(ctx, 4, -5, 4, 2.5, -0.4); ctx.fill(); ellipse(ctx, 0, -5, 1.8, 1.8); ctx.fill();
};

// Tanabata. Two stars leave their wish slips and meet above the swimmers.
let wishStarsAt = -10;
const drawWishBamboo = t => {
  ctx.save();
  ctx.rotate(reduce ? 0 : .035 * Math.sin(t * 1.4));
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#418663'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(0,0); ctx.quadraticCurveTo(-8,-61,9,-100); ctx.stroke();
  ctx.fillStyle = '#bee391';
  for (const [x,y] of [[-2,-25],[-2,-49],[1,-72],[6,-92]]) { rrect(ctx,x-4,y,8,3,1); ctx.fill(); }
  for (const [x,y,col] of [[-32,-62,'#ff99b5'],[29,-48,'#76deec'],[-14,-91,'#bda8ff'],[24,-81,'#ffcd60']]) {
    const side = Math.sign(x);
    ctx.strokeStyle = '#448359'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(0,y+18); ctx.quadraticCurveTo(x*.46,y-8,x,y); ctx.stroke();
    ctx.fillStyle = '#569967'; ellipse(ctx,x,y-4,15,4,-side*.59); ctx.fill();
    ctx.fillStyle = '#86bf69'; ellipse(ctx,x+side*5,y+3,12,3.6,side*.39); ctx.fill();
    ctx.save(); ctx.translate(x,y); ctx.rotate(reduce ? 0 : .16 * Math.sin(t * 1.9 + x));
    ctx.strokeStyle = '#fff2c6'; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(0,7); ctx.stroke();
    ctx.fillStyle = '#345c6070'; rrect(ctx,-7,6,14,28,3); ctx.fill();
    ctx.fillStyle = col; rrect(ctx,-6,6,12,26,2); ctx.fill();
    ctx.fillStyle = '#fff6ce'; starPath(0,13,4.6); ctx.fill();
    ctx.fillRect(-1,20,2,7);
    ctx.restore();
  }
  ctx.fillStyle = '#865174'; rrect(ctx,-14,-17,28,20,5); ctx.fill();
  ctx.fillStyle = '#de83a0'; rrect(ctx,-17,-20,34,7,3); ctx.fill();
  paperStar(0,-6,7,'#ffda79');
  ctx.restore();
};
const tapWishBamboo = t => {
  wishStarsAt = t;
  if (reduce) stillFestival(t, 4);
};
const drawWishStars = t => {
  const age = t - wishStarsAt;
  if (age < 0 || age >= 4) return;
  const a = headPoint(capys[0]), b = headPoint(capys[1]);
  const x = (a.x + b.x)/2, y = Math.max(103, Math.min(a.y,b.y)-80);
  const u = reduce ? 1 : Math.min(1, age / 1.7);
  ctx.save(); ctx.globalAlpha = reduce ? 1 : Math.min(1, (4-age)*1.5);
  for (const side of [-1, 1]) {
    const colour = side < 0 ? '#ffc7dd' : '#d7ceff';
    for (let i = 7; i >= 0; i--) {
      const v = Math.max(0, u - i*.034);
      const arc = Math.sin(v * Math.PI);
      const sx = ISLAND.x + (x-ISLAND.x)*v + side*(26 + 55*arc);
      const sy = ISLAND.y - 58 + (y-ISLAND.y+58)*v - (54 + side*26)*arc;
      if (i) {
        if (!reduce && u < 1) paperStar(sx,sy,5-i*.52,'#fff2b2');
      } else {
        ctx.drawImage(glowSprite,sx-46,sy-46,92,92);
        paperStar(sx,sy+1,22,'#945981',side*(v-1)*4);
        paperStar(sx,sy,19,colour,side*(v-1)*4);
      }
    }
  }
  if (u === 1) {
    ctx.fillStyle = '#ff769e'; heartPath(ctx,x,y+4,16); ctx.fill();
  }
  ctx.restore();
};

// ---- Which are on ----
// Shorter celebrations take the island first, with list order breaking ties.
// `island` draws on the island (about its middle), `tall` if it stands up high off it; `tap` is a tap
// on the island; `touch` is any other tap it wants (returning true if it took it); `float` draws on
// the water, `top` over everything, `glow` with the night's lights; `update` moves things along;
// `head` and `neck` are worn by a capybara with nothing there; `petals` falls all day.
const FESTIVALS = [
  { key: 'milestone', on: milestoneOn, island: drawStarJar, tall: true, tap: tapMilestone, float: drawFloatingStars, top: drawMilestoneTop, update: updateMilestone },
  { key: 'matched', on: (y, m, d) => m === MATCHED.m && d === MATCHED.d, island: drawMatchPhone, tall: true, tap: tapOurDay, float: drawHellos, top: drawOurDayTag },
  { key: 'firstdate', on: (y, m, d) => m === FIRST_DATE.m && d === FIRST_DATE.d, island: drawDateTable, tall: true, tap: tapOurDay, float: drawDatePetals, top: drawOurDayTag, glow: drawDateGlow },
  { key: '520', on: (y, m, d) => m === 5 && d === 20, island: drawBalloons520, tall: true, tap: tapOurDay, float: drawFloatingHearts, top: drawOurDayTag },
  { key: 'lunar', on: (y, m, d) => within(daysFrom(LUNAR_NEW_YEAR[y], y, m, d), -1, 14), island: drawLunarTree, tall: true, tap: tapLunar, float: drawDrifting,
    top: (t) => { drawPacketWish(t); if (feastDay === 15) drawSkyLanterns(t); }, update: (t, dt) => { if (feastDay === 15) updateSkyLanterns(t, dt); }, glow: drawLunarGlow },
  { key: 'tet', on: (y, m, d) => within(daysFrom(LUNAR_NEW_YEAR[y], y, m, d), 0, 2), petals: ['#ffb5c6','#ffe68d','#ffcf60'] },
  { key: 'whiteday', on: (y, m, d) => m === 3 && d === 14, island: drawGiftBox, tap: tapWhiteDay, float: drawWhiteHearts, top: drawTreats },
  { key: 'valentine', on: (y, m, d) => m === 2 && d === 14, island: drawPostbox, tall: true, tap: tapValentine, float: drawFloatingHearts, top: drawCardSwap },
  { key: 'holi', on: (y, m, d) => within(daysFrom(HOLI[y], y, m, d), 0, 0), island: drawPowderBowls, tap: tapHoli, float: drawBrightPetals, top: drawColourPuffs, update: updateHoli },
  { key: 'songkran', on: (y, m, d) => m === 4 && d >= 13 && d <= 15, island: drawWaterBowl, tap: tapSongkran, float: drawFloating, neck: 'lei' },
  // One splash timer for both festivals. The shorter Songkran gets the island on the shared days.
  { key: 'thingyan', on: (y, m, d) => m === 4 && d >= 13 && d <= 16, island: drawThingyan, tall: true, tap: tapSongkran,
    petals: ['#ffda50','#ffed92','#ffbf39'], top: drawThrows, update: updateSongkran },
  { key: 'easter', on: (y, m, d) => within(daysFrom(easterOf(y), y, m, d), -2, 1), island: drawEggBasket, tap: tapEaster, touch: touchEgg, top: (t) => { drawHiddenEggs(t); drawEggCount(t); }, head: 'bunny' },
  { key: 'vivid', on: (y, m, d) => (m === 5 && d >= 22) || (m === 6 && d <= 14), glow: drawVivid },
  { key: 'dragonboat', on: (y, m, d) => within(daysFrom(DRAGON_BOAT[y], y, m, d), -1, 0), island: drawZongzi, tap: sprintDragon,
    touch: (p, t) => { if (!dragonTouched(p)) return false; sprintDragon(t); return true; }, float: drawDragonBoat, update: updateDragon },
  { key: 'tanabata', on: (y, m, d) => m === 7 && d === 7, island: drawWishBamboo, tall: true, tap: tapWishBamboo, top: drawWishStars },
  { key: 'qixi', on: (y, m, d) => within(daysFrom(QIXI[y], y, m, d), 0, 0), float: drawWaterStars, top: (t) => { drawQixiStars(t); drawMagpieBridge(t); }, update: updateQixi },
  { key: 'cherry', on: (y, m, d) => (m === 8 && d >= 25) || (m === 9 && d <= 20), petals: CHERRY_COLOURS },
  { key: 'midautumn', on: (y, m, d) => within(daysFrom(MID_AUTUMN[y], y, m, d), -1, 1), island: drawRabbitLantern, tap: tapMidAutumn, float: drawMoonOnWater, glow: drawMidAutumnGlow },
  { key: 'diwali', on: (y, m, d) => within(daysFrom(DIWALI[y], y, m, d), -1, 1), island: drawRangoli, tap: tapDiwali, float: drawFloatingDiyas, glow: drawDiwaliGlow },
  { key: 'loykrathong', on: (y, m, d) => within(daysFrom(LOY_KRATHONG[y], y, m, d), 0, 0), island: drawKrathongIsland, tap: tapLoyKrathong, float: drawKrathongs, update: updateKrathongs, glow: drawKrathongGlow },
  { key: 'dongzhi', on: (y, m, d) => within(daysFrom(DONGZHI[y], y, m, d), 0, 0), touch: touchTangyuan, float: (t) => { drawFloatingTangyuan(t); drawTangyuanBowl(t); }, top: drawTreats,
    room: () => [{ x: BOWL_PAD.x, y: BOWL_PAD.y, r: 46 }] },
  { key: 'halloween', on: (y, m, d) => m === 10 && d >= 29, island: drawPumpkin, tap: tapHalloween, float: drawTinyPumpkins, top: drawBats, update: updateBats, glow: drawHalloweenGlow, head: 'witch' },
];
// What's on today: all of them, the one with the island (and its key, `feast`), and the day of the
// lunar year (0 on its eve, 1 on the first day, up to 15).
let festivalsOn = [], islandFestival = null, feast = null, feastDay = 0, feastPreviewed = false;
// How many days in a row a festival is on, through the given day.
const festivalRun = (f, y, m, d) => {
  let n = 1;
  for (const step of [-1, 1]) {
    for (let i = 1; i < 40; i++) {
      const x = new Date(y, m - 1, d + step * i);
      if (!f.on(x.getFullYear(), x.getMonth() + 1, x.getDate())) break;
      n++;
    }
  }
  return n;
};
const checkFestivals = (t) => {
  const n = homeNow();
  const y = n.getFullYear();
  let m = n.getMonth() + 1, d = n.getDate();
  if (dayAsked && /^\d\d-\d\d$/.test(dayAsked)) { m = Number(dayAsked.slice(0, 2)); d = Number(dayAsked.slice(3)); }
  festivalsOn = FESTIVALS.filter((f) => f.on(y, m, d));
  milestoneNow = milestoneOf(y, m, d);
  // The Christmas tree has the island while it's up (from the 12th of December to Boxing Day).
  // Otherwise, when two days with an island fall together, the shorter one has it: that's the one
  // whose day it really is (Valentine's inside the Lunar New Year fortnight, Songkran over Easter's
  // Friday and Saturday). The longer one's things on the water stay.
  const islands = festive ? [] : festivalsOn.filter((f) => f.island);
  islandFestival = islands.length > 1 ? islands.reduce((a, f) => (festivalRun(f, y, m, d) < festivalRun(a, y, m, d) ? f : a)) : islands[0] || null;
  feast = islandFestival ? islandFestival.key : null;
  const k = daysFrom(LUNAR_NEW_YEAR[y], y, m, d);
  feastDay = within(k, -1, 14) ? k + 1 : 0;
  // Fireworks for the first twenty minutes of the lunar year (or once, when a preview opens on it).
  if (feastDay === 1) {
    if (!dayAsked && n.getHours() === 0 && n.getMinutes() < 20) { showUntil = Math.max(showUntil, t + 3); showBusy = true; }
    if (dayAsked && !feastPreviewed && t > 0) { feastPreviewed = true; showUntil = t + 25; showBusy = true; nextRocket = t; }
  }
};
checkFestivals(0);
const festivalAt = (p) => Boolean(islandFestival) &&
  Math.hypot(p.x - ISLAND.x, p.y - clamp(p.y, ISLAND.y - (islandFestival.tall ? 88 : 30), ISLAND.y - 15)) < 48;
const tapFestival = (t) => islandFestival && islandFestival.tap(t);
// Any other tap a festival wants (an Easter egg, the dragon boat). True if one took it.
const festivalTouch = (p, t) => festivalsOn.some((f) => f.touch && f.touch(p, t));
// For the lily pads: room round the island, and higher up if what's on it stands tall.
const festivalRoom = () => [
  ...(islandFestival ? [{ x: ISLAND.x, y: ISLAND.y - 6, r: 50 }, ...(islandFestival.tall ? [{ x: ISLAND.x, y: ISLAND.y - 58, r: 40 }] : [])] : []),
  // Anything else of a festival's out on the water (Dongzhi's bowl on its lily pad).
  ...festivalsOn.flatMap((f) => (f.room ? f.room() : [])),
];
const festivalHat = () => festivalsOn.find((f) => f.head)?.head || null;
const festivalNeck = () => festivalsOn.find((f) => f.neck)?.neck || null;
const festivalPetals = () => festivalsOn.find((f) => f.petals)?.petals || null;

// ---- Drawn from the spring's loop ----
const updateFestivals = (t, dt) => { for (const f of festivalsOn) if (f.update) f.update(t, dt); };
// On the water: what's floating, then the island and what's on it.
const drawFestival = (t) => {
  for (const f of festivalsOn) if (f.float) f.float(t);
  if (!islandFestival) return;
  ctx.save();
  ctx.translate(ISLAND.x, ISLAND.y);
  islandRock(t);
  islandFestival.island(t);
  ctx.restore();
};
const drawFestivalTop = (t) => { for (const f of festivalsOn) if (f.top) f.top(t); };
const drawFestivalGlow = (t) => { for (const f of festivalsOn) if (f.glow) f.glow(t); };
