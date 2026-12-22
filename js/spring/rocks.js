// ---------- The rock ring, lanterns, bamboo spout and the four corners: drawn once per size ----------
const rim = document.createElement('canvas');
// The bamboo runs in over the rocks; its cut end is the mouth the water pours from,
// and SPOUT is where that water lands in the spring.
const TUBE = { x0: -16, y0: 4, x1: 150, y1: 62 };
const TUBE_ANGLE = Math.atan2(TUBE.y1 - TUBE.y0, TUBE.x1 - TUBE.x0);
const SPOUT = { x: 178, y: 86 };
const LANTERNS = [onLayout({ x: 48, y: 180 }), onLayout({ x: 560, y: 566 })];
// The rocks are laid out in three little groups:
//   along the top, the two of them, near and far: the suitcase for going away, the days-together
//   sign above the letter, and the paper boats;
//   down the left, getting cosy: the wardrobe (pyjamas and all) above the nap mat;
//   down the right, the mandarins: the basket above the cooking pot, by the lucky mandarin.
// Top-centre, over the letter: a little sign counting the days they've been together.
const SIGN = onLayout({ x: 450, y: 49, hit: 52 });
// The four corners the two can spend time in. `prop` is what's drawn in the corner (and what a tap
// on the spring hits); `at` is where they settle in the water beside it.
const CORNERS = {
  nap: { prop: onLayout({ x: 98, y: 536 }), at: onLayout({ x: 250, y: 418 }), hit: 78 },
  // Far enough up from the lucky mandarin's lily pad that the seat nearer it is clear of the pad;
  // closer, whoever sat there kept being nudged off it and never settled to eat.
  cook: { prop: onLayout({ x: 802, y: 536 }), at: onLayout({ x: 676, y: 352 }), hit: 72 },
  gym: { prop: onLayout({ x: 800, y: 66 }), at: onLayout({ x: 684, y: 192 }), hit: 78 },
  game: { prop: onLayout({ x: 340, y: 541 }), at: onLayout({ x: 386, y: 408 }), hit: 72 },
};
const POT = CORNERS.cook.prop;
// A woven basket on the rocks halfway down the right side: tap it and every mandarin hops in.
const BASKET = onLayout({ x: 842, y: 300, hit: 60 });
// Along the top, before the sign: a little suitcase. Tap it to say you're flying somewhere.
const SUITCASE = onLayout({ x: 294, y: 50, hit: 58 });
// ---------- Seasons, the Australian way: summer is December to February ----------
// Spring brings jacaranda purple, summer frangipani and sunshine on the water, autumn falling leaves,
// and winter snow on the rocks with the spring steaming harder. ?season=winter (or spring, summer,
// autumn) previews one.
const SEASON_OF_MONTH = ['summer', 'summer', 'autumn', 'autumn', 'autumn', 'winter', 'winter', 'winter', 'spring', 'spring', 'spring', 'summer'];
const SEASONS = {
  spring: { floater: 'flower', colours: ['#c9b2f5', '#b49af0', '#dccbff', '#ffd3e0'], rim: ['#cdb6ff', '#b9a0f2', '#ffd3e0', '#ffffff', '#dccbff'], moss: ['#a7d391', '#8fc07e'], falling: 'petal', every: 1.4, steam: 1 },
  summer: { floater: 'frangipani', colours: ['#fffaf2', '#fffaf2', '#ffd9e4'], rim: ['#ffb3cb', '#fff2b0', '#ffffff', '#ffc9b5', '#ff9fb8'], moss: ['#a7d391', '#8fc07e'], falling: null, every: 0, steam: 0.6 },
  autumn: { floater: 'leaf', colours: ['#f08a4b', '#e5653f', '#f2b84b', '#d9794a'], rim: ['#f2b84b', '#f08a4b', '#e88f6a', '#fff2b0'], moss: ['#c6c27a', '#b3ad66'], falling: 'leaf', every: 2, steam: 1.15 },
  winter: { floater: 'flower', colours: ['#ffd3e0', '#fff4f8', '#ffb7cd'], rim: ['#ffd3e0', '#ffffff', '#ffb7cd'], moss: ['#a7c99a', '#93b78a'], falling: 'snow', every: 0.09, steam: 1.6 },
};
const seasonAsked = new URLSearchParams(location.search).get('season');
const currentSeason = () => SEASONS[seasonAsked] ? seasonAsked : SEASON_OF_MONTH[new Date().getMonth()];
let seasonName = currentSeason(), season = SEASONS[seasonName];
// The embroidery on the blanket matches the little glazed handles on the pot.
const seasonalSet = {
  spring: { mat: '#e4d5fa', quilt: '#f4aac6', glaze: '#ce92b6', rim: '#ffdbec', handles: '#ae719b' },
  summer: { mat: '#ffdb9b', quilt: '#82d2bf', glaze: '#5fbaad', rim: '#bcf5dc', handles: '#388e88' },
  autumn: { mat: '#ffe2b1', quilt: '#e8906d', glaze: '#d47d5b', rim: '#ffc393', handles: '#a65b4e' },
  winter: { mat: '#c3c7f6', quilt: '#88b6e9', glaze: '#8495d2', rim: '#d2e0ff', handles: '#606ea9' },
};
const stitch = (r, x, y, size) => {
  r.save();
  r.translate(x, y); r.scale(size, size);
  if (seasonName === 'spring') flower(r, 0, 0, 10, '#fff6fe');
  else if (seasonName === 'autumn') {
    r.rotate(-.68); leaf(r, 11, '#ffe093');
  } else {
    const sun = seasonName === 'summer', count = sun ? 8 : 6;
    r.lineWidth = 2.4; r.lineCap = 'round'; r.strokeStyle = '#fffce6';
    for (let i = 0; i < count; i++) {
      r.rotate(TAU / count); r.beginPath(); r.moveTo(0, sun ? 8 : 0); r.lineTo(0, 11);
      if (!sun) { r.moveTo(-3, 8); r.lineTo(0, 5); r.lineTo(3, 8); }
      r.stroke();
    }
    if (sun) { r.fillStyle = '#ffdb6f'; ellipse(r, 0, 0, 6, 6); r.fill(); }
  }
  r.restore();
};
// Little fans of leaves growing from a few cracks clear of the activities.
// Root them on the rim so only their tips hang over the water.
const rimLeaves = (r) => {
  const shades = {
    spring: ['#61968a', '#92c8a0', '#b9df9f'], summer: ['#579e89', '#84c699', '#b3dc90'],
    autumn: ['#9e654f', '#e99a5d', '#f8c366'], winter: ['#608c8c', '#92b9af', '#d0e6d9'],
  }[seasonName];
  for (const [x, y, angle, scale] of [[23, 100, .2, .78], [26, 396, -.35, 1], [207, 582, -1.2, .94],
    [668, 580, -1.85, .85], [875, 415, 3.38, .95], [876, 127, 2.8, 1.08]]) {
    r.save();
    r.translate(lx(x), y); r.rotate(angle); r.scale(scale, scale);
    for (const [a, length, colour] of [[-1, 42, 0], [.85, 44, 0], [-.53, 56, 1], [.32, 60, 1], [-.04, 44, 2]]) {
      r.save(); r.rotate(a);
      r.beginPath(); r.moveTo(0, 0); r.quadraticCurveTo(length * .4, -17, length, -5);
      r.quadraticCurveTo(length * .48, 15, 0, 0);
      r.fillStyle = shades[colour]; r.fill();
      r.beginPath(); r.moveTo(0, 0); r.quadraticCurveTo(length * .45, -3, length * .84, -4);
      r.strokeStyle = 'rgba(255,251,214,.55)'; r.lineWidth = 1.6; r.stroke();
      r.restore();
    }
    r.restore();
  }
};
const buildRim = () => {
  const FLOWER_COLORS = season.rim;
  rim.width = scene.width;
  rim.height = scene.height;
  const r = rim.getContext('2d');
  worldTransform(r, rim.width, rim.height);
  seed = 7;
  const edges = [[0, 0, VW, 0], [VW, 0, VW, VH], [VW, VH, 0, VH], [0, VH, 0, 0]];
  const stones = [];
  const props = [SIGN, NOTEPAD, SUITCASE, WARDROBE, BASKET, ...Object.values(CORNERS).map((c) => c.prop)];
  for (const [x0, y0, x1, y1] of edges) {
    const len = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / len, ny = (x1 - x0) / len;
    for (let d = 0; d < len; d += 46 + srnd() * 26) {
      const t = d / len, rr = 32 + srnd() * 26, inset = rr * (0.12 + srnd() * 0.32);
      stones.push({ x: x0 + (x1 - x0) * t + nx * inset, y: y0 + (y1 - y0) * t + ny * inset, rx: rr * (1 + srnd() * 0.35), ry: rr * (0.78 + srnd() * 0.25), rot: srnd() * Math.PI, nx, ny, moss: srnd() < 0.45, flowers: srnd() < 0.35, tone: srnd() });
    }
  }
  for (const s of stones) {
    r.globalAlpha = 0.9;
    r.drawImage(shadowSprite, s.x + s.nx * 14 + 6 - s.rx * 1.2, s.y + s.ny * 14 + 8 - s.ry * 1.2, s.rx * 2.4, s.ry * 2.4);
  }
  r.globalAlpha = 1;
  for (const s of stones) {
    // Soft stones with a hint of lavender and warm pink.
    const g = r.createLinearGradient(s.x - s.rx, s.y - s.ry, s.x + s.rx, s.y + s.ry);
    const base = 166 + s.tone * 26;
    g.addColorStop(0, `rgb(${base + 26},${base + 20},${base + 30})`);
    g.addColorStop(1, `rgb(${base - 46},${base - 52},${base - 36})`);
    r.fillStyle = g;
    ellipse(r, s.x, s.y, s.rx, s.ry, s.rot);
    r.fill();
    r.fillStyle = 'rgba(255,255,255,.2)';
    ellipse(r, s.x - s.rx * 0.25, s.y - s.ry * 0.3, s.rx * 0.45, s.ry * 0.28, s.rot);
    r.fill();
    if (s.moss) {
      for (let i = 0; i < 7; i++) {
        r.fillStyle = season.moss[i % 2];
        ellipse(r, s.x - s.rx * 0.2 + (srnd() - 0.5) * s.rx * 0.8, s.y - s.ry * 0.25 + (srnd() - 0.5) * s.ry * 0.6, 5 + srnd() * 6, 4 + srnd() * 4);
        r.fill();
      }
    }
    if (seasonName === 'winter') {
      // A light dusting of snow on top of every stone: a few soft lumps that fade out at their edges.
      for (const [dx, dy, k] of [[-0.3, -0.32, 0.42], [0.05, -0.4, 0.38], [-0.08, -0.12, 0.3]]) {
        const x = s.x + dx * s.rx, y = s.y + dy * s.ry, rad = k * s.rx;
        const g = r.createRadialGradient(x, y, 0, x, y, rad);
        g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(0.55, 'rgba(255,255,255,.8)'); g.addColorStop(1, 'rgba(255,255,255,0)');
        r.fillStyle = g; ellipse(r, x, y, rad, rad * 0.8); r.fill();
      }
    }
    // Keep the small dots off the suitcase, paper boat, day sign and mats.
    if (s.flowers && !props.some((p) => Math.hypot(p.x - s.x, p.y - s.y) < 82)) {
      const n = 2 + Math.floor(srnd() * 3);
      for (let i = 0; i < n; i++) {
        flower(r, s.x + (srnd() - 0.5) * s.rx, s.y + (srnd() - 0.5) * s.ry * 0.8, 4 + srnd() * 2.5, FLOWER_COLORS[Math.floor(srnd() * FLOWER_COLORS.length)]);
      }
    }
  }
  rimLeaves(r);
  // Stone lanterns seen from above: a square roof with ridges and a knob on top.
  for (const L of LANTERNS) {
    r.drawImage(shadowSprite, L.x - 24, L.y - 20, 64, 64);
    r.save();
    r.translate(L.x, L.y); r.rotate(0.32);
    r.fillStyle = '#b9b0b8'; rrect(r, -21, -21, 42, 42, 7); r.fill();
    r.fillStyle = 'rgba(255,255,255,.22)';
    r.beginPath(); r.moveTo(-21, -21); r.lineTo(21, -21); r.lineTo(0, 0); r.closePath(); r.fill();
    r.strokeStyle = 'rgba(70,50,70,.18)'; r.lineWidth = 2;
    r.beginPath(); r.moveTo(-19, -19); r.lineTo(19, 19); r.moveTo(19, -19); r.lineTo(-19, 19); r.stroke();
    r.fillStyle = '#d6ccd4'; ellipse(r, 0, 0, 7, 7); r.fill();
    r.restore();
  }
  // Bamboo spout coming in over the rocks at the top left, drawn along its own length
  // so the cut end faces straight down the tube.
  const len = Math.hypot(TUBE.x1 - TUBE.x0, TUBE.y1 - TUBE.y0);
  r.save();
  r.translate(TUBE.x0, TUBE.y0); r.rotate(TUBE_ANGLE);
  r.drawImage(shadowSprite, 0, 2, len + 16, 34);
  r.fillStyle = '#a3d488'; r.fillRect(0, -11, len, 22);
  r.fillStyle = 'rgba(255,255,255,.3)'; r.fillRect(0, -8, len - 2, 4);
  r.fillStyle = 'rgba(60,110,50,.16)'; r.fillRect(0, 5, len, 6);
  r.strokeStyle = '#7fb766'; r.lineWidth = 3;
  for (const f of [0.3, 0.65]) { r.beginPath(); r.moveTo(len * f, -11); r.lineTo(len * f, 11); r.stroke(); }
  // The open cut end: a pale ring of fresh bamboo around the dark hollow.
  r.fillStyle = '#e2f2cc'; ellipse(r, len, 0, 5.5, 11); r.fill();
  r.fillStyle = '#4c7639'; ellipse(r, len + 0.6, 0, 3.4, 8); r.fill();
  r.restore();

  // The nap corner, bottom left, with a turned-over blanket and pillow.
  const set = seasonalSet[seasonName];
  r.save();
  r.translate(CORNERS.nap.prop.x, CORNERS.nap.prop.y); r.rotate(-0.18);
  r.drawImage(shadowSprite, -58, -34, 128, 86);
  r.fillStyle = set.mat; rrect(r, -52, -32, 108, 66, 14); r.fill();
  r.strokeStyle = 'rgba(90,70,140,.16)'; r.lineWidth = 2; rrect(r, -52, -32, 108, 66, 14); r.stroke();
  r.fillStyle = '#ffffff'; rrect(r, -46, -24, 28, 50, 11); r.fill();
  r.strokeStyle = 'rgba(150,130,190,.35)'; r.lineWidth = 1.5;
  r.beginPath(); r.moveTo(-32, -18); r.lineTo(-32, 20); r.stroke();
  r.fillStyle = set.quilt; rrect(r, -10, -32, 66, 66, 12); r.fill();
  for (const [x,y] of [[10,-16],[40,-16],[10,18],[40,18]]) stitch(r, x, y, .68);
  stitch(r, 25, 1, 1.12);
  r.fillStyle = 'rgba(255,255,255,.35)'; rrect(r, -10, -32, 10, 66, 6); r.fill();
  r.restore();

  // The cooking corner, bottom right: a clay pot on a ring of little stones, with a ladle.
  r.drawImage(shadowSprite, POT.x - 54, POT.y - 40, 128, 104);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU + 0.2;
    r.fillStyle = i % 2 ? '#bdb2bd' : '#cdc3cb';
    ellipse(r, POT.x + Math.cos(a) * 44, POT.y + Math.sin(a) * 38, 11, 9, a); r.fill();
  }
  r.fillStyle = set.glaze; ellipse(r, POT.x, POT.y, 37, 33); r.fill();
  r.fillStyle = set.rim; ellipse(r, POT.x, POT.y, 31, 27); r.fill();
  for (const side of [-1, 1]) {
    const x = POT.x + side * 39;
    r.fillStyle = set.handles; ellipse(r, x, POT.y, 9, 11); r.fill();
    stitch(r, x, POT.y, .6);
  }
  // What's cooking in it changes, so that's drawn with everything else that moves (see `pot`).

  // The gym corner, top right: a mint mat with two little dumbbells and a kettlebell.
  r.save();
  r.translate(CORNERS.gym.prop.x, CORNERS.gym.prop.y); r.rotate(0.22);
  r.drawImage(shadowSprite, -60, -32, 128, 82);
  r.fillStyle = '#bfead6'; rrect(r, -54, -30, 108, 60, 12); r.fill();
  r.strokeStyle = 'rgba(40,110,90,.18)'; r.lineWidth = 2; rrect(r, -54, -30, 108, 60, 12); r.stroke();
  r.strokeStyle = 'rgba(255,255,255,.5)'; r.lineWidth = 1.5;
  for (const x of [-30, -6, 18]) { r.beginPath(); r.moveTo(x, -26); r.lineTo(x, 26); r.stroke(); }
  const dumbbell = (x, y, rot, plate) => {
    r.save();
    r.translate(x, y); r.rotate(rot);
    r.fillStyle = '#a9a3b3'; rrect(r, -14, -2.2, 28, 4.4, 2); r.fill();
    for (const s of [-1, 1]) { r.fillStyle = plate; rrect(r, s * 14 - 4, -8, 8, 16, 3); r.fill(); }
    r.restore();
  };
  dumbbell(-24, -10, 0.2, '#cbb8ff');
  dumbbell(-20, 12, -0.1, '#ffb3cb');
  r.fillStyle = '#f7a8c4'; ellipse(r, 24, 4, 15, 15); r.fill();
  r.fillStyle = 'rgba(255,255,255,.35)'; ellipse(r, 19, -1, 6, 4.5); r.fill();
  r.strokeStyle = '#7c6f86'; r.lineWidth = 4; r.beginPath(); r.arc(24, 4, 8, Math.PI * 1.1, Math.PI * 1.9); r.stroke();
  r.restore();

  // The gaming spot, bottom middle: a butter-yellow floor cushion with a controller each.
  r.save();
  r.translate(CORNERS.game.prop.x, CORNERS.game.prop.y); r.rotate(-0.08);
  r.drawImage(shadowSprite, -56, -34, 124, 84);
  r.fillStyle = '#ffeeb4'; rrect(r, -50, -30, 100, 60, 16); r.fill();
  r.strokeStyle = 'rgba(200,160,70,.22)'; r.lineWidth = 2; rrect(r, -50, -30, 100, 60, 16); r.stroke();
  r.strokeStyle = 'rgba(255,255,255,.75)'; r.lineWidth = 1.5; r.setLineDash([4, 4]);
  rrect(r, -43, -23, 86, 46, 11); r.stroke();
  r.setLineDash([]);
  r.save(); r.translate(-21, 2); r.rotate(-0.28); gamepad(r, '#d6c8ff'); r.restore();
  r.save(); r.translate(21, -1); r.rotate(0.22); gamepad(r, '#ffc2d5'); r.restore();
  r.restore();
};

// Cream wicker lined with pink gingham. The basket moves with its handle.
const basketBase = (r) => {
  r.drawImage(shadowSprite, BASKET.x - 42, BASKET.y - 30, 100, 82);
  r.fillStyle = '#f6e2c6'; ellipse(r, BASKET.x, BASKET.y, 37, 31); r.fill();
  r.strokeStyle = 'rgba(190,140,100,.28)'; r.lineWidth = 2.4; r.setLineDash([5, 4]);
  ellipse(r, BASKET.x, BASKET.y, 32, 26.5); r.stroke();
  r.setLineDash([]);
  r.strokeStyle = 'rgba(160,110,80,.2)'; r.lineWidth = 2; ellipse(r, BASKET.x, BASKET.y, 37, 31); r.stroke();
  r.save();
  ellipse(r, BASKET.x, BASKET.y + 1, 26, 21); r.clip();
  r.fillStyle = '#ffe3ec'; r.fillRect(BASKET.x - 28, BASKET.y - 22, 56, 46);
  r.fillStyle = 'rgba(247,168,196,.45)';
  for (let i = -28; i < 28; i += 10) { r.fillRect(BASKET.x + i, BASKET.y - 22, 5, 46); r.fillRect(BASKET.x - 28, BASKET.y + i * 0.85, 56, 4.2); }
  r.fillStyle = 'rgba(120,70,90,.14)'; ellipse(r, BASKET.x - 3, BASKET.y - 5, 26, 17); r.fill();
  r.restore();
};
