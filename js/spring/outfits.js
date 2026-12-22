// ---------- What they wear, drawn: on their heads in the spring, and in the wardrobe's picker ----------
// Which things there are, who's wearing what and the wardrobe box itself are in js/features/wardrobe.js.

// Hats drawn side-on, standing upright with their bottom edge at y = 0: the party hat on the head on
// a birthday or the anniversary, and in the picker the tall hats, which read best from the side.
const UPRIGHT = { party: [0.95, 16], chef: [0.78, 14], tophat: [0.86, 12], santa: [0.85, 12], witch: [0.82, 14], bunny: [0.8, 14], antlers: [0.85, 12], tiara: [1.12, 9] };
// The witch's hat's plums: the brim, the cone and its shaded side.
const WITCH = { brim: '#5c4a7a', wall: '#6d5a90', side: '#5a4979' };
const fluff = (x, y, r, fill, under) => {
  for (const [dx, dy, col] of [[1, 1.4, under], [0, 0, fill]]) {
    ctx.fillStyle = col; ellipse(ctx, x + dx, y + dy, r * 0.82, r * 0.82); ctx.fill();
    for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; ellipse(ctx, x + dx + Math.cos(a) * r * 0.72, y + dy + Math.sin(a) * r * 0.72, r * 0.34, r * 0.34); ctx.fill(); }
  }
  ctx.fillStyle = 'rgba(255,255,255,.4)'; ellipse(ctx, x - r * 0.3, y - r * 0.3, r * 0.28, r * 0.22); ctx.fill();
};
const hatItem = (kind, tag, t) => {
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const wc = wearColours(tag);
  if (kind === 'party') {
    ctx.save();
    ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(0, -30); ctx.lineTo(12, 0); ctx.quadraticCurveTo(0, 4, -12, 0); ctx.closePath();
    ctx.fillStyle = tag; ctx.fill();
    ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,.75)';
    for (let i = -3; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-20, i * 9 - 4); ctx.lineTo(20, i * 9 - 14); ctx.lineTo(20, i * 9 - 10); ctx.lineTo(-20, i * 9); ctx.closePath(); ctx.fill(); }
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(0, -30); ctx.lineTo(12, 0); ctx.stroke();
    ctx.fillStyle = '#fff3a6'; ellipse(ctx, 0, -31, 4.8, 4.8); ctx.fill();
    ctx.fillStyle = '#ffe066';
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; ellipse(ctx, Math.cos(a) * 3, -31 + Math.sin(a) * 3, 1.6, 1.6); ctx.fill(); }
  } else if (kind === 'chef') {
    // A tall pleated chef's hat: a band round the bottom and a big puff on top.
    ctx.fillStyle = 'rgba(60,40,30,.14)'; ellipse(ctx, 1.5, 1, 13, 3.5); ctx.fill();
    ctx.fillStyle = '#f1ece2'; rrect(ctx, -11, -15, 22, 15, 3); ctx.fill();
    ctx.strokeStyle = '#ddd6c8'; ctx.lineWidth = 1.1;
    for (const x of [-6, -1.5, 3, 7.5]) { ctx.beginPath(); ctx.moveTo(x, -14); ctx.lineTo(x, -1); ctx.stroke(); }
    ctx.fillStyle = wc.main; rrect(ctx, -11, -5.5, 22, 3.4, 1.5); ctx.fill();
    const puffs = [[-9, -19, 8], [9, -19, 8], [-4.5, -26, 8.5], [5, -27, 9], [0, -17, 8]];
    ctx.fillStyle = '#e4ded2'; for (const [x, y, r] of puffs) { ellipse(ctx, x + 1, y + 1.4, r, r); ctx.fill(); }
    ctx.fillStyle = '#fffdf8'; for (const [x, y, r] of puffs) { ellipse(ctx, x, y, r, r); ctx.fill(); }
    ctx.strokeStyle = '#e4ded2'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(-6, -21); ctx.quadraticCurveTo(-3, -18, 0, -21); ctx.moveTo(2, -23); ctx.quadraticCurveTo(5, -20, 8, -23); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.95)'; ellipse(ctx, -6, -29, 3, 2); ctx.fill();
  } else if (kind === 'tophat') {
    // A black top hat with a band in their colour.
    ctx.fillStyle = '#2a2631'; ellipse(ctx, 0, 0, 17, 4.6); ctx.fill();
    ctx.fillStyle = '#3a3544'; rrect(ctx, -10, -27, 20, 27, 2.5); ctx.fill();
    ctx.fillStyle = wc.main; ctx.fillRect(-10, -8.5, 20, 4.5);
    ctx.fillStyle = 'rgba(255,255,255,.14)'; rrect(ctx, -7, -25, 3.4, 15, 1.7); ctx.fill();
    ctx.fillStyle = '#4b4556'; ellipse(ctx, 0, -27, 10, 2.6); ctx.fill();
    ctx.fillStyle = '#2a2631'; ctx.beginPath(); ctx.ellipse(0, 0, 17, 4.6, 0, 0, Math.PI); ctx.fill();
  } else if (kind === 'santa') {
    // A red Christmas hat flopping over to one side, with a white fur rim and a pom-pom.
    ctx.fillStyle = '#d4473f';
    ctx.beginPath(); ctx.moveTo(-12, -3); ctx.quadraticCurveTo(-9, -22, 2, -28); ctx.quadraticCurveTo(13, -32, 18, -17);
    ctx.quadraticCurveTo(12, -22, 7, -19); ctx.quadraticCurveTo(10, -10, 12, -3); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#b7362f';
    ctx.beginPath(); ctx.moveTo(4, -5); ctx.quadraticCurveTo(6, -16, 7, -19); ctx.quadraticCurveTo(10, -10, 12, -3); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.22)'; ellipse(ctx, -4, -18, 2.4, 6, 0.5); ctx.fill();
    ctx.fillStyle = '#e9e2d8'; rrect(ctx, -13.5, -6, 28, 9, 4.5); ctx.fill();
    ctx.fillStyle = '#fffaf2'; rrect(ctx, -14, -7.5, 28, 9, 4.5); ctx.fill();
    for (let x = -11; x <= 11; x += 4.4) { ellipse(ctx, x, -7.5, 2.4, 2); ctx.fill(); }
    fluff(18, -16, 5.5, '#fffaf2', '#e9e2d8');
  } else if (kind === 'witch') {
    // A plum witch's hat for Halloween: a wide brim, a band in their colour with a gold buckle, and a
    // tall cone whose tip has flopped over, with one little gold star on it.
    ctx.fillStyle = 'rgba(60,40,30,.14)'; ellipse(ctx, 1.5, 1.5, 21, 4.4); ctx.fill();
    ctx.fillStyle = WITCH.brim; ellipse(ctx, 0, 0, 21, 4.8); ctx.fill();
    ctx.fillStyle = WITCH.wall;
    ctx.beginPath(); ctx.moveTo(-11, -1); ctx.quadraticCurveTo(-6, -15, -2, -26); ctx.quadraticCurveTo(3, -34, 13, -31);
    ctx.quadraticCurveTo(6, -28, 4, -23); ctx.quadraticCurveTo(7, -12, 11, -1); ctx.closePath(); ctx.fill();
    ctx.fillStyle = WITCH.side;
    ctx.beginPath(); ctx.moveTo(4, -2); ctx.quadraticCurveTo(4, -14, 4, -23); ctx.quadraticCurveTo(7, -12, 11, -1); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.18)'; ellipse(ctx, -5, -12, 2, 6, 0.3); ctx.fill();
    ctx.fillStyle = wc.main;
    ctx.beginPath(); ctx.moveTo(-10.6, -3); ctx.lineTo(-9.3, -7.5); ctx.lineTo(9.3, -7.5); ctx.lineTo(10.6, -3); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#f2c94c'; ctx.lineWidth = 1.6; rrect(ctx, -3, -8, 6, 5.5, 1.3); ctx.stroke();
    ctx.fillStyle = '#ffd84d'; starPath(-1, -17, 2.8); ctx.fill();
    ctx.fillStyle = WITCH.brim; ctx.beginPath(); ctx.ellipse(0, 0, 21, 4.8, 0, 0, Math.PI); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(0, 0, 19, 3.6, 0, 0.2, Math.PI - 0.2); ctx.stroke();
  } else if (kind === 'bunny') {
    // A headband with two tall white bunny ears, one bent over at the tip.
    ctx.fillStyle = '#f2ebe4'; rrect(ctx, -13, -3, 26, 5, 2.5); ctx.fill();
    for (const [x, r, bend] of [[-6, -0.18, 0], [6, 0.22, 1]]) {
      ctx.save(); ctx.translate(x, -2); ctx.rotate(r);
      ctx.fillStyle = '#ece3dc'; ellipse(ctx, 1, -14, 6, 15); ctx.fill();
      ctx.fillStyle = '#fffaf5'; ellipse(ctx, 0, -15, 6, 15); ctx.fill();
      ctx.fillStyle = wc.light; ellipse(ctx, 0, -14, 3, 11); ctx.fill();
      if (bend) { ctx.fillStyle = '#f4ede6'; ellipse(ctx, 4, -27, 5, 3.6, 0.7); ctx.fill(); }
      ctx.restore();
    }
  } else if (kind === 'antlers') {
    // A reindeer headband: two branching antlers and a little gold bell.
    ctx.strokeStyle = '#8b6142'; ctx.lineWidth = 3.4;
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(s * 6, -1); ctx.quadraticCurveTo(s * 7, -14, s * 15, -24);
      ctx.moveTo(s * 8, -12); ctx.lineTo(s * 16, -14); ctx.moveTo(s * 11.5, -18.5); ctx.lineTo(s * 9, -27); ctx.stroke();
    }
    ctx.strokeStyle = '#a97c58'; ctx.lineWidth = 1.2;
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 5.5, -3); ctx.quadraticCurveTo(s * 6, -13, s * 13.5, -22); ctx.stroke(); }
    ctx.fillStyle = '#7a5a44'; rrect(ctx, -13, -3, 26, 5, 2.5); ctx.fill();
    ctx.fillStyle = '#8fcf72'; ellipse(ctx, -4, -2, 4, 2, -0.4); ctx.fill(); ellipse(ctx, 4, -2, 4, 2, 0.4); ctx.fill();
    ctx.fillStyle = '#f2c94c'; ellipse(ctx, 0, -1, 3.6, 3.6); ctx.fill();
    ctx.fillStyle = wc.deep; ellipse(ctx, 0, 0.5, 1, 1); ctx.fill();
  } else if (kind === 'tiara') {
    // A silver tiara with a pink gem in the middle.
    ctx.save(); ctx.scale(1.35, 1.35);
    ctx.fillStyle = '#c8c2d4'; ctx.strokeStyle = '#8e86a6'; ctx.lineWidth = 1.1; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(-12, 1); ctx.lineTo(-12, -5); ctx.lineTo(-7.5, -10); ctx.lineTo(-4, -5.5); ctx.lineTo(0, -15); ctx.lineTo(4, -5.5); ctx.lineTo(7.5, -10); ctx.lineTo(12, -5); ctx.lineTo(12, 1); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#efecf5';
    ctx.beginPath(); ctx.moveTo(-11, 0); ctx.lineTo(-11, -4.5); ctx.lineTo(-7.5, -8.5); ctx.lineTo(-4, -4.5); ctx.lineTo(0, -13); ctx.lineTo(4, -4.5); ctx.lineTo(7.5, -8.5); ctx.lineTo(11, -4.5); ctx.lineTo(11, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = wc.main; ellipse(ctx, 0, -6.5, 2.4, 3); ctx.fill();
    ctx.fillStyle = '#bfe3ff'; ellipse(ctx, -7.5, -4, 1.6, 1.6); ctx.fill(); ellipse(ctx, 7.5, -4, 1.6, 1.6); ctx.fill();
    ctx.fillStyle = '#fff'; ellipse(ctx, -0.8, -7.6, 0.8, 0.8); ctx.fill();
    ctx.restore();
  }
};
// What's worn, seen from above in the head's own frame: the snout points along +x, the ears sit at
// (-12, ±20) and the eyes at (11, ±14.5). Hats stay behind x = 8 so the eyes always show.
// Each thing has colours of its own, with just a touch of its wearer's colour (lavender for Jonny,
// pink for Ellis): a pom-pom, a band, a button, a pin.
const shade = (x, y, rx, ry) => { ctx.fillStyle = 'rgba(60,40,30,.17)'; ellipse(ctx, x + 1.5, y + 2, rx, ry); ctx.fill(); };
const starPath = (x, y, r) => {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  ctx.closePath();
};
// Tall hats lean a little toward us, the way the scene sees anything standing up: the base stays on
// the head and the top shifts up the screen. hatUp is that direction in the head's own frame.
let hatUp = { x: 0, y: -1 };
const column = (x, y, h, r0, r1, wall, side) => {
  const tx = x + hatUp.x * h, ty = y + hatUp.y * h, px = -hatUp.y, py = hatUp.x;
  ctx.fillStyle = wall; ellipse(ctx, x, y, r0, r0); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x + px * r0, y + py * r0); ctx.lineTo(tx + px * r1, ty + py * r1); ctx.lineTo(tx - px * r1, ty - py * r1); ctx.lineTo(x - px * r0, y - py * r0); ctx.closePath(); ctx.fill();
  if (side) {
    ctx.fillStyle = side;
    ctx.beginPath(); ctx.moveTo(x + px * r0, y + py * r0); ctx.lineTo(tx + px * r1, ty + py * r1); ctx.lineTo(tx + px * r1 * 0.55, ty + py * r1 * 0.55); ctx.lineTo(x + px * r0 * 0.55, y + py * r0 * 0.55); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.3)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(x - px * r0 * 0.6, y - py * r0 * 0.6); ctx.lineTo(tx - px * r1 * 0.6, ty - py * r1 * 0.6); ctx.stroke();
  }
  return { x: tx, y: ty };
};
const wornOnHead = (kind, tag) => {
  const wc = wearColours(tag);
  ctx.save();
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (kind === 'cap') {
    // A sage cap on backwards: its peak out over the back of the neck, its round crown on the head.
    ctx.fillStyle = 'rgba(60,40,30,.16)';
    ctx.beginPath(); ctx.ellipse(-19, 2, 11.5, 12.5, 0, Math.PI / 2, Math.PI * 1.5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#7fb08a';
    ctx.beginPath(); ctx.ellipse(-21, 0, 11.5, 12.5, 0, Math.PI / 2, Math.PI * 1.5); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.3)'; ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.ellipse(-21, 0, 8, 9, 0, Math.PI * 0.6, Math.PI * 1.4); ctx.stroke();
    shade(-6, 0, 16.5, 16.5);
    const top = column(-6, 0, 4, 16, 14.5, '#8dbb96', '#7fae89');
    ctx.fillStyle = '#9cc7a4'; ellipse(ctx, top.x, top.y, 14.5, 14.5); ctx.fill();
    const g = ctx.createRadialGradient(top.x - 3, top.y - 5, 1, top.x, top.y, 15);
    g.addColorStop(0, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ellipse(ctx, top.x, top.y, 14.5, 14.5); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 1.1;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      ctx.beginPath(); ctx.moveTo(top.x, top.y); ctx.lineTo(top.x + Math.cos(a) * 14, top.y + Math.sin(a) * 14); ctx.stroke();
    }
    ctx.fillStyle = wc.main; ellipse(ctx, top.x, top.y, 3, 3); ctx.fill();
  } else if (kind === 'bucket') {
    // A khaki bucket hat: a round stitched brim all the way round, a band round the crown.
    const x = -6;
    shade(x, 0, 19, 19);
    ctx.fillStyle = '#d8c39b'; ellipse(ctx, x, 0, 19, 19); ctx.fill();
    ctx.strokeStyle = 'rgba(150,120,70,.35)'; ctx.lineWidth = 1;
    for (const r of [15, 17.3]) { ellipse(ctx, x, 0, r, r); ctx.stroke(); }
    let top = column(x, 0, 2.5, 12, 12, wc.main);
    top = column(top.x, top.y, 4, 12, 11, '#e2cfa8', '#d2bd94');
    ctx.fillStyle = '#e7d5b0'; ellipse(ctx, top.x, top.y, 11, 11); ctx.fill();
    ctx.strokeStyle = 'rgba(150,120,70,.3)'; ctx.lineWidth = 1; ellipse(ctx, top.x, top.y, 6, 6); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.3)'; ellipse(ctx, top.x - 3, top.y - 3, 4.5, 3.5); ctx.fill();
  } else if (kind === 'chef') {
    // A tall chef's hat: its band and pleated side, then the big puff on top.
    const x = -7;
    ctx.fillStyle = 'rgba(60,40,30,.18)'; ellipse(ctx, x + 3, 4, 14, 14); ctx.fill();
    let top = column(x, 0, 3.5, 10.5, 10.5, wc.main);
    top = column(top.x, top.y, 6, 10.5, 11, '#f1ece2', '#ddd6c8');
    const lobes = 7;
    ctx.fillStyle = '#e4ded2';
    for (let i = 0; i < lobes; i++) { const a = (i / lobes) * TAU; ellipse(ctx, top.x + Math.cos(a) * 7.5 + 0.8, top.y + Math.sin(a) * 7.5 + 1.1, 6.3, 6.3); ctx.fill(); }
    ctx.fillStyle = '#fffdf8';
    for (let i = 0; i < lobes; i++) { const a = (i / lobes) * TAU; ellipse(ctx, top.x + Math.cos(a) * 7.5, top.y + Math.sin(a) * 7.5, 6.3, 6.3); ctx.fill(); }
    ellipse(ctx, top.x, top.y, 9, 9); ctx.fill();
    ctx.strokeStyle = '#e4ded2'; ctx.lineWidth = 1.1;
    for (let i = 0; i < lobes; i++) { const a = ((i + 0.5) / lobes) * TAU; ctx.beginPath(); ctx.moveTo(top.x + Math.cos(a) * 3.5, top.y + Math.sin(a) * 3.5); ctx.lineTo(top.x + Math.cos(a) * 10.5, top.y + Math.sin(a) * 10.5); ctx.stroke(); }
    ctx.fillStyle = 'rgba(255,255,255,.95)'; ellipse(ctx, top.x - 4.5, top.y - 4.5, 2.8, 1.8, -0.7); ctx.fill();
  } else if (kind === 'tophat') {
    // A top hat: the brim on the head, a band in their colour, the tall black crown and its flat top.
    // A little smaller than the head and set back on it, so the eyes and ears show round it.
    const x = -9;
    ctx.translate(x, 0); ctx.scale(0.84, 0.84); ctx.translate(-x, 0);
    ctx.fillStyle = 'rgba(60,40,30,.18)'; ellipse(ctx, x + 3, 4, 17, 17); ctx.fill();
    ctx.fillStyle = '#2a2631'; ellipse(ctx, x, 0, 16.5, 16.5); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.lineWidth = 1.1; ellipse(ctx, x, 0, 15, 15); ctx.stroke();
    let top = column(x, 0, 3.5, 10, 10, wc.main);
    top = column(top.x, top.y, 10, 10, 10.5, '#3a3544', '#2e2a36');
    const g = ctx.createRadialGradient(top.x - 3, top.y - 3, 1, top.x, top.y, 11);
    g.addColorStop(0, '#615a6e'); g.addColorStop(1, '#423c4d');
    ctx.fillStyle = g; ellipse(ctx, top.x, top.y, 10.5, 10.5); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.2)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(top.x, top.y, 8, Math.PI * 1.05, Math.PI * 1.5); ctx.stroke();
  } else if (kind === 'party') {
    // A party hat on the crown between the ears: a striped cone in their colour rising from a frilly
    // white rim, leaning up the screen like the other tall hats, with a gold pom-pom on top. The half
    // of the rim nearer us is drawn over the cone's foot, the far half behind it.
    const x = -8, r = 8.5, h = 27, px = -hatUp.y, py = hatUp.x;
    ctx.fillStyle = 'rgba(60,40,30,.2)'; ellipse(ctx, x + 2.5, 3.5, r + 3, r + 3); ctx.fill();
    const tip = { x: x + hatUp.x * h, y: hatUp.y * h };
    const frill = (near) => {
      for (const [col, d] of [['#e9dfe9', 0.7], ['#ffffff', 0]]) {
        ctx.fillStyle = col;
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * TAU, cx = Math.cos(a), cy = Math.sin(a);
          if ((cx * hatUp.x + cy * hatUp.y < 0) !== near) continue;
          ellipse(ctx, x + cx * r + d, cy * r + d, 2.6, 2.6); ctx.fill();
        }
      }
    };
    const cone = () => {
      ctx.beginPath();
      ctx.moveTo(x + px * r, py * r);
      ctx.lineTo(tip.x, tip.y);
      ctx.lineTo(x - px * r, -py * r);
      // Round the near side of the base, away from the tip.
      ctx.arc(x, 0, r, Math.atan2(-py, -px), Math.atan2(py, px), true);
      ctx.closePath();
    };
    frill(false);
    ctx.fillStyle = wc.main; cone(); ctx.fill();
    ctx.save(); cone(); ctx.clip();
    // Bands round the cone, each bowed a little toward the base, and a shaded side.
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    for (const f of [0.2, 0.5, 0.78]) {
      const band = (g) => ({ x: x + hatUp.x * h * g, y: hatUp.y * h * g, w: r * (1 - g) + 1.5 });
      const a = band(f), b = band(f + 0.12);
      ctx.beginPath();
      ctx.moveTo(a.x + px * a.w, a.y + py * a.w);
      ctx.quadraticCurveTo(a.x - hatUp.x * a.w * 0.6, a.y - hatUp.y * a.w * 0.6, a.x - px * a.w, a.y - py * a.w);
      ctx.lineTo(b.x - px * b.w, b.y - py * b.w);
      ctx.quadraticCurveTo(b.x - hatUp.x * b.w * 0.6, b.y - hatUp.y * b.w * 0.6, b.x + px * b.w, b.y + py * b.w);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = 'rgba(70,40,90,.14)';
    ctx.beginPath(); ctx.moveTo(x + px * (r + 2), py * (r + 2)); ctx.lineTo(tip.x, tip.y); ctx.lineTo(x + px * r * 0.25, py * r * 0.25); ctx.closePath(); ctx.fill();
    ctx.restore();
    frill(true);
    fluff(tip.x, tip.y, 4.4, '#ffe27a', '#f2c64a');
  } else if (kind === 'santa') {
    // A Christmas hat: a white fur rim round the crown and a red cone rising to a fluffy pom-pom.
    const x = -7;
    ctx.fillStyle = 'rgba(60,40,30,.18)'; ellipse(ctx, x + 3, 4, 15, 15); ctx.fill();
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; ctx.fillStyle = '#e9e2d8'; ellipse(ctx, x + Math.cos(a) * 12 + 0.8, Math.sin(a) * 12 + 1, 3.8, 3.8); ctx.fill(); }
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; ctx.fillStyle = '#fffaf2'; ellipse(ctx, x + Math.cos(a) * 12, Math.sin(a) * 12, 3.8, 3.8); ctx.fill(); }
    const tip = column(x, 0, 14, 10, 1.5, '#d4473f', '#b7362f');
    ctx.fillStyle = 'rgba(255,255,255,.2)'; ellipse(ctx, x - 3, -3, 3, 2, -0.6); ctx.fill();
    fluff(tip.x, tip.y, 5.5, '#fffaf2', '#e9e2d8');
  } else if (kind === 'witch') {
    // A witch's hat: a plum brim with little gold stars on it, a band in their colour with a gold
    // buckle, and the tall cone rising toward us to a tip that's flopped over, with a star on the end.
    const x = -7;
    shade(x, 0, 18, 18);
    ctx.fillStyle = WITCH.brim; ellipse(ctx, x, 0, 18, 18); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.16)'; ctx.lineWidth = 1.1; ellipse(ctx, x, 0, 15.5, 15.5); ctx.stroke();
    ctx.fillStyle = '#ffd84d';
    for (const [a, r] of [[0.9, 2], [2.6, 1.6], [4.1, 2], [5.4, 1.5]]) { starPath(x + Math.cos(a) * 14, Math.sin(a) * 14, r); ctx.fill(); }
    const band = column(x, 0, 3, 10.5, 10, wc.main);
    const tip = column(band.x, band.y, 19, 10, 1.8, WITCH.wall, WITCH.side);
    // The buckle, on the side of the band that faces us.
    ctx.save(); ctx.translate(x - hatUp.x * 8.6 + hatUp.x * 1.5, -hatUp.y * 8.6 + hatUp.y * 1.5); ctx.rotate(Math.atan2(hatUp.y, hatUp.x));
    ctx.strokeStyle = '#f2c94c'; ctx.lineWidth = 1.4; rrect(ctx, -1.6, -3, 3.2, 6, 1); ctx.stroke();
    ctx.restore();
    // The tip has flopped over to one side, with a little gold star on the end.
    const px = -hatUp.y, py = hatUp.x, end = { x: tip.x + px * 10 - hatUp.x * 3, y: tip.y + py * 10 - hatUp.y * 3 };
    ctx.strokeStyle = WITCH.side; ctx.lineWidth = 3.6;
    ctx.beginPath(); ctx.moveTo(tip.x - px * 0.5, tip.y - py * 0.5); ctx.quadraticCurveTo(tip.x + px * 6 + hatUp.x * 2, tip.y + py * 6 + hatUp.y * 2, end.x, end.y); ctx.stroke();
    ctx.strokeStyle = WITCH.wall; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y); ctx.quadraticCurveTo(tip.x + px * 6 + hatUp.x * 2.5, tip.y + py * 6 + hatUp.y * 2.5, end.x, end.y); ctx.stroke();
    ctx.fillStyle = '#ffd84d'; starPath(end.x, end.y, 2.6); ctx.fill();
  } else if (kind === 'bunny') {
    // A headband over the top of the head with two long white bunny ears lying back over it.
    ctx.strokeStyle = 'rgba(60,40,30,.16)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-1.5, -20); ctx.quadraticCurveTo(4.5, 2, -1.5, 22); ctx.stroke();
    ctx.strokeStyle = '#f2ebe4'; ctx.lineWidth = 3.6;
    ctx.beginPath(); ctx.moveTo(-3, -21); ctx.quadraticCurveTo(3, 0, -3, 21); ctx.stroke();
    for (const [s, r] of [[-1, -0.12], [1, 0.22]]) {
      ctx.save(); ctx.translate(0, s * 7); ctx.rotate(Math.PI + r * s);
      ctx.fillStyle = 'rgba(60,40,30,.16)'; ellipse(ctx, 15, 2, 15, 6); ctx.fill();
      ctx.fillStyle = '#fffaf5'; ellipse(ctx, 15, 0, 15, 6); ctx.fill();
      ctx.strokeStyle = '#ece3dc'; ctx.lineWidth = 1; ellipse(ctx, 15, 0, 15, 6); ctx.stroke();
      ctx.fillStyle = wc.light; ellipse(ctx, 15.5, 0, 10.5, 3); ctx.fill();
      ctx.restore();
    }
  } else if (kind === 'antlers') {
    // A reindeer headband: a band over the head, two branching antlers spreading out to the sides,
    // a sprig of holly and a little gold bell in the middle.
    ctx.strokeStyle = '#8b6142'; ctx.lineWidth = 3.4;
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(-4, s * 15); ctx.quadraticCurveTo(-7, s * 25, -16, s * 33);
      ctx.moveTo(-6, s * 23); ctx.lineTo(3, s * 29); ctx.moveTo(-11, s * 29); ctx.lineTo(-6, s * 36);
      ctx.moveTo(-9, s * 26); ctx.lineTo(-19, s * 24); ctx.stroke();
    }
    ctx.strokeStyle = '#a97c58'; ctx.lineWidth = 1.1;
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(-3, s * 16); ctx.quadraticCurveTo(-6, s * 24, -14, s * 31); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(60,40,30,.16)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-3.5, -20); ctx.quadraticCurveTo(2.5, 2, -3.5, 22); ctx.stroke();
    ctx.strokeStyle = '#7a5a44'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(-5, -21); ctx.quadraticCurveTo(1, 0, -5, 21); ctx.stroke();
    ctx.fillStyle = '#8fcf72'; ellipse(ctx, -2, -5, 4.2, 2, 0.5); ctx.fill(); ellipse(ctx, -2, 5, 4.2, 2, -0.5); ctx.fill();
    ctx.fillStyle = '#f2c94c'; ellipse(ctx, -1, 0, 3.8, 3.8); ctx.fill();
    ctx.fillStyle = wc.deep; ellipse(ctx, 0, 0, 1.1, 1.1); ctx.fill();
  } else if (kind === 'tiara') {
    // A silver tiara on a band over the top of the head, its points standing up (leaning toward us
    // like the tall hats) and a pink gem on the middle one.
    const bx = (y) => -9 + 4.5 * (1 - (y / 20) ** 2);
    // Standing up on the band (so they lean up the screen, like the tall hats), tipped only a
    // little forward so they never lie flat along it.
    const tip = (h) => ({ x: h * 0.25 + hatUp.x * h * 0.75, y: hatUp.y * h * 0.8 });
    ctx.strokeStyle = 'rgba(60,40,30,.16)'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(-7.5, -19); ctx.quadraticCurveTo(1.5, 2, -7.5, 21); ctx.stroke();
    ctx.strokeStyle = '#9d95b3'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-9, -20); ctx.quadraticCurveTo(0, 0, -9, 20); ctx.stroke();
    ctx.strokeStyle = '#f4f2f8'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(-9, -19); ctx.quadraticCurveTo(0, 0, -9, 19); ctx.stroke();
    // The points stand up off the band, so they're drawn over it, the nearer ones last.
    ctx.fillStyle = '#fbfaff'; ctx.strokeStyle = '#8e86a6'; ctx.lineWidth = 1.3; ctx.lineJoin = 'round';
    const pts = [[-13, 7], [-6.5, 11], [0, 16], [6.5, 11], [13, 7]];
    for (const [y, h] of [...pts].sort((a, b) => (a[0] - b[0]) * hatUp.y)) {
      const x = bx(y);
      ctx.beginPath(); ctx.moveTo(x, y - 3.4); ctx.lineTo(x + tip(h).x, y + tip(h).y); ctx.lineTo(x, y + 3.4); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    const gx = bx(0) + tip(9).x, gy = tip(9).y;
    ctx.fillStyle = '#ff6f9f'; ellipse(ctx, gx, gy, 3.6, 3.6); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ellipse(ctx, gx, gy, 3.6, 3.6); ctx.stroke();
    for (const y of [-6.5, 6.5]) { const p = tip(6); ctx.fillStyle = '#9fd3ff'; ellipse(ctx, bx(y) + p.x, y + p.y, 1.9, 1.9); ctx.fill(); }
    ctx.fillStyle = '#fff'; ellipse(ctx, gx - 0.8, gy - 0.8, 0.9, 0.9); ctx.fill();
    ctx.fillStyle = '#bfe3ff';
    for (const y of [-6.5, 6.5]) { ellipse(ctx, bx(y) + tip(4).x, y + tip(4).y, 1.6, 1.6); ctx.fill(); }
  } else if (kind === 'souwester') {
    // A yellow rain hat, its brim longer at the back to keep the rain off the neck.
    const x = -6;
    shade(x - 3, 0, 21, 19);
    ctx.fillStyle = '#efbd2b'; ellipse(ctx, x - 3, 0, 21, 19); ctx.fill();
    ctx.strokeStyle = 'rgba(170,120,20,.4)'; ctx.lineWidth = 1; ellipse(ctx, x - 3, 0, 17.5, 15.5); ctx.stroke();
    const top = column(x, 0, 5, 12, 10.5, '#f6c936', '#e3b020');
    ctx.fillStyle = '#ffd54a'; ellipse(ctx, top.x, top.y, 10.5, 10.5); ctx.fill();
    ctx.strokeStyle = 'rgba(190,140,20,.45)'; ctx.lineWidth = 1.1;
    for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.4; ctx.beginPath(); ctx.moveTo(top.x, top.y); ctx.lineTo(top.x + Math.cos(a) * 10.5, top.y + Math.sin(a) * 10.5); ctx.stroke(); }
    ctx.fillStyle = wc.main; ellipse(ctx, top.x, top.y, 2.6, 2.6); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.5)'; ellipse(ctx, top.x - 4.5, top.y - 4.5, 3.6, 2, -0.7); ctx.fill(); ellipse(ctx, x - 16, 9, 2.4, 1.3, 0.8); ctx.fill();
  } else if (kind === 'umbrella') {
    // An umbrella held up over the back of the head; the eyes peek out in front of it.
    const x = -24, R = 31, n = 8, her = tag === '#ffc2d5';
    ctx.fillStyle = 'rgba(60,40,30,.14)'; ellipse(ctx, x + 3, 4, R, R); ctx.fill();
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * TAU, a1 = ((i + 1) / n) * TAU, am = (a0 + a1) / 2;
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + Math.cos(a0) * R, Math.sin(a0) * R);
      ctx.quadraticCurveTo(x + Math.cos(am) * R * 0.9, Math.sin(am) * R * 0.9, x + Math.cos(a1) * R, Math.sin(a1) * R); ctx.closePath();
      ctx.fillStyle = her ? (i % 2 ? '#fff6ef' : '#ffe3ea') : (i % 2 ? '#f4efe6' : '#46608f'); ctx.fill();
      if (her) {
        ctx.fillStyle = wc.main;
        for (const [k, d] of [[0.5, 0.55], [0.3, 0.8], [0.7, 0.8]]) { const a = a0 + (a1 - a0) * k; ellipse(ctx, x + Math.cos(a) * R * d, Math.sin(a) * R * d, 1.8, 1.8); ctx.fill(); }
      }
    }
    ctx.strokeStyle = 'rgba(40,30,40,.14)'; ctx.lineWidth = 1;
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + Math.cos(a) * R, Math.sin(a) * R); ctx.stroke(); }
    const g = ctx.createRadialGradient(x - 9, -9, 2, x, 0, R);
    g.addColorStop(0, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ellipse(ctx, x, 0, R, R); ctx.fill();
    ctx.fillStyle = her ? wc.deep : wc.main; ellipse(ctx, x, 0, 3.2, 3.2); ctx.fill();
  } else if (kind === 'earmuffs') {
    // A band over the head and a fluffy muff over each ear, in their own colour.
    const her = tag === '#ffc2d5';
    ctx.strokeStyle = 'rgba(60,40,30,.16)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-9.5, -18); ctx.quadraticCurveTo(-2.5, 2, -9.5, 22); ctx.stroke();
    ctx.strokeStyle = wc.deep; ctx.lineWidth = 3.6;
    ctx.beginPath(); ctx.moveTo(-11, -20); ctx.quadraticCurveTo(-4, 0, -11, 20); ctx.stroke();
    for (const s of [-1, 1]) fluff(-12, s * 20.5, 9.5, MUFFS[her ? 'Ellis' : 'Jonny'].fill, MUFFS[her ? 'Ellis' : 'Jonny'].under);
  } else if (kind === 'mortarboard') {
    // A graduation cap: a snug cap on the head with the flat square board on top of it, and a tassel
    // in their colour (lavender for Jonny, pink for Ellis) hanging off the board.
    const x = -7;
    ctx.fillStyle = 'rgba(60,40,30,.18)'; ellipse(ctx, x + 3, 4, 15, 15); ctx.fill();
    const top = column(x, 0, 5, 11.5, 11.5, '#2f2b36');
    ctx.save(); ctx.translate(top.x, top.y); ctx.rotate(Math.PI / 4);
    ctx.fillStyle = 'rgba(30,20,30,.25)'; ctx.fillRect(-12.5, -11.5, 26, 26);
    ctx.fillStyle = '#383341'; ctx.fillRect(-13, -13, 26, 26);
    ctx.strokeStyle = '#524b5f'; ctx.lineWidth = 1.4; ctx.strokeRect(-13, -13, 26, 26);
    ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fillRect(-13, -13, 26, 9);
    ctx.strokeStyle = wc.main; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(12, 12); ctx.lineTo(14, 17); ctx.stroke();
    ctx.fillStyle = wc.main; ellipse(ctx, 0, 0, 2.6, 2.6); ctx.fill(); ellipse(ctx, 14.5, 19, 2.6, 3.8); ctx.fill();
    ctx.restore();
  } else if (kind === 'beanie' || kind === 'bobble') {
    // A knitted hat, snug over the back of the head with the ears poking out, a pom-pom on top:
    // oatmeal with a lavender pom for Jonny, pink with cream stripes and a big fluffy pom for Ellis.
    const her = kind === 'bobble';
    ctx.fillStyle = 'rgba(60,40,30,.16)'; rrect(ctx, -19, -16.5, 28, 35, 15); ctx.fill();
    ctx.fillStyle = her ? wc.main : '#e8dcc6'; rrect(ctx, -21, -17.5, 27, 35, 15); ctx.fill();
    ctx.strokeStyle = her ? 'rgba(200,80,120,.3)' : 'rgba(170,145,110,.4)'; ctx.lineWidth = 1.3;
    for (const y of [-10, -5, 0, 5, 10]) { ctx.beginPath(); ctx.moveTo(-1, y); ctx.quadraticCurveTo(-10, y * 1.05, -17, y * 0.7); ctx.stroke(); }
    if (her) { ctx.strokeStyle = '#fff4ec'; ctx.lineWidth = 2.4; for (const r of [12.5, 16]) { ctx.beginPath(); ctx.ellipse(-8, 0, r * 0.75, r, 0, Math.PI * 0.62, Math.PI * 1.38); ctx.stroke(); } }
    ctx.fillStyle = her ? wc.deep : '#d6c6aa'; rrect(ctx, -1, -18.5, 8.5, 37, 4.2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 1.1;
    for (let y = -15.5; y <= 15.5; y += 3.1) { ctx.beginPath(); ctx.moveTo(0.5, y); ctx.lineTo(6, y); ctx.stroke(); }
    if (her) fluff(-8, 0, 9, '#fffaf5', wc.deep);
    else {
      shade(-8, 0, 7, 7);
      ctx.fillStyle = wc.main; ellipse(ctx, -8, 0, 7, 7); ctx.fill();
      ctx.fillStyle = wc.light;
      for (const [x, y] of [[-10, -2.5], [-6, -3], [-9.5, 2.5], [-5.5, 1.5]]) { ellipse(ctx, x, y, 1.2, 1.2); ctx.fill(); }
    }
  } else if (kind === 'headphones') {
    // A grey band over the top of the head from ear to ear, and a big cream cup over each ear.
    ctx.strokeStyle = 'rgba(60,40,30,.16)'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(-9.5, -18); ctx.quadraticCurveTo(-2.5, 2, -9.5, 22); ctx.stroke();
    ctx.strokeStyle = '#5f596b'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(-11, -20); ctx.quadraticCurveTo(-4, 0, -11, 20); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(-10, -14); ctx.quadraticCurveTo(-5.5, 0, -10, 14); ctx.stroke();
    for (const s of [-1, 1]) {
      ctx.fillStyle = 'rgba(60,40,30,.2)'; rrect(ctx, -19.5, s * 22 - 6, 18, 15, 7); ctx.fill();
      ctx.fillStyle = wc.main; rrect(ctx, -21, s * 22 - 8, 18, 16, 7.5); ctx.fill();
      ctx.strokeStyle = '#5f596b'; ctx.lineWidth = 2; rrect(ctx, -21, s * 22 - 8, 18, 16, 7.5); ctx.stroke();
      ctx.fillStyle = '#fffaf2'; ellipse(ctx, -12, s * 22, 4.2, 3.6); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.55)'; ellipse(ctx, -16, s * 22 - 4, 2.4, 1.2); ctx.fill();
    }
  } else if (kind === 'luckycap') {
    // Jonny's Lunar New Year cap: a little round silk cap in six red panels with a gold band, a red
    // knot on top and a gold coin at the front.
    const x = -7;
    shade(x, 0, 15, 15);
    const top = column(x, 0, 3.5, 14.5, 13.5, LUNAR_TOP.gold, '#dcae38');
    ctx.fillStyle = LUNAR_TOP.main; ellipse(ctx, top.x, top.y, 13.5, 13.5); ctx.fill();
    ctx.strokeStyle = LUNAR_TOP.deep; ctx.lineWidth = 1;
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.3; ctx.beginPath(); ctx.moveTo(top.x, top.y); ctx.lineTo(top.x + Math.cos(a) * 13.5, top.y + Math.sin(a) * 13.5); ctx.stroke(); }
    const g = ctx.createRadialGradient(top.x - 4, top.y - 5, 1, top.x, top.y, 14);
    g.addColorStop(0, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ellipse(ctx, top.x, top.y, 13.5, 13.5); ctx.fill();
    ctx.fillStyle = LUNAR_TOP.gold; ellipse(ctx, x + 14, 0, 2.6, 2.6); ctx.fill();
    ctx.fillStyle = LUNAR_TOP.deep; rrect(ctx, x + 13.2, -0.8, 1.6, 1.6, 0.4); ctx.fill();
    ctx.fillStyle = 'rgba(60,40,30,.2)'; ellipse(ctx, top.x + 0.8, top.y + 1, 3.6, 3.6); ctx.fill();
    ctx.fillStyle = '#c8414c'; ellipse(ctx, top.x, top.y, 3.6, 3.6); ctx.fill();
    ctx.strokeStyle = '#e8737c'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.arc(top.x, top.y, 2, 0.4, 4.4); ctx.stroke();
  } else if (kind === 'buns') {
    // Ellis's Lunar New Year buns: two round buns up on top of her head, between her ears and back from
    // her eyes, each a coil of red silk ringed in gold, gold tassels trailing back, and a plum blossom
    // pinned in one.
    for (const s of [-1, 1]) {
      const bx = -12, by = s * 13.5, r = 7.2;
      ctx.strokeStyle = LUNAR_TOP.gold; ctx.lineWidth = 1.5; ctx.lineCap = 'round';
      for (const d of [-1.6, 1.6]) { ctx.beginPath(); ctx.moveTo(bx - 5, by + d); ctx.quadraticCurveTo(bx - 13, by + d * 1.6 + s * 3, bx - 19, by + d * 1.2 + s * 6); ctx.stroke(); }
      ctx.fillStyle = LUNAR_TOP.gold; ellipse(ctx, bx - 19.5, by + s * 6, 1.7, 1.7); ctx.fill();
      shade(bx, by, r + 0.5, r + 0.5);
      const top = column(bx, by, 4.5, r + 0.6, r, LUNAR_TOP.gold, '#dcae38');
      ctx.fillStyle = LUNAR_TOP.main; ellipse(ctx, top.x, top.y, r, r); ctx.fill();
      bunCoil(top.x, top.y, r, 'rgba(140,28,44,.42)');
      ctx.fillStyle = 'rgba(255,255,255,.32)'; ellipse(ctx, top.x - 2.8, top.y - 2.6, 2.4, 1.6, -0.6); ctx.fill();
      if (s > 0) plumBlossom(top.x + 4, top.y + 4.5, 4.6, '#fff6f1', LUNAR_TOP.gold);
    }
  } else if (kind === 'gaungbaung') {
    // Jonny's gaung baung: soft peach silk wrapped round his head, its folds running across the top,
    // tied at his left with its flap fanning out to the side.
    const x = -8;
    shade(x, 0, 15, 15);
    const top = column(x, 0, 4.5, 14.5, 14, '#f2b386', '#e6a173');
    // The roll of cloth round the edge, twisted as it was wrapped, and the crown inside it a shade deeper.
    ctx.fillStyle = '#ffd3b0'; ellipse(ctx, top.x, top.y, 14, 14); ctx.fill();
    ctx.fillStyle = '#f7bd92'; ellipse(ctx, top.x + 0.6, top.y + 0.6, 8.4, 8.4); ctx.fill();
    ctx.save(); ellipse(ctx, top.x + 0.6, top.y + 0.6, 8.4, 8.4); ctx.clip();
    ctx.strokeStyle = 'rgba(214,138,92,.5)'; ctx.lineWidth = 1;
    for (const d of [-5, 0, 5]) { ctx.beginPath(); ctx.moveTo(top.x + d - 5, top.y - 9); ctx.lineTo(top.x + d + 5, top.y + 9); ctx.stroke(); }
    ctx.restore();
    ctx.strokeStyle = 'rgba(214,138,92,.5)'; ctx.lineWidth = 1.1;
    for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + 0.2; ctx.beginPath(); ctx.moveTo(top.x + Math.cos(a) * 9.2, top.y + Math.sin(a) * 9.2); ctx.quadraticCurveTo(top.x + Math.cos(a + 0.2) * 11.8, top.y + Math.sin(a + 0.2) * 11.8, top.x + Math.cos(a + 0.42) * 13.6, top.y + Math.sin(a + 0.42) * 13.6); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(top.x, top.y, 11.6, 3.4, 4.9); ctx.stroke();
    // The knot at his left, and the end of the cloth fanning up out of it past his ear.
    const flap = () => {
      ctx.beginPath(); ctx.moveTo(top.x - 5, top.y - 11); ctx.quadraticCurveTo(top.x - 9.5, top.y - 19, top.x - 6, top.y - 24);
      ctx.quadraticCurveTo(top.x - 1, top.y - 27.5, top.x + 4, top.y - 24); ctx.quadraticCurveTo(top.x + 6.5, top.y - 18, top.x + 4, top.y - 11); ctx.closePath();
    };
    ctx.fillStyle = 'rgba(60,40,30,.16)'; ctx.save(); ctx.translate(1.2, 1.6); flap(); ctx.fill(); ctx.restore();
    ctx.fillStyle = '#ffc79c'; flap(); ctx.fill();
    ctx.strokeStyle = 'rgba(214,138,92,.5)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(top.x - 0.5, top.y - 12); ctx.quadraticCurveTo(top.x - 1.5, top.y - 19, top.x - 1, top.y - 25.5); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ellipse(ctx, top.x - 4.5, top.y - 21, 1.6, 3, 0.3); ctx.fill();
    ctx.strokeStyle = '#e6a173'; ctx.lineWidth = 1.1; flap(); ctx.stroke();
    ctx.fillStyle = '#f2b386'; ellipse(ctx, top.x - 0.5, top.y - 11, 4.2, 3); ctx.fill();
    ctx.strokeStyle = '#e6a173'; ctx.lineWidth = 0.9; ellipse(ctx, top.x - 0.5, top.y - 11, 4.2, 3); ctx.stroke();
  } else if (kind === 'padauk') {
    // Ellis's padauk: sprigs of the little golden flowers that bloom for Thingyan, tucked behind her
    // ears, a big one on the right and a little one on the left, with their green leaves.
    for (const [s, k] of [[1, 1], [-1, 0.7]]) {
      ctx.fillStyle = '#8cc084';
      for (const [lx, ly, a] of [[-20, 15, -0.6], [-23, 21, 0.3], [-16, 24, 1.1]]) { ellipse(ctx, -12 + (lx + 12) * k, s * (20 + (ly - 20) * k), 4.6 * k, 2 * k, s * a); ctx.fill(); }
      for (const [fx, fy, r] of [[-12, 15, 2.8], [-16, 18, 3], [-12, 21, 2.6], [-19, 14, 2.4], [-19.5, 21.5, 2.6], [-23, 17.5, 2.3], [-15, 24.5, 2.2], [-9, 18, 2.2]]) {
        const x = -12 + (fx + 12) * k, y = s * (20 + (fy - 20) * k);
        ctx.fillStyle = 'rgba(60,40,30,.15)'; ellipse(ctx, x + 0.6, y + 0.8, r * k, r * k); ctx.fill();
        plumBlossom(x, y, r * k * 1.05, '#ffcf3a', '#f29d0b');
      }
    }
  } else if (kind === 'nonla') {
    // A conical hat (nón lá): a wide palm-leaf cone over the whole head, its rings and ribs running up
    // to the tip, which leans toward us a little, and a painted band in their colour.
    const x = -8, R = 22, h = 9;
    const tip = { x: x + hatUp.x * h, y: hatUp.y * h };
    const ring = (f) => ellipse(ctx, x + (tip.x - x) * (1 - f), tip.y * (1 - f), R * f, R * f);
    shade(x, 0, R, R);
    ctx.fillStyle = '#ead29a'; ellipse(ctx, x, 0, R, R); ctx.fill();
    const g = ctx.createRadialGradient(tip.x - 5, tip.y - 5, 1, tip.x, tip.y, R * 1.1);
    g.addColorStop(0, '#fff4d4'); g.addColorStop(1, 'rgba(234,210,154,0)');
    ctx.fillStyle = g; ellipse(ctx, x, 0, R, R); ctx.fill();
    ctx.strokeStyle = 'rgba(176,138,72,.32)'; ctx.lineWidth = 0.8;
    for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; ctx.beginPath(); ctx.moveTo(tip.x, tip.y); ctx.lineTo(x + Math.cos(a) * R, Math.sin(a) * R); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(176,138,72,.45)'; ctx.lineWidth = 0.9;
    for (const f of [0.84, 0.66, 0.3, 0.14]) { ring(f); ctx.stroke(); }
    ctx.strokeStyle = wc.main; ctx.lineWidth = 2.6; ring(0.48); ctx.stroke();
    ctx.strokeStyle = '#c49a52'; ctx.lineWidth = 1.6; ellipse(ctx, x, 0, R, R); ctx.stroke();
    ctx.fillStyle = '#f6e3b4'; ellipse(ctx, tip.x, tip.y, 1.8, 1.8); ctx.fill();
  } else if (kind === 'sunhat') {
    // A wide straw brim resting on the crown, a ribbon round the crown with a little white flower;
    // the eyes, out at the sides, peek out from under the brim.
    const x = -7;
    shade(x, 0, 20, 20);
    ctx.fillStyle = '#f2d59b'; ellipse(ctx, x, 0, 20, 20); ctx.fill();
    ctx.strokeStyle = '#c4934c'; ctx.lineWidth = 1.8; ellipse(ctx, x, 0, 20, 20); ctx.stroke();
    ctx.strokeStyle = 'rgba(190,150,80,.35)'; ctx.lineWidth = 1;
    for (const r of [14, 17]) { ellipse(ctx, x, 0, r, r); ctx.stroke(); }
    let top = column(x, 0, 3, 10.5, 10.5, wc.main);
    top = column(top.x, top.y, 3, 10.5, 10, '#efd398', '#e0bf7c');
    const g = ctx.createRadialGradient(top.x - 3, top.y - 3, 1, top.x, top.y, 10.5);
    g.addColorStop(0, '#fff2cf'); g.addColorStop(1, '#efd398');
    ctx.fillStyle = g; ellipse(ctx, top.x, top.y, 10, 10); ctx.fill();
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; ellipse(ctx, x - 3 + Math.cos(a) * 2.6, 10.6 + Math.sin(a) * 2.6, 2, 2); ctx.fill(); }
    ctx.fillStyle = '#ffd36e'; ellipse(ctx, x - 3, 10.6, 1.6, 1.6); ctx.fill();
  } else if (kind === 'bow') {
    // A cream bow with little pink spots, on top of the head, its ribbons trailing back.
    ctx.translate(-8, 0); ctx.rotate(Math.PI / 2); ctx.scale(0.85, 0.85);
    ctx.fillStyle = 'rgba(60,40,30,.15)'; ellipse(ctx, -9, -5, 9, 6, 0.35); ctx.fill(); ellipse(ctx, 9, -5, 9, 6, -0.35); ctx.fill();
    ctx.fillStyle = '#f1dfc8';
    ctx.beginPath(); ctx.moveTo(-2, -4); ctx.lineTo(-7, 6); ctx.lineTo(-3, 5); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(2, -4); ctx.lineTo(7, 6); ctx.lineTo(3, 5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff5e9'; ellipse(ctx, -9, -7, 9, 6, 0.35); ctx.fill(); ellipse(ctx, 9, -7, 9, 6, -0.35); ctx.fill();
    ctx.fillStyle = wc.main;
    for (const [x, y] of [[-12, -8], [-7, -5], [-9, -10.5], [12, -8], [7, -5], [9, -10.5]]) { ellipse(ctx, x, y, 1.3, 1.3); ctx.fill(); }
    ctx.fillStyle = wc.main; ellipse(ctx, 0, -6, 3.8, 4.3); ctx.fill();
  } else if (kind === 'crown') {
    // A ring of little flowers in all sorts of colours round the top of the head, between the ears.
    ctx.strokeStyle = 'rgba(60,40,30,.15)'; ctx.lineWidth = 3; ellipse(ctx, -4.5, 2, 13, 17); ctx.stroke();
    ctx.strokeStyle = '#8fcf72'; ctx.lineWidth = 2.4; ellipse(ctx, -6, 0, 13, 17); ctx.stroke();
    ctx.fillStyle = '#8fcf72';
    for (let i = 0; i < 9; i++) { const a = ((i + 0.5) / 9) * TAU; ellipse(ctx, -6 + Math.cos(a) * 13.5, Math.sin(a) * 17.5, 2.8, 1.5, a + 1.2); ctx.fill(); }
    const tints = ['#fffaf2', '#ffe58a', '#cfe0ff', wc.main];
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU, fx = -6 + Math.cos(a) * 13, fy = Math.sin(a) * 17;
      ctx.fillStyle = tints[i % 4];
      for (let k = 0; k < 5; k++) { const b = (k / 5) * TAU + i; ellipse(ctx, fx + Math.cos(b) * 2.3, fy + Math.sin(b) * 2.3, 2.1, 2.1); ctx.fill(); }
      ctx.fillStyle = '#ffb96b'; ellipse(ctx, fx, fy, 1.4, 1.4); ctx.fill();
    }
  } else if (kind === 'beret') {
    // A raspberry beret, soft and puffed up, a stalk on top and a little white heart pin.
    const x = -6;
    shade(x, 1.5, 16, 15);
    const top = column(x, 1.5, 3, 14.5, 15.5, '#cf4f75', '#b8405f');
    ctx.fillStyle = '#e2648a'; ellipse(ctx, top.x, top.y, 16, 15); ctx.fill();
    const g = ctx.createRadialGradient(top.x - 5, top.y - 4.5, 1, top.x, top.y, 16);
    g.addColorStop(0, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ellipse(ctx, top.x, top.y, 16, 15); ctx.fill();
    ctx.strokeStyle = 'rgba(140,30,60,.3)'; ctx.lineWidth = 1; ellipse(ctx, top.x, top.y, 13, 12); ctx.stroke();
    ctx.fillStyle = '#b8405f'; ellipse(ctx, top.x, top.y, 2.2, 2.2); ctx.fill();
    ctx.save(); ctx.translate(top.x + 7, top.y + 7.5); ctx.rotate(-Math.PI / 2);
    heartPath(ctx, 0, 1.8, 4.6); ctx.fillStyle = '#fff4f7'; ctx.fill();
    ctx.restore();
  }
  ctx.restore();
};
// On the face: glasses on the eyes with their arms running back to the ears, star stickers on the
// cheeks, goggles, or a sleep mask.
const wornOnFace = (kind, tag) => {
  const wc = wearColours(tag), her = tag === '#ffc2d5';
  ctx.save();
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (kind === 'stars') {
    // Sparkly star stickers on her cheeks: a big butter-yellow one, a pink one and a little blue one.
    for (const s of [-1, 1]) {
      for (const [x, y, r, col] of [[20, 18.5, 5.6, '#ffd84d'], [27.5, 12.5, 3.9, wc.main], [13.5, 21.5, 3.2, '#a9d4ff']]) {
        ctx.fillStyle = 'rgba(60,40,30,.18)'; starPath(x + 0.8, s * y + 1, r); ctx.fill();
        ctx.fillStyle = col; starPath(x, s * y, r); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 0.9; starPath(x, s * y, r); ctx.stroke();
      }
      ctx.fillStyle = '#fff'; ellipse(ctx, 24.5, s * 22, 0.9, 0.9); ctx.fill(); ellipse(ctx, 16.5, s * 15.5, 0.7, 0.7); ctx.fill();
    }
  } else if (kind === 'thanaka') {
    // Thanaka, the soft yellow paste for keeping cool in the sun: a round patch on each cheek and a
    // stripe down the nose. Jonny's are plain brushed circles; Ellis's are pressed with a leaf.
    const paste = (alpha) => `rgba(244,224,160,${alpha})`;
    for (const s of [-1, 1]) {
      ctx.fillStyle = paste(0.35); ellipse(ctx, 20, s * 18, 6.2, 5.4); ctx.fill();
      ctx.fillStyle = paste(0.72); ellipse(ctx, 20, s * 18, 5, 4.4); ctx.fill();
      if (her) {
        // A leaf pressed into the paste: its outline, a midrib and veins.
        ctx.save(); ctx.translate(20, s * 18); ctx.rotate(s * -0.5);
        ctx.strokeStyle = 'rgba(196,158,80,.7)'; ctx.lineWidth = 0.8;
        ctx.beginPath(); ctx.moveTo(-4, 0); ctx.quadraticCurveTo(0, -3, 4, 0); ctx.quadraticCurveTo(0, 3, -4, 0); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-4, 0); ctx.lineTo(4, 0);
        for (const v of [-1.6, 0.4, 2.2]) { ctx.moveTo(v, 0); ctx.lineTo(v + 1.2, -1.5); ctx.moveTo(v, 0); ctx.lineTo(v + 1.2, 1.5); }
        ctx.stroke(); ctx.restore();
      } else {
        ctx.strokeStyle = 'rgba(214,186,110,.55)'; ctx.lineWidth = 0.8;
        for (const k of [-2, 0, 2]) { ctx.beginPath(); ctx.moveTo(16.5, s * 18 + k); ctx.quadraticCurveTo(20, s * 18 + k - 0.8, 23.5, s * 18 + k); ctx.stroke(); }
      }
    }
    ctx.fillStyle = paste(0.8); rrect(ctx, 21, -2, 10, 4, 2); ctx.fill();
  } else if (kind === 'sleepmask') {
    // A sleep mask to go with the pyjamas, in the same colours: two soft lobes over the eyes with
    // sleepy closed eyes stitched on, piped round the edge, on a strap round the back of the head,
    // and a little moon (Jonny) or heart (Ellis) between the eyes.
    const m = SLEEPMASK[her ? 'Ellis' : 'Jonny'];
    ctx.strokeStyle = 'rgba(60,40,30,.16)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(-1, 1.5, 13, 22.5, 0, Math.PI * 0.5, Math.PI * 1.5); ctx.stroke();
    ctx.strokeStyle = m.strap; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.ellipse(-2, 0, 13, 22, 0, Math.PI * 0.5, Math.PI * 1.5); ctx.stroke();
    const shape = (dx, dy) => {
      ctx.beginPath();
      for (const s of [-1, 1]) ctx.ellipse(11.5 + dx, s * 12.5 + dy, 8, 10, 0, 0, TAU);
      ctx.rect(5.5 + dx, -8 + dy, 12, 16);
    };
    ctx.fillStyle = 'rgba(60,40,30,.18)'; shape(1.5, 2); ctx.fill();
    ctx.fillStyle = m.main; shape(0, 0); ctx.fill();
    ctx.strokeStyle = m.edge; ctx.lineWidth = 1.2;
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(11.5, s * 12.5, 6.8, 8.8, 0, s > 0 ? -0.9 : Math.PI - 0.9, s > 0 ? Math.PI + 0.9 : TAU + 0.9); ctx.stroke(); }
    ctx.fillStyle = 'rgba(255,255,255,.25)'; ellipse(ctx, 8, -17, 2.6, 1.4, -0.4); ctx.fill();
    ctx.strokeStyle = m.stitch; ctx.lineWidth = 1.5;
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(8, s * 13); ctx.quadraticCurveTo(11.5, s * 16.5, 15, s * 13); ctx.stroke();
      ctx.lineWidth = 1.1;
      for (const [x0, y0, x1, y1] of [[9, 14.6, 7.8, 17], [11.5, 15.4, 11.5, 18.2], [14, 14.6, 15.2, 17]]) { ctx.beginPath(); ctx.moveTo(x0, s * y0); ctx.lineTo(x1, s * y1); ctx.stroke(); }
      ctx.lineWidth = 1.5;
    }
    if (her) { ctx.save(); ctx.translate(12, 0); ctx.rotate(-Math.PI / 2); heartPath(ctx, 0, 1.6, 4); ctx.fillStyle = wc.deep; ctx.fill(); ctx.restore(); }
    else moon(12, 0, 2.6, '#ffe08a', m.main);
  } else if (kind === 'snorkel') {
    // A snorkel mask: one clear lens across both eyes on a strap round the back of the head, with
    // its tube up by one ear: sunny yellow for Jonny, pink for Ellis, each with a mouthpiece to match.
    const sn = SNORKEL[her ? 'Ellis' : 'Jonny'];
    ctx.strokeStyle = 'rgba(60,40,30,.16)'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.ellipse(-1, 1.5, 13, 22.5, 0, Math.PI * 0.5, Math.PI * 1.5); ctx.stroke();
    ctx.strokeStyle = sn.main; ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.ellipse(-2, 0, 13, 22, 0, Math.PI * 0.5, Math.PI * 1.5); ctx.stroke();
    const g = ctx.createLinearGradient(0, -20, 0, 20);
    g.addColorStop(0, 'rgba(170,230,242,.85)'); g.addColorStop(1, 'rgba(120,200,225,.85)');
    ctx.fillStyle = 'rgba(60,40,30,.18)'; rrect(ctx, 6.5, -20, 12, 42, 6); ctx.fill();
    ctx.fillStyle = g; rrect(ctx, 5, -21.5, 12, 43, 6); ctx.fill();
    ctx.lineWidth = 2.2; ctx.strokeStyle = sn.main; rrect(ctx, 5, -21.5, 12, 43, 6); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(8.5, -15); ctx.lineTo(8.5, -6); ctx.stroke();
    ctx.strokeStyle = 'rgba(60,40,30,.16)'; ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.moveTo(8, -21); ctx.quadraticCurveTo(0, -29, -10, -27); ctx.stroke();
    ctx.strokeStyle = sn.main; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(7, -22); ctx.quadraticCurveTo(-1, -30, -11, -28); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.moveTo(4, -25); ctx.quadraticCurveTo(-1, -28.5, -7, -28); ctx.stroke();
    ctx.fillStyle = sn.tip; ellipse(ctx, -12, -28, 3.2, 3.2); ctx.fill();
    ctx.fillStyle = sn.dot; ellipse(ctx, 2, -26.5, 1.6, 1.6); ctx.fill();
  } else if (kind === 'goggles') {
    // Mirrored ski goggles: one wide lens across both eyes on a strap round the back of the head.
    const strap = her ? '#c4b0f7' : '#3a3544';
    ctx.strokeStyle = 'rgba(60,40,30,.16)'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.ellipse(-1, 1.5, 13, 22.5, 0, Math.PI * 0.5, Math.PI * 1.5); ctx.stroke();
    ctx.strokeStyle = strap; ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.ellipse(-2, 0, 13, 22, 0, Math.PI * 0.5, Math.PI * 1.5); ctx.stroke();
    ctx.strokeStyle = her ? '#fff' : wc.main; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(-2, 0, 13, 22, 0, Math.PI * 0.55, Math.PI * 1.45); ctx.stroke();
    const g = ctx.createLinearGradient(0, -20, 0, 20);
    if (her) { g.addColorStop(0, '#ffc0d8'); g.addColorStop(0.5, '#d9b3ff'); g.addColorStop(1, '#a58bf0'); }
    else { g.addColorStop(0, '#ffb347'); g.addColorStop(0.5, '#ff7a6b'); g.addColorStop(1, '#8e6ad8'); }
    ctx.fillStyle = 'rgba(60,40,30,.18)'; rrect(ctx, 6.5, -20, 12, 42, 6); ctx.fill();
    ctx.fillStyle = g; rrect(ctx, 5, -21.5, 12, 43, 6); ctx.fill();
    ctx.lineWidth = 2.2; ctx.strokeStyle = her ? '#fff' : '#2e2836'; rrect(ctx, 5, -21.5, 12, 43, 6); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(8.5, -15); ctx.lineTo(8.5, -6); ctx.stroke();
  } else {
    // Glasses: dark sunglasses, heart-shaped ones, or round specs (tortoiseshell for Jonny, rose for Ellis).
    const hearts = kind === 'hearts', specs = kind === 'specs';
    const frame = specs ? (her ? '#d9577f' : '#3a2620') : hearts ? wc.main : '#2e2836';
    ctx.strokeStyle = specs ? frame : wc.main; ctx.lineWidth = 1.6;
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(6, s * 18); ctx.lineTo(-8, s * 20.5); ctx.stroke(); }
    ctx.strokeStyle = frame; ctx.lineWidth = specs ? 2 : 1.6;
    ctx.beginPath(); ctx.moveTo(12.5, -9); ctx.quadraticCurveTo(15, 0, 12.5, 9); ctx.stroke();
    for (const s of [-1, 1]) {
      ctx.save();
      ctx.translate(11, s * 14.5);
      if (hearts) {
        ctx.rotate(-Math.PI / 2);
        heartPath(ctx, 0, 3.4, 8); ctx.fillStyle = '#5a3346'; ctx.fill();
        ctx.lineWidth = 1.5; ctx.strokeStyle = wc.main; ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,.5)'; ellipse(ctx, -2.4, -2.6, 1.7, 1, -0.5); ctx.fill();
      } else if (specs) {
        ctx.fillStyle = 'rgba(235,245,255,.5)'; ellipse(ctx, 0, 0, 6.6, 6.6); ctx.fill();
        ctx.lineWidth = 2.8; ctx.strokeStyle = frame; ellipse(ctx, 0, 0, 6.6, 6.6); ctx.stroke();
        if (!her) { ctx.strokeStyle = 'rgba(40,20,10,.35)'; ctx.lineWidth = 2.1; ctx.beginPath(); ctx.arc(0, 0, 6.4, 0.3, 1.3); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, 6.4, 3.4, 4.2); ctx.stroke(); }
        ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 1.1;
        ctx.beginPath(); ctx.arc(0, 0, 4, 3.6, 4.4); ctx.stroke();
      } else {
        ctx.fillStyle = '#3b3446'; ellipse(ctx, 0, 0, 6.6, 5.4); ctx.fill();
        ctx.lineWidth = 1.5; ctx.strokeStyle = '#2e2836'; ellipse(ctx, 0, 0, 6.6, 5.4); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(-3, -2.5); ctx.lineTo(0.5, -3.4); ctx.stroke();
      }
      ctx.restore();
    }
  }
  ctx.restore();
};
// The earmuffs: lavender for Jonny, pink for Ellis, so they show against the fur.
const MUFFS = {
  Jonny: { fill: '#cdbdf7', under: '#9a80e6' },
  Ellis: { fill: '#ffc2d5', under: '#f07aa0' },
};
// The snorkel masks: the strap, frame and tube, the mouthpiece, and a dot in their own colour.
const SNORKEL = {
  Jonny: { main: '#ffd23f', tip: '#ff8a3d', dot: '#b9a3f5' },
  Ellis: { main: '#ff9fbf', tip: '#ffd36e', dot: '#fffaf2' },
};
// The graduation gown and cap are black; the sash, hood and tassel are in their own colour.
const GRAD = { gown: '#2f2b36', fold: '#3a3544' };
// The sleep masks match each one's pyjamas.
const SLEEPMASK = {
  Jonny: { main: '#8e9be0', strap: '#6f7bc4', edge: 'rgba(255,255,255,.55)', stitch: '#fffaf2' },
  Ellis: { main: '#ffc4da', strap: '#ff9fc2', edge: 'rgba(255,255,255,.85)', stitch: '#d9577f' },
};
// A float ring: a red-and-white life ring for Jonny, a pink-iced doughnut with sprinkles for Ellis.
const floatRing = (x, y, R, w, her, wc) => {
  ctx.lineWidth = w;
  ctx.strokeStyle = 'rgba(60,40,30,.16)'; ellipse(ctx, x + 2, y + 3, R, R); ctx.stroke();
  ctx.strokeStyle = her ? '#f0c48e' : '#fffaf2'; ellipse(ctx, x, y, R, R); ctx.stroke();
  if (her) {
    ctx.fillStyle = wc.main;
    ctx.beginPath();
    for (let i = 0; i <= 48; i++) { const a = (i / 48) * TAU, rr = R + w * 0.36 + Math.sin(a * (R > 20 ? 14 : 9)) * w * 0.1; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    for (let i = 48; i >= 0; i--) { const a = (i / 48) * TAU, rr = R - w * 0.36 - Math.sin(a * 7) * w * 0.08; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    ctx.fill();
    const cols = ['#fffaf2', '#ffd36e', '#9fd4ff', '#a7d391'];
    ctx.lineWidth = w * 0.13;
    const n = Math.max(22, Math.round(R * 1.6));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + 0.2, rr = R + ((i * 7) % 5 - 2) * w * 0.12, d = (i * 1.7) % TAU;
      ctx.strokeStyle = cols[i % 4]; const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
      ctx.beginPath(); ctx.moveTo(px - Math.cos(d) * w * 0.12, py - Math.sin(d) * w * 0.12); ctx.lineTo(px + Math.cos(d) * w * 0.12, py + Math.sin(d) * w * 0.12); ctx.stroke();
    }
  } else {
    ctx.strokeStyle = '#e4574d';
    for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + Math.PI / 4; ctx.beginPath(); ctx.arc(x, y, R, a - 0.38, a + 0.38); ctx.stroke(); }
    ctx.strokeStyle = wc.main; ctx.lineWidth = w * 0.14;
    for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU; ctx.beginPath(); ctx.arc(x, y, R + w * 0.52, a - 0.3, a + 0.3); ctx.stroke(); }
  }
  ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = w * 0.22;
  ctx.beginPath(); ctx.arc(x, y, R + w * 0.15, Math.PI * 1.05, Math.PI * 1.45); ctx.stroke();
};
// Little Christmas light bulbs along a wire: each sits at a point, pointing out along angle a, with
// a green cap, a glow that comes and goes, and a white shine.
const BULBS = ['#ff8a8a', '#ffd36e', '#8fd4a0', '#9fc8ff'];
const lightBulbs = (n, place, wc, tw) => {
  for (let i = 0; i < n; i++) {
    const { x, y, a } = place(i), col = i % 5 === 2 ? wc.main : BULBS[i % 4];
    const glow = 0.5 + 0.5 * Math.sin(tw * 2.3 + i * 1.9);
    ctx.save(); ctx.translate(x, y); ctx.rotate(a);
    const g = ctx.createRadialGradient(5, 0, 0.5, 5, 0, 8);
    g.addColorStop(0, `rgba(255,240,200,${0.25 + glow * 0.3})`); g.addColorStop(1, 'rgba(255,240,200,0)');
    ctx.fillStyle = g; ellipse(ctx, 5, 0, 8, 8); ctx.fill();
    ctx.fillStyle = 'rgba(60,40,30,.16)'; ellipse(ctx, 5.4, 1.2, 3.6, 2.5); ctx.fill();
    ctx.fillStyle = col; ellipse(ctx, 4.8, 0, 3.6, 2.6); ctx.fill();
    ctx.fillStyle = `rgba(255,255,255,${0.35 + glow * 0.4})`; ellipse(ctx, 4, -0.9, 1.4, 0.8); ctx.fill();
    ctx.fillStyle = '#3f6a44'; rrect(ctx, 0.2, -1.6, 2.2, 3.2, 0.8); ctx.fill();
    ctx.restore();
  }
};
// A garland of flowers in all sorts of colours.
const leiFlower = (x, y, r, col) => {
  ctx.fillStyle = col;
  for (let k = 0; k < 5; k++) { const b = (k / 5) * TAU + x; ellipse(ctx, x + Math.cos(b) * r * 0.6, y + Math.sin(b) * r * 0.6, r * 0.55, r * 0.55); ctx.fill(); }
  ctx.fillStyle = '#ffcf5a'; ellipse(ctx, x, y, r * 0.32, r * 0.32); ctx.fill();
};
const leiColours = (her, wc) => (her ? ['#fffaf2', wc.main, '#ffd36e', '#ff9f8a'] : ['#ff7a59', '#ffd36e', '#fffaf2', wc.main]);
// At the neck, behind the head (drawn before it, so the head sits over the top).
const wornAtNeck = (kind, tag) => {
  if (!kind) return;
  const wc = wearColours(tag);
  ctx.save();
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (kind === 'bowtie') {
    // A thin white collar round the back of the neck, and a big navy bow tie on it, dotted in his colour.
    ctx.fillStyle = 'rgba(60,40,30,.14)'; rrect(ctx, -28.5, -20.5, 7, 43, 3.5); ctx.fill();
    ctx.fillStyle = '#fffaf2'; rrect(ctx, -30, -22, 7, 44, 3.5); ctx.fill();
    ctx.save(); ctx.translate(-31, 0);
    const wing = (sy) => { ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-7, sy * 4, -6, sy * 13); ctx.quadraticCurveTo(0, sy * 15, 6, sy * 13); ctx.quadraticCurveTo(7, sy * 4, 0, 0); ctx.closePath(); };
    ctx.fillStyle = 'rgba(60,40,30,.18)'; for (const sy of [-1, 1]) { ctx.save(); ctx.translate(1.2, 1.6); wing(sy); ctx.fill(); ctx.restore(); }
    ctx.fillStyle = '#56628f'; for (const sy of [-1, 1]) { wing(sy); ctx.fill(); }
    ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = 1;
    for (const sy of [-1, 1]) { ctx.beginPath(); ctx.moveTo(-2, sy * 4); ctx.lineTo(-3, sy * 11); ctx.stroke(); ctx.beginPath(); ctx.moveTo(2, sy * 4); ctx.lineTo(3, sy * 11); ctx.stroke(); }
    ctx.fillStyle = wc.main;
    for (const [x, y] of [[-2.5, -8], [2.5, -10.5], [-2.5, 8], [2.5, 10.5], [0, -12.8], [0, 12.8]]) { ellipse(ctx, x, y, 1.2, 1.2); ctx.fill(); }
    ctx.fillStyle = '#46507a'; rrect(ctx, -4, -3.5, 8, 7, 3); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.2)'; rrect(ctx, -3, -2.6, 3, 2, 1); ctx.fill();
    ctx.restore();
  } else if (kind === 'pearls') {
    // A string of pearls round the back of the neck, with a little pink heart in the middle.
    const at = (y) => ({ x: -21 - 5 * (1 - (y / 22) ** 2), y });
    for (let i = 0; i <= 10; i++) {
      const p = at(-22 + i * 4.4);
      ctx.fillStyle = 'rgba(60,40,30,.16)'; ellipse(ctx, p.x + 0.8, p.y + 1, 2.6, 2.6); ctx.fill();
      ctx.fillStyle = '#fffaf5'; ellipse(ctx, p.x, p.y, 2.6, 2.6); ctx.fill();
      ctx.fillStyle = '#e8dce4'; ellipse(ctx, p.x + 0.7, p.y + 0.8, 1.6, 1.6); ctx.fill();
      ctx.fillStyle = '#ffffff'; ellipse(ctx, p.x - 0.8, p.y - 0.8, 0.8, 0.8); ctx.fill();
    }
    ctx.save(); ctx.translate(-30.5, 0); ctx.rotate(Math.PI / 2);
    heartPath(ctx, 0, 2.4, 5.5); ctx.fillStyle = wc.deep; ctx.fill();
    ctx.restore();
  } else if (kind === 'scarf') {
    // A knitted scarf wound round the neck, its two ends trailing back over the shoulders:
    // green with cream stripes for Jonny, pink with cream stripes for Ellis.
    const her = tag === '#ffc2d5', main = her ? wc.main : '#5e8a6a', stripe = her ? '#fff4ec' : '#f3ead9';
    for (const [s, ang] of [[-1, -0.32], [1, 0.12]]) {
      ctx.save(); ctx.translate(-30, s * 8); ctx.rotate(Math.PI + ang);
      ctx.fillStyle = 'rgba(60,40,30,.16)'; rrect(ctx, 1, -3.5, 26, 10, 3); ctx.fill();
      ctx.fillStyle = main; rrect(ctx, 0, -5, 26, 10, 3); ctx.fill();
      ctx.fillStyle = stripe; for (const x of [9, 16]) ctx.fillRect(x, -5, 3, 10);
      ctx.strokeStyle = main; ctx.lineWidth = 1.4;
      for (let y = -4; y <= 4; y += 2) { ctx.beginPath(); ctx.moveTo(26, y); ctx.lineTo(30, y); ctx.stroke(); }
      ctx.restore();
    }
    ctx.fillStyle = 'rgba(60,40,30,.16)'; rrect(ctx, -32, -22.5, 18, 47, 8); ctx.fill();
    ctx.save();
    rrect(ctx, -34, -24, 18, 48, 8); ctx.clip();
    ctx.fillStyle = main; ctx.fillRect(-34, -24, 18, 48);
    ctx.fillStyle = stripe; for (let y = -21; y < 24; y += 9) ctx.fillRect(-34, y, 18, 3.4);
    ctx.strokeStyle = 'rgba(0,0,0,.08)'; ctx.lineWidth = 1;
    for (let x = -31; x < -16; x += 3) { ctx.beginPath(); ctx.moveTo(x, -24); ctx.lineTo(x, 24); ctx.stroke(); }
    ctx.restore();
  } else if (kind === 'lei') {
    // A garland of flowers round the neck.
    const cols = leiColours(tag === '#ffc2d5', wc), at = (y) => ({ x: -21 - 7 * (1 - (y / 23) ** 2), y });
    ctx.fillStyle = '#8fcf72';
    for (let i = 0; i < 8; i++) { const p = at(-20 + i * 5.7); ellipse(ctx, p.x - 2, p.y + 2.8, 3, 1.5, 0.6); ctx.fill(); }
    for (let i = 0; i <= 8; i++) { const p = at(-23 + i * 5.75); leiFlower(p.x, p.y, 5.2, cols[i % 4]); }
  } else if (kind === 'lights') {
    // A string of Christmas lights round the back of the neck: a green wire with little bulbs in
    // soft colours (one in their own), each twinkling in its own time.
    const at = (y) => ({ x: -21 - 6 * (1 - (y / 23) ** 2), y }), tw = performance.now() / 1000;
    ctx.strokeStyle = 'rgba(60,40,30,.16)'; ctx.lineWidth = 2;
    ctx.beginPath(); for (let y = -23; y <= 23; y += 1) { const p = at(y); ctx.lineTo(p.x + 1, p.y + 1.2); } ctx.stroke();
    ctx.strokeStyle = '#4f7a52'; ctx.lineWidth = 1.4;
    ctx.beginPath(); for (let y = -23; y <= 23; y += 1) { const p = at(y); ctx.lineTo(p.x + Math.sin(y * 0.9) * 0.8, p.y); } ctx.stroke();
    lightBulbs(7, (i) => { const p = at(-20 + i * 6.7); return { x: p.x, y: p.y, a: Math.PI }; }, wc, tw);
  } else if (kind === 'swimring') {
    // Floating in a ring: it lies flat on the water round their middle, the body through the hole
    // and the head and back poking out either side, with a bright line where it meets the water.
    ctx.strokeStyle = 'rgba(255,255,255,.3)'; ctx.lineWidth = 16; ellipse(ctx, -27, 0, 35.5, 35.5); ctx.stroke();
    floatRing(-27, 0, 35.5, 11, tag === '#ffc2d5', wc);
  }
  ctx.restore();
};
// The same things in the picker, seen from the side, each sitting in the middle of its bubble.
const outfitIcon = (key, tag, t) => {
  const wc = wearColours(tag);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (key === 'yukata' || key === 'overalls' || key === 'varsity') {
    ctx.save(); ctx.scale(.46, .46);
    ctx.beginPath(); ctx.moveTo(-11, -37); ctx.quadraticCurveTo(0, -25, 11, -37);
    ctx.lineTo(30, -31); ctx.lineTo(45, -7); ctx.lineTo(30, 4); ctx.lineTo(25, -4);
    if (key === 'overalls') {
      ctx.lineTo(29, 37); ctx.lineTo(5, 37); ctx.lineTo(0, 23); ctx.lineTo(-5, 37); ctx.lineTo(-29, 37);
    } else { ctx.lineTo(29, 37); ctx.lineTo(-29, 37); }
    ctx.lineTo(-25, -4); ctx.lineTo(-30, 4); ctx.lineTo(-45, -7); ctx.lineTo(-30, -31); ctx.closePath();
    ctx.strokeStyle = '#5934494d'; ctx.lineWidth = 3; ctx.stroke(); ctx.clip();
    matchingFabric(key, tag === '#ffc2d5');
    ctx.restore(); return;
  }
  if (key === 'crown') { ctx.scale(1.05, 1.05); ctx.translate(6, 0); wornOnHead(key, tag); return; }
  if (UPRIGHT[key]) { const [s, y] = UPRIGHT[key]; ctx.translate(0, y); ctx.scale(s, s); hatItem(key, tag, t); return; }
  const her = tag === '#ffc2d5';
  if (key === 'souwester') {
    ctx.translate(0, 6);
    ctx.fillStyle = '#efbd2b';
    ctx.beginPath(); ctx.moveTo(-20, 6); ctx.quadraticCurveTo(-14, -2, 0, -1); ctx.quadraticCurveTo(14, -2, 18, 2); ctx.quadraticCurveTo(4, 4, -20, 6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd54a'; ctx.beginPath(); ctx.ellipse(0, 0, 12, 14, 0, Math.PI, TAU); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(190,140,20,.5)'; ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.moveTo(0, -14); ctx.quadraticCurveTo(-3, -7, -2, 0); ctx.stroke();
    ctx.fillStyle = wc.main; ellipse(ctx, 0, -14, 2.4, 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.5)'; ellipse(ctx, -6, -8, 2, 4, 0.4); ctx.fill();
    return;
  }
  if (key === 'umbrella') {
    ctx.translate(0, 2);
    ctx.strokeStyle = '#6b5a4e'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(0, 13); ctx.quadraticCurveTo(0, 17, 4, 17); ctx.quadraticCurveTo(7, 17, 7, 14); ctx.stroke();
    const xs = [-19, -9.5, 0, 9.5, 19];
    for (let i = 0; i < 4; i++) {
      ctx.beginPath(); ctx.moveTo(0, -16); ctx.lineTo(xs[i], -3); ctx.quadraticCurveTo((xs[i] + xs[i + 1]) / 2, -7, xs[i + 1], -3); ctx.closePath();
      ctx.fillStyle = her ? (i % 2 ? '#fff6ef' : '#ffe3ea') : (i % 2 ? '#f4efe6' : '#46608f'); ctx.fill();
    }
    if (her) { ctx.fillStyle = wc.main; for (const [x, y] of [[-12, -7], [-4, -10], [5, -8], [13, -6], [0, -5]]) { ellipse(ctx, x, y, 1.5, 1.5); ctx.fill(); } }
    ctx.fillStyle = her ? wc.deep : wc.main; ellipse(ctx, 0, -17, 2, 2); ctx.fill();
    return;
  }
  if (key === 'earmuffs') {
    ctx.translate(0, 3);
    ctx.strokeStyle = wc.deep; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.arc(0, 2, 13, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
    const m = MUFFS[her ? 'Ellis' : 'Jonny'];
    for (const s of [-1, 1]) fluff(s * 13, 4, 7.5, m.fill, m.under);
    return;
  }
  if (key === 'mortarboard') {
    ctx.translate(0, 2);
    ctx.fillStyle = '#2f2b36'; rrect(ctx, -10, -4, 20, 11, 3); ctx.fill();
    ctx.fillStyle = '#383341'; ctx.beginPath(); ctx.moveTo(-20, -6); ctx.lineTo(0, -14); ctx.lineTo(20, -6); ctx.lineTo(0, 2); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#524b5f'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.strokeStyle = wc.main; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(13, -3); ctx.lineTo(13, 8); ctx.stroke();
    ctx.fillStyle = wc.main; ellipse(ctx, 0, -6, 2.2, 1.5); ctx.fill(); rrect(ctx, 11, 7, 4, 7, 2); ctx.fill();
    return;
  }
  if (key === 'gradgown') {
    // The graduation gown from the front: black, with wide sleeves and a sash in their colour.
    const gown = () => {
      ctx.beginPath(); ctx.moveTo(-7, -17); ctx.lineTo(7, -17); ctx.lineTo(18, -9); ctx.lineTo(21, 8); ctx.lineTo(13.5, 9.5); ctx.lineTo(12, 1);
      ctx.lineTo(14, 18); ctx.lineTo(-14, 18); ctx.lineTo(-12, 1); ctx.lineTo(-13.5, 9.5); ctx.lineTo(-21, 8); ctx.lineTo(-18, -9); ctx.closePath();
    };
    ctx.fillStyle = 'rgba(60,40,30,.14)'; ctx.save(); ctx.translate(1, 1.5); gown(); ctx.fill(); ctx.restore();
    ctx.fillStyle = GRAD.gown; gown(); ctx.fill();
    ctx.save(); gown(); ctx.clip();
    ctx.strokeStyle = 'rgba(255,255,255,.1)'; ctx.lineWidth = 1.2;
    for (const x of [-9, 9]) { ctx.beginPath(); ctx.moveTo(x * 0.8, 0); ctx.lineTo(x, 18); ctx.stroke(); }
    ctx.fillStyle = 'rgba(255,255,255,.1)'; ellipse(ctx, -12, -8, 4, 2.5, -0.5); ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#fffaf2'; ctx.beginPath(); ctx.moveTo(-4, -17); ctx.lineTo(0, -10); ctx.lineTo(4, -17); ctx.closePath(); ctx.fill();
    for (const sx of [-1, 1]) {
      ctx.fillStyle = wc.main;
      ctx.beginPath(); ctx.moveTo(sx * 4, -17); ctx.lineTo(sx * 8, -17); ctx.lineTo(sx * 7.5, 15); ctx.lineTo(sx * 3, 15); ctx.lineTo(sx * 0.6, -10); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#f2c94c'; ctx.fillRect(Math.min(sx * 3, sx * 7.5), 11, 4.5, 1.8);
    }
    return;
  }
  if (key === 'bobble') {
    // A pink knitted hat with cream stripes, a deeper pink ribbed brim and a big cream pom-pom.
    ctx.translate(0, 8);
    ctx.fillStyle = wc.main;
    ctx.beginPath(); ctx.ellipse(0, -2, 15, 16, 0, Math.PI, TAU); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff4ec'; for (const y of [-9, -13.5]) { ctx.save(); ctx.beginPath(); ctx.ellipse(0, -2, 15, 16, 0, Math.PI, TAU); ctx.clip(); ctx.fillRect(-16, y, 32, 2.4); ctx.restore(); }
    ctx.fillStyle = wc.deep; rrect(ctx, -16, -6, 32, 8, 4); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 1.2;
    for (let x = -13; x <= 13; x += 3.25) { ctx.beginPath(); ctx.moveTo(x, -5); ctx.lineTo(x, 1); ctx.stroke(); }
    fluff(0, -20, 7.5, '#fffaf5', wc.deep);
    return;
  }
  if (key === 'specs') {
    const frame = her ? '#d9577f' : '#3a2620';
    ctx.strokeStyle = frame; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(-3.5, -1); ctx.quadraticCurveTo(0, -4, 3.5, -1); ctx.stroke();
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 16.5, -2); ctx.lineTo(s * 20, -4.5); ctx.stroke(); }
    for (const s of [-1, 1]) {
      ctx.fillStyle = 'rgba(200,225,245,.45)'; ellipse(ctx, s * 10, 0.5, 6.8, 6.8); ctx.fill();
      ctx.lineWidth = 2.8; ctx.strokeStyle = frame; ellipse(ctx, s * 10, 0.5, 6.8, 6.8); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.arc(s * 10, 0.5, 4.2, 3.6, 4.4); ctx.stroke();
    }
    return;
  }
  if (key === 'snorkel') {
    const sn = SNORKEL[her ? 'Ellis' : 'Jonny'];
    ctx.strokeStyle = sn.main; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-20, 1); ctx.lineTo(16, 1); ctx.stroke();
    const g = ctx.createLinearGradient(-15, 0, 15, 0);
    g.addColorStop(0, 'rgba(170,230,242,.95)'); g.addColorStop(1, 'rgba(120,200,225,.95)');
    ctx.fillStyle = g; rrect(ctx, -15, -7, 30, 15, 7); ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = sn.main; rrect(ctx, -15, -7, 30, 15, 7); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(-10, -3); ctx.lineTo(-3, -4); ctx.stroke();
    ctx.strokeStyle = sn.main; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(16, 2); ctx.quadraticCurveTo(21, 0, 20, -10); ctx.lineTo(20, -17); ctx.stroke();
    ctx.fillStyle = sn.tip; rrect(ctx, 17.5, -21, 5, 5, 2); ctx.fill();
    ctx.fillStyle = her ? wc.deep : wc.main; ellipse(ctx, 0, 5, 1.5, 1.5); ctx.fill();
    return;
  }
  if (key === 'trunks') {
    // Jonny's board shorts from the front: short and wide in the leg, sea-green with sunny side
    // stripes, white hibiscus and a lace-up tie in his colour.
    const sh = () => { ctx.beginPath(); ctx.moveTo(-14, -9); ctx.lineTo(14, -9); ctx.lineTo(17.5, 7); ctx.lineTo(3, 8.5); ctx.lineTo(0, 1); ctx.lineTo(-3, 8.5); ctx.lineTo(-17.5, 7); ctx.closePath(); };
    ctx.fillStyle = 'rgba(60,40,30,.13)'; ctx.save(); ctx.translate(1, 1.5); sh(); ctx.fill(); ctx.restore();
    ctx.fillStyle = SWIM.Jonny.main; sh(); ctx.fill();
    ctx.save(); sh(); ctx.clip();
    ctx.fillStyle = SWIM.Jonny.side;
    for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sx * 12, -9); ctx.lineTo(sx * 15, -9); ctx.lineTo(sx * 18.5, 8); ctx.lineTo(sx * 15, 8); ctx.closePath(); ctx.fill(); }
    for (const [x, y] of [[-7, -2], [7.5, 2.5], [-9, 5.5]]) hibiscus(x, y, 3.4);
    ctx.restore();
    ctx.fillStyle = SWIM.Jonny.deep; rrect(ctx, -14.5, -12, 29, 4.5, 2); ctx.fill();
    ctx.strokeStyle = wc.main; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(-1.5, -8); ctx.lineTo(1.5, -5); ctx.moveTo(1.5, -8); ctx.lineTo(-1.5, -5); ctx.stroke();
    for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(0, -9.5); ctx.quadraticCurveTo(sx * 3, -6.5, sx * 2.5, -2.5); ctx.stroke(); }
    return;
  }
  if (key === 'swimsuit') {
    // Ellis's bikini from the front: a coral halter top and bottoms with white polka dots, a frill
    // along the bottoms and little bows in her colour.
    const top = (sx) => { ctx.beginPath(); ctx.moveTo(sx * 1, -4); ctx.quadraticCurveTo(sx * 2, -12, sx * 7, -14); ctx.quadraticCurveTo(sx * 12, -9, sx * 13, -4); ctx.closePath(); };
    const bot = () => { ctx.beginPath(); ctx.moveTo(-12, 3); ctx.lineTo(12, 3); ctx.quadraticCurveTo(9, 8, 3, 15); ctx.lineTo(-3, 15); ctx.quadraticCurveTo(-9, 8, -12, 3); ctx.closePath(); };
    ctx.strokeStyle = SWIM.Ellis.deep; ctx.lineWidth = 1.2;
    for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sx * 7, -14); ctx.lineTo(sx * 2.5, -19); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(-13, -4); ctx.lineTo(13, -4); ctx.stroke();
    for (const shape of [() => top(-1), () => top(1), bot]) {
      ctx.fillStyle = 'rgba(60,40,30,.13)'; ctx.save(); ctx.translate(1, 1.5); shape(); ctx.fill(); ctx.restore();
      ctx.fillStyle = SWIM.Ellis.main; shape(); ctx.fill();
      ctx.save(); shape(); ctx.clip(); ctx.fillStyle = 'rgba(255,255,255,.92)';
      for (let y = -15, r = 0; y <= 16; y += 4.2, r++) for (let x = -13 + (r % 2) * 2.2; x <= 13; x += 4.4) { ellipse(ctx, x, y, 1.05, 1.05); ctx.fill(); }
      ctx.restore();
    }
    ctx.fillStyle = SWIM.Ellis.deep; for (let x = -10.5; x <= 10.6; x += 3) { ellipse(ctx, x, 3.2, 1.4, 1.4); ctx.fill(); }
    ctx.fillStyle = wc.main; for (const sx of [-1, 1]) { ellipse(ctx, sx * 2.3, -3.5, 2.4, 1.7, sx * -0.3); ctx.fill(); }
    ctx.fillStyle = wc.deep; ellipse(ctx, 0, -3.5, 1.1, 1.1); ctx.fill();
    return;
  }
  if (key === 'goggles') {
    ctx.strokeStyle = her ? '#c4b0f7' : '#3a3544'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-20, 1); ctx.lineTo(20, 1); ctx.stroke();
    const g = ctx.createLinearGradient(-15, 0, 15, 0);
    if (her) { g.addColorStop(0, '#ffc0d8'); g.addColorStop(0.5, '#d9b3ff'); g.addColorStop(1, '#a58bf0'); }
    else { g.addColorStop(0, '#ffb347'); g.addColorStop(0.5, '#ff7a6b'); g.addColorStop(1, '#8e6ad8'); }
    ctx.fillStyle = g; rrect(ctx, -15, -7, 30, 15, 7); ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = her ? '#fff' : '#2e2836'; rrect(ctx, -15, -7, 30, 15, 7); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(-10, -3); ctx.lineTo(-3, -4); ctx.stroke();
    return;
  }
  if (key === 'stars') {
    for (const [x, y, r, col] of [[-4, 1, 10, '#ffd84d'], [10, -9, 6, wc.main], [9.5, 10, 4.8, '#a9d4ff']]) {
      ctx.fillStyle = 'rgba(60,40,30,.12)'; starPath(x + 1, y + 1.4, r); ctx.fill();
      ctx.fillStyle = col; starPath(x, y, r); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 1.2; starPath(x, y, r); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,.7)'; ellipse(ctx, -6.5, -2.5, 2, 1.4, -0.5); ctx.fill();
    ctx.fillStyle = wc.deep; for (const [x, y] of [[-15, -10], [16, 1], [-13, 12]]) { ellipse(ctx, x, y, 1.1, 1.1); ctx.fill(); }
    return;
  }
  if (key === 'pjs' && !her) {
    ctx.fillStyle = '#8e9be0';
    ctx.beginPath(); ctx.moveTo(-12, -14); ctx.lineTo(12, -14); ctx.lineTo(14, 19); ctx.lineTo(3.5, 19); ctx.lineTo(0, 0); ctx.lineTo(-3.5, 19); ctx.lineTo(-14, 19); ctx.closePath(); ctx.fill();
    ctx.save(); ctx.clip(); ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1.8;
    for (let x = -12; x <= 12; x += 5) { ctx.beginPath(); ctx.moveTo(x, -14); ctx.lineTo(x * 1.1, 19); ctx.stroke(); }
    ctx.restore();
    moon(-7, 8, 2.6, '#ffe08a', '#8e9be0'); moon(7, 2, 2.6, '#ffe08a', '#8e9be0');
    ctx.fillStyle = '#6f7bc4'; rrect(ctx, -12.5, -17, 25, 5, 2); ctx.fill();
    ctx.strokeStyle = '#fffaf2'; ctx.lineWidth = 1.2;
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(0, -13); ctx.quadraticCurveTo(s * 3, -8, s * 2, -5); ctx.stroke(); }
    return;
  }
  if (key === 'pjs') {
    ctx.fillStyle = '#ff9fc2';
    ctx.beginPath(); ctx.moveTo(-11, 5); ctx.lineTo(11, 5); ctx.lineTo(12.5, 18); ctx.lineTo(2.5, 18); ctx.lineTo(0, 12); ctx.lineTo(-2.5, 18); ctx.lineTo(-12.5, 18); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.9)'; heartPath(ctx, -6, 12, 4); ctx.fill(); heartPath(ctx, 6, 12, 4); ctx.fill();
    ctx.fillStyle = '#ffc4da';
    ctx.beginPath(); ctx.moveTo(-8, -18); ctx.lineTo(8, -18); ctx.lineTo(18, -11); ctx.lineTo(14, -4); ctx.lineTo(10, -7); ctx.lineTo(10, 5); ctx.lineTo(-10, 5); ctx.lineTo(-10, -7); ctx.lineTo(-14, -4); ctx.lineTo(-18, -11); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.9)';
    for (const [x, y] of [[-6, -12], [5, -13], [-4, -3], [6, -4], [-13, -10], [13, -10]]) { ellipse(ctx, x, y, 1.3, 1.3); ctx.fill(); }
    ctx.fillStyle = '#fff'; for (const y of [-12, -6, 0]) { ellipse(ctx, 0, y, 1.6, 1.6); ctx.fill(); }
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-5, -18); ctx.lineTo(0, -13); ctx.lineTo(5, -18); ctx.closePath(); ctx.fill();
    return;
  }
  if (key === 'tux') {
    ctx.fillStyle = '#2b2733';
    ctx.beginPath(); ctx.moveTo(-9, -18); ctx.lineTo(9, -18); ctx.lineTo(16, -12); ctx.lineTo(16, 18); ctx.lineTo(-16, 18); ctx.lineTo(-16, -12); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fffaf5'; ctx.beginPath(); ctx.moveTo(-6, -18); ctx.lineTo(0, 4); ctx.lineTo(6, -18); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#4a4555';
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 6, -18); ctx.lineTo(0, 4); ctx.lineTo(s * 9, -6); ctx.lineTo(s * 9, -18); ctx.closePath(); ctx.fill(); }
    ctx.fillStyle = wc.main; ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(-5, -17); ctx.lineTo(-5, -11); ctx.closePath(); ctx.moveTo(0, -14); ctx.lineTo(5, -17); ctx.lineTo(5, -11); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#6a6475'; for (const y of [8, 13]) { ellipse(ctx, 0, y, 1.4, 1.4); ctx.fill(); }
    buttonRose(-10, -5, 2.8, wc);
    return;
  }
  if (key === 'gown') {
    // The wedding dress from the front: a sheer veil behind, a sweetheart bodice with pearls, a
    // satin sash and bow in her colour, and a full skirt with soft folds and a scalloped lace hem.
    ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.strokeStyle = 'rgba(214,190,204,.75)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(-4, -20); ctx.bezierCurveTo(-15, -15, -21, 3, -20, 16); ctx.lineTo(20, 16); ctx.bezierCurveTo(21, 3, 15, -15, 4, -20); ctx.closePath(); ctx.fill(); ctx.stroke();
    const skirt = () => {
      ctx.beginPath(); ctx.moveTo(-6, -4); ctx.bezierCurveTo(-11, 2, -18, 9, -19.5, 17);
      for (let x = -19.5; x < 19.4; x += 3.9) ctx.quadraticCurveTo(x + 1.95, 20.5, x + 3.9, 17);
      ctx.bezierCurveTo(18, 9, 11, 2, 6, -4); ctx.closePath();
    };
    ctx.fillStyle = 'rgba(60,40,50,.12)'; ctx.save(); ctx.translate(1, 1.5); skirt(); ctx.fill(); ctx.restore();
    const g = ctx.createLinearGradient(0, -4, 0, 20);
    g.addColorStop(0, '#fffefc'); g.addColorStop(1, '#f1e3ea');
    ctx.fillStyle = g; skirt(); ctx.fill();
    ctx.save(); skirt(); ctx.clip();
    for (const x of [-13, -6.5, 0, 6.5, 13]) {
      ctx.strokeStyle = 'rgba(214,190,204,.5)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(x * 0.25, -2); ctx.quadraticCurveTo(x * 0.6, 8, x, 19); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(x * 0.25 - 1, -2); ctx.quadraticCurveTo(x * 0.6 - 1.2, 8, x - 1.2, 19); ctx.stroke();
    }
    ctx.restore();
    ctx.fillStyle = 'rgba(226,196,212,.9)'; for (let x = -16.5; x <= 16.5; x += 3.3) { ellipse(ctx, x, 15.2, 0.75, 0.75); ctx.fill(); }
    ctx.fillStyle = '#fffdfb'; ctx.strokeStyle = 'rgba(214,190,204,.8)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(-6, -4); ctx.lineTo(-6.3, -12.5); ctx.quadraticCurveTo(-6, -16.5, -3, -16.2); ctx.quadraticCurveTo(-0.6, -16, 0, -13.6);
    ctx.quadraticCurveTo(0.6, -16, 3, -16.2); ctx.quadraticCurveTo(6, -16.5, 6.3, -12.5); ctx.lineTo(6, -4); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e8dce4'; for (const y of [-11, -8.5]) { ellipse(ctx, 0, y, 0.9, 0.9); ctx.fill(); }
    ctx.fillStyle = wc.main; rrect(ctx, -6.8, -5.6, 13.6, 3, 1.2); ctx.fill();
    ctx.fillStyle = wc.deep;
    for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sx * 0.5, -3.5); ctx.lineTo(sx * 3.5, 4); ctx.lineTo(sx * 1.8, 3.2); ctx.lineTo(sx * 0.8, 4.4); ctx.closePath(); ctx.fill(); }
    ctx.fillStyle = wc.main; for (const sx of [-1, 1]) { ellipse(ctx, sx * 3.4, -4.4, 3.2, 2.2, sx * -0.35); ctx.fill(); }
    ctx.fillStyle = wc.deep; ellipse(ctx, 0, -4.2, 1.5, 1.6); ctx.fill();
    return;
  }
  if (key === 'scarf') {
    const main = her ? wc.main : '#5e8a6a', stripe = her ? '#fff4ec' : '#f3ead9';
    ctx.fillStyle = main; rrect(ctx, -16, -12, 32, 10, 5); ctx.fill();
    ctx.save(); ctx.translate(6, -4); ctx.rotate(0.12);
    ctx.fillStyle = main; rrect(ctx, -5, 0, 10, 20, 2.5); ctx.fill();
    ctx.fillStyle = stripe; ctx.fillRect(-5, 6, 10, 2.8); ctx.fillRect(-5, 11.5, 10, 2.8);
    ctx.strokeStyle = main; ctx.lineWidth = 1.3; for (let x = -4; x <= 4; x += 2) { ctx.beginPath(); ctx.moveTo(x, 20); ctx.lineTo(x, 23.5); ctx.stroke(); }
    ctx.restore();
    ctx.fillStyle = stripe; for (const x of [-11, -3]) ctx.fillRect(x, -12, 3, 10);
    ctx.fillStyle = 'rgba(0,0,0,.08)'; rrect(ctx, -16, -5, 32, 3, 1.5); ctx.fill();
    return;
  }
  if (key === 'lei') {
    const cols = leiColours(her, wc);
    ctx.fillStyle = '#8fcf72'; for (let i = 0; i < 10; i++) { const a = ((i + 0.5) / 10) * TAU; ellipse(ctx, Math.cos(a) * 14.5, Math.sin(a) * 14.5, 3, 1.5, a + 1.2); ctx.fill(); }
    for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; leiFlower(Math.cos(a) * 14, Math.sin(a) * 14, 5, cols[i % 4]); }
    return;
  }
  if (key === 'swimring') { floatRing(0, 0, 12.5, 9, her, wc); return; }
  if (key === 'lights') {
    // The string of lights hanging in a loop, the bulbs pointing down off the wire.
    const at = (k) => { const a = Math.PI * (0.1 + k * 0.8); return { x: Math.cos(a) * 16, y: -8 + Math.sin(a) * 14, a }; };
    ctx.strokeStyle = '#4f7a52'; ctx.lineWidth = 1.5;
    ctx.beginPath(); for (let k = 0; k <= 1.0001; k += 0.05) { const p = at(k); ctx.lineTo(p.x, p.y); } ctx.stroke();
    lightBulbs(6, (i) => at((i + 0.5) / 6), wc, t);
    return;
  }
  if (key === 'sleepmask') {
    const m = SLEEPMASK[her ? 'Ellis' : 'Jonny'];
    ctx.strokeStyle = m.strap; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(-20, -2); ctx.lineTo(20, -2); ctx.stroke();
    const shape = (dx, dy) => {
      ctx.beginPath();
      for (const s of [-1, 1]) ctx.ellipse(s * 9 + dx, dy, 10, 8, 0, 0, TAU);
      ctx.rect(-6 + dx, -5 + dy, 12, 9);
    };
    ctx.fillStyle = 'rgba(60,40,30,.14)'; shape(1, 1.5); ctx.fill();
    ctx.fillStyle = m.main; shape(0, 0); ctx.fill();
    ctx.strokeStyle = m.edge; ctx.lineWidth = 1.1;
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * 9, 0, 8.6, 6.6, 0, s > 0 ? -2.3 : 0.84, s > 0 ? 2.3 : 5.44); ctx.stroke(); }
    ctx.strokeStyle = m.stitch; ctx.lineWidth = 1.4;
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(s * 9 - 4.5, -0.5); ctx.quadraticCurveTo(s * 9, 3.5, s * 9 + 4.5, -0.5); ctx.stroke();
      ctx.lineWidth = 1;
      for (const [x0, y0, x1, y1] of [[-3, 1.3, -4.5, 3.8], [0, 1.9, 0, 4.6], [3, 1.3, 4.5, 3.8]]) { ctx.beginPath(); ctx.moveTo(s * 9 + x0, y0); ctx.lineTo(s * 9 + x1, y1); ctx.stroke(); }
      ctx.lineWidth = 1.4;
    }
    ctx.fillStyle = 'rgba(255,255,255,.3)'; ellipse(ctx, -12, -4, 2.6, 1.3, -0.2); ctx.fill();
    if (her) { heartPath(ctx, 0, -1, 3.6); ctx.fillStyle = wc.deep; ctx.fill(); }
    else moon(0, -2, 2.4, '#ffe08a', m.main);
    return;
  }
  if (key === 'jumper') {
    // A Christmas jumper: a knitted band with a zigzag across it, a snowflake and little dots.
    const j = JUMPER[her ? 'Ellis' : 'Jonny'];
    const body = () => {
      ctx.beginPath(); ctx.moveTo(-7, -17); ctx.lineTo(7, -17); ctx.lineTo(17, -11); ctx.lineTo(20, 9); ctx.lineTo(14, 10.5); ctx.lineTo(11, -2);
      ctx.lineTo(11, 17); ctx.lineTo(-11, 17); ctx.lineTo(-11, -2); ctx.lineTo(-14, 10.5); ctx.lineTo(-20, 9); ctx.lineTo(-17, -11); ctx.closePath();
    };
    ctx.fillStyle = 'rgba(60,40,30,.12)'; ctx.save(); ctx.translate(1, 1.5); body(); ctx.fill(); ctx.restore();
    ctx.fillStyle = j.main; body(); ctx.fill();
    ctx.save(); body(); ctx.clip();
    ctx.fillStyle = j.band; ctx.fillRect(-21, 1, 42, 7);
    ctx.strokeStyle = j.zig; ctx.lineWidth = 1.5;
    ctx.beginPath(); for (let x = -21, k = 0; x <= 21; x += 3, k++) ctx.lineTo(x, k % 2 ? 2.8 : 6.2); ctx.stroke();
    ctx.fillStyle = 'rgba(0,0,0,.13)'; ctx.fillRect(-12, 14, 24, 3.5); ctx.fillRect(-21, 7.5, 7.5, 4); ctx.fillRect(13.5, 7.5, 7.5, 4);
    ctx.fillStyle = 'rgba(255,255,255,.14)'; ellipse(ctx, -5, -10, 4, 2.5, -0.3); ctx.fill();
    ctx.restore();
    ctx.fillStyle = 'rgba(0,0,0,.14)'; ctx.beginPath(); ctx.ellipse(0, -17, 5.5, 2.6, 0, 0, Math.PI); ctx.fill();
    ctx.strokeStyle = j.flake; ctx.lineWidth = 1.3; snowflake(0, -8.5, 4);
    ctx.fillStyle = wc.main; for (const [x, y] of [[-6, 11.5], [6, 11.5], [-13.5, -6], [13.5, -6]]) { ellipse(ctx, x, y, 1.3, 1.3); ctx.fill(); }
    return;
  }
  if (key === 'lunartop') {
    // Jonny's Lunar New Year top: red with a gold stand-up collar, gold knot buttons down the front,
    // gold cuffs and hem, and little plum blossoms.
    const L = LUNAR_TOP;
    const body = () => {
      ctx.beginPath(); ctx.moveTo(-7, -17); ctx.lineTo(7, -17); ctx.lineTo(17, -11); ctx.lineTo(20, 9); ctx.lineTo(14, 10.5); ctx.lineTo(11, -2);
      ctx.lineTo(11, 17); ctx.lineTo(-11, 17); ctx.lineTo(-11, -2); ctx.lineTo(-14, 10.5); ctx.lineTo(-20, 9); ctx.lineTo(-17, -11); ctx.closePath();
    };
    ctx.fillStyle = 'rgba(60,40,30,.12)'; ctx.save(); ctx.translate(1, 1.5); body(); ctx.fill(); ctx.restore();
    ctx.fillStyle = L.main; body(); ctx.fill();
    ctx.save(); body(); ctx.clip();
    ctx.fillStyle = L.gold; ctx.fillRect(-12, 14, 24, 3.5); ctx.fillRect(-21, 7.5, 7.5, 4); ctx.fillRect(13.5, 7.5, 7.5, 4);
    plumBlossom(-6, 4, 3, L.bloom, L.gold); plumBlossom(14, -6, 2.6, L.bloom, L.gold); plumBlossom(-13, -7, 2.4, L.bloom, L.gold);
    ctx.fillStyle = 'rgba(255,255,255,.16)'; ellipse(ctx, -5, -10, 4, 2.5, -0.3); ctx.fill();
    ctx.strokeStyle = L.deep; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, -15); ctx.lineTo(0, 14); ctx.stroke();
    ctx.restore();
    ctx.fillStyle = L.gold; rrect(ctx, -6.5, -19.5, 13, 4.2, 2); ctx.fill();
    ctx.lineCap = 'round';
    for (const y of [-9, -2.5, 4]) {
      ctx.strokeStyle = L.gold; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(-3.6, y); ctx.lineTo(3.6, y); ctx.stroke();
      ctx.fillStyle = L.gold; ellipse(ctx, 0, y, 1.5, 1.5); ctx.fill();
    }
    return;
  }
  if (key === 'qipao') {
    // Ellis's qipao, matching Jonny's top: red, fitted, with little cap sleeves, a gold stand-up
    // collar, the curved gold opening across the front closed with gold knots, a slit at the hem, and
    // gold blossoms.
    const Q = QIPAO;
    const dress = () => {
      ctx.beginPath(); ctx.moveTo(-5, -17); ctx.lineTo(5, -17); ctx.lineTo(12, -14); ctx.quadraticCurveTo(15.5, -11, 14, -7); ctx.lineTo(8.6, -6.5);
      ctx.quadraticCurveTo(6.4, 0, 8, 4); ctx.lineTo(10, 19); ctx.lineTo(-10, 19); ctx.lineTo(-8, 4); ctx.quadraticCurveTo(-6.4, 0, -8.6, -6.5);
      ctx.lineTo(-14, -7); ctx.quadraticCurveTo(-15.5, -11, -12, -14); ctx.closePath();
    };
    ctx.fillStyle = 'rgba(60,40,30,.12)'; ctx.save(); ctx.translate(1, 1.5); dress(); ctx.fill(); ctx.restore();
    ctx.fillStyle = Q.main; dress(); ctx.fill();
    ctx.save(); dress(); ctx.clip();
    plumBlossom(-3.5, 3, 3.6, Q.bloom, Q.mid); plumBlossom(4.5, 12, 3.2, Q.bloom, Q.mid); plumBlossom(-9.5, -11, 2.6, Q.bloom, Q.mid);
    ctx.fillStyle = Q.gold; for (const [x, y] of [[3, -1], [-6, 9], [6, 16], [-1, -7]]) { ellipse(ctx, x, y, 0.7, 0.7); ctx.fill(); }
    ctx.fillStyle = 'rgba(255,255,255,.2)'; ellipse(ctx, -4, -9, 3.5, 2.2, -0.3); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = Q.deep; ctx.lineWidth = 1.3; dress(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(7.2, 19); ctx.lineTo(6.4, 12.5); ctx.stroke();
    ctx.strokeStyle = Q.trim; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(0, -15.5); ctx.quadraticCurveTo(2, -9.5, 9, -8.5); ctx.stroke();
    // Two round knot buttons on the opening (frog loops are too fine to read this small).
    for (const u of [0.38, 0.8]) {
      const x = 2 * (1 - u) * u * 2 + u * u * 9, y = (1 - u) ** 2 * -15.5 + 2 * (1 - u) * u * -9.5 + u * u * -8.5;
      ctx.fillStyle = Q.deep; ellipse(ctx, x + 0.3, y + 0.4, 1.5, 1.5); ctx.fill();
      ctx.fillStyle = Q.knot; ellipse(ctx, x, y, 1.5, 1.5); ctx.fill();
    }
    ctx.fillStyle = Q.trim; rrect(ctx, -5, -19.8, 10, 4, 2); ctx.fill();
    ctx.strokeStyle = Q.deep; ctx.lineWidth = 1; rrect(ctx, -5, -19.8, 10, 4, 2); ctx.stroke();
    return;
  }
  if (key === 'luckycap') {
    // Jonny's cap from the front: a red silk dome in panels on a gold band, a red knot on top and a
    // gold coin at the front.
    ctx.translate(0, 6);
    ctx.fillStyle = 'rgba(60,40,30,.12)'; ctx.beginPath(); ctx.ellipse(1, 1.5, 16, 15, 0, Math.PI, TAU); ctx.closePath(); ctx.fill();
    ctx.fillStyle = LUNAR_TOP.main; ctx.beginPath(); ctx.ellipse(0, 0, 16, 15, 0, Math.PI, TAU); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = LUNAR_TOP.deep; ctx.lineWidth = 1;
    for (const x of [-9, 0, 9]) { ctx.beginPath(); ctx.moveTo(0, -15); ctx.quadraticCurveTo(x * 1.1, -8, x * 1.25, 0); ctx.stroke(); }
    ctx.fillStyle = 'rgba(255,255,255,.25)'; ellipse(ctx, -6, -9, 4, 2.4, -0.5); ctx.fill();
    ctx.fillStyle = LUNAR_TOP.gold; rrect(ctx, -16.5, -3.5, 33, 5, 2.5); ctx.fill();
    ctx.fillStyle = LUNAR_TOP.gold; ellipse(ctx, 0, -7.5, 3, 3); ctx.fill();
    ctx.fillStyle = LUNAR_TOP.deep; rrect(ctx, -0.9, -8.4, 1.8, 1.8, 0.4); ctx.fill();
    ctx.fillStyle = '#c8414c'; ellipse(ctx, 0, -18, 3.8, 3.8); ctx.fill();
    ctx.strokeStyle = '#e8737c'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.arc(0, -18, 2.1, 0.4, 4.4); ctx.stroke();
    return;
  }
  if (key === 'buns') {
    // Ellis's buns from the front, on the top of a little capybara head: two red silk bun covers with
    // gold ribbons, gold tassels hanging down at the sides and a plum blossom.
    ctx.translate(0, 3);
    ctx.fillStyle = '#b98a5e'; ctx.beginPath(); ctx.ellipse(0, 14, 17, 15, 0, Math.PI, TAU); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#a8794f'; ellipse(ctx, -14, 2, 3.4, 4.2, -0.5); ctx.fill(); ellipse(ctx, 14, 2, 3.4, 4.2, 0.5); ctx.fill();
    // Her eyes and rosy cheeks peeking out under the buns.
    for (const s of [-1, 1]) {
      ctx.fillStyle = '#2e1d12'; ellipse(ctx, s * 6, 9.5, 1.5, 1.6); ctx.fill();
      ctx.fillStyle = '#fff'; ellipse(ctx, s * 6 + 0.5, 9, 0.5, 0.5); ctx.fill();
      ctx.fillStyle = 'rgba(255,140,170,.75)'; ellipse(ctx, s * 10.5, 12, 2.4, 1.5); ctx.fill();
    }
    for (const s of [-1, 1]) {
      const x = s * 9.5;
      ctx.strokeStyle = LUNAR_TOP.gold; ctx.lineWidth = 1.4;
      for (const d of [0, 2]) { ctx.beginPath(); ctx.moveTo(x + s * 6, -3); ctx.quadraticCurveTo(x + s * (8.6 + d), 1.5, x + s * (8.6 + d), 7); ctx.stroke(); }
      ctx.fillStyle = LUNAR_TOP.gold; ellipse(ctx, x + s * 9.6, 8, 1.8, 1.8); ctx.fill();
      ctx.fillStyle = 'rgba(60,40,30,.14)'; ellipse(ctx, x + 1, -4, 8, 8); ctx.fill();
      ctx.fillStyle = LUNAR_TOP.main; ellipse(ctx, x, -5.5, 8, 8); ctx.fill();
      // The coil of the bun, curving round it, and a gold band where it sits on the head.
      ctx.strokeStyle = 'rgba(140,28,44,.42)'; ctx.lineWidth = 1.1; ctx.lineCap = 'round';
      for (const [w, h] of [[5.6, 6.2], [3, 3.4]]) { ctx.beginPath(); ctx.ellipse(x + 0.4, -6.2, w, h, 0, Math.PI * 1.05, Math.PI * 2.25); ctx.stroke(); }
      ctx.strokeStyle = LUNAR_TOP.gold; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 7.6, -3); ctx.quadraticCurveTo(x, -0.5, x + 7.6, -3); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.3)'; ellipse(ctx, x - 3, -9.5, 2.6, 1.7, -0.5); ctx.fill();
    }
    plumBlossom(14, -12, 4.6, '#fff6f1', LUNAR_TOP.gold);
    return;
  }
  if (key === 'nonla') {
    // The conical hat from the side: a wide, shallow cone with its rings, a band in their colour and
    // the ribbon that ties under the chin.
    ctx.translate(0, 5);
    const cone = () => { ctx.beginPath(); ctx.moveTo(-22, 3); ctx.lineTo(0, -17); ctx.lineTo(22, 3); ctx.quadraticCurveTo(0, 8, -22, 3); ctx.closePath(); };
    ctx.strokeStyle = wc.main; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(-12, 5); ctx.quadraticCurveTo(0, 21, 12, 5); ctx.stroke();
    ctx.fillStyle = 'rgba(60,40,30,.12)'; ctx.save(); ctx.translate(1, 1.5); cone(); ctx.fill(); ctx.restore();
    ctx.fillStyle = '#ead29a'; cone(); ctx.fill();
    ctx.save(); cone(); ctx.clip();
    ctx.fillStyle = '#f6e3b4'; ctx.beginPath(); ctx.moveTo(0, -17); ctx.lineTo(-22, 3); ctx.lineTo(-5, 6); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(176,138,72,.45)'; ctx.lineWidth = 0.9;
    for (const y of [-11, -5, 1]) { ctx.beginPath(); ctx.moveTo(-24, y + 2); ctx.quadraticCurveTo(0, y + 5.5, 24, y + 2); ctx.stroke(); }
    ctx.fillStyle = wc.main; ctx.beginPath(); ctx.moveTo(-24, -6); ctx.quadraticCurveTo(0, -2.5, 24, -6); ctx.lineTo(24, -3.4); ctx.quadraticCurveTo(0, 0.2, -24, -3.4); ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = '#c49a52'; ctx.lineWidth = 1.2; cone(); ctx.stroke();
    ctx.fillStyle = '#f6e3b4'; ellipse(ctx, 0, -17, 1.6, 1.6); ctx.fill();
    return;
  }
  if (key === 'longyi') {
    // Jonny's Burmese clothes from the front: the checked longyi down to his ankles, knotted at the
    // waist, under a cream taikpon jacket with long sleeves, a stand-up collar and buttons down the front.
    const M = MYANMAR.Jonny;
    const sarong = () => { ctx.beginPath(); ctx.moveTo(-9, 0); ctx.lineTo(9, 0); ctx.quadraticCurveTo(10.6, 11, 10, 21.5); ctx.quadraticCurveTo(0, 23, -10, 21.5); ctx.quadraticCurveTo(-10.6, 11, -9, 0); ctx.closePath(); };
    ctx.fillStyle = 'rgba(60,40,30,.12)'; ctx.save(); ctx.translate(1, 1.5); sarong(); ctx.fill(); ctx.restore();
    ctx.fillStyle = M.check; sarong(); ctx.fill();
    ctx.save(); sarong(); ctx.clip();
    ctx.fillStyle = M.band; for (let x = -10; x < 11; x += 5) ctx.fillRect(x, 0, 2.2, 24); for (let y = 1; y < 24; y += 5) ctx.fillRect(-11, y, 22, 2.2);
    ctx.strokeStyle = M.line; ctx.lineWidth = 0.5; ctx.beginPath();
    for (let x = -6.5; x < 11; x += 5) { ctx.moveTo(x, 0); ctx.lineTo(x, 24); } for (let y = 4.5; y < 24; y += 5) { ctx.moveTo(-11, y); ctx.lineTo(11, y); }
    ctx.stroke(); ctx.restore();
    ctx.strokeStyle = '#5fa894'; ctx.lineWidth = 1; sarong(); ctx.stroke();
    // The fold that falls from the knot.
    ctx.strokeStyle = 'rgba(78,150,130,.7)'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(2.5, 7); ctx.quadraticCurveTo(3.6, 14, 2.8, 22); ctx.stroke();
    const jacket = () => {
      ctx.beginPath(); ctx.moveTo(-4.5, -17.5); ctx.lineTo(4.5, -17.5); ctx.lineTo(10.5, -15.2); ctx.quadraticCurveTo(14, -13.5, 14.8, -9.5); ctx.lineTo(17.5, 7);
      ctx.lineTo(13.2, 8); ctx.lineTo(10.6, -2.5); ctx.quadraticCurveTo(10.4, 1.5, 10.8, 5); ctx.quadraticCurveTo(0, 6.6, -10.8, 5); ctx.quadraticCurveTo(-10.4, 1.5, -10.6, -2.5);
      ctx.lineTo(-13.2, 8); ctx.lineTo(-17.5, 7); ctx.lineTo(-14.8, -9.5); ctx.quadraticCurveTo(-14, -13.5, -10.5, -15.2); ctx.closePath();
    };
    ctx.fillStyle = 'rgba(60,40,30,.12)'; ctx.save(); ctx.translate(1, 1.5); jacket(); ctx.fill(); ctx.restore();
    ctx.fillStyle = M.jacket; jacket(); ctx.fill();
    ctx.save(); jacket(); ctx.clip();
    ctx.fillStyle = M.cuff; ctx.fillRect(11.5, 5, 8, 3.2); ctx.fillRect(-19.5, 5, 8, 3.2);
    ctx.fillStyle = 'rgba(255,255,255,.6)'; ellipse(ctx, -6, -9, 3.6, 2.2, -0.4); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = '#c9b391'; ctx.lineWidth = 1.1; jacket(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -15.5); ctx.lineTo(0, 6.4); ctx.stroke();
    for (const y of [-11.5, -6, -0.5]) { ctx.fillStyle = '#c9b391'; ellipse(ctx, 1.9, y, 1, 1); ctx.fill(); }
    // The knot at the waist, peeping out under the jacket.
    ctx.fillStyle = '#86c3b0'; ellipse(ctx, 2.4, 7, 3.2, 2.4); ctx.fill();
    ctx.strokeStyle = '#5fa894'; ctx.lineWidth = 0.9; ellipse(ctx, 2.4, 7, 3.2, 2.4); ctx.stroke();
    ctx.fillStyle = M.jacket; rrect(ctx, -4.5, -20, 9, 3.8, 1.8); ctx.fill();
    ctx.strokeStyle = '#c9b391'; ctx.lineWidth = 1; rrect(ctx, -4.5, -20, 9, 3.8, 1.8); ctx.stroke();
    return;
  }
  if (key === 'htamein') {
    // Ellis's Burmese clothes from the front: a fitted cream eingyi blouse with long sleeves and its
    // opening to the side, a pink htamein to her ankles woven with acheik waves, and a sheer pink shawl
    // over her shoulders.
    const M = MYANMAR.Ellis;
    const sarong = () => { ctx.beginPath(); ctx.moveTo(-8.5, 0); ctx.lineTo(8.5, 0); ctx.quadraticCurveTo(9.6, 12, 8.6, 21.5); ctx.quadraticCurveTo(0, 22.8, -8.6, 21.5); ctx.quadraticCurveTo(-9.6, 12, -8.5, 0); ctx.closePath(); };
    ctx.fillStyle = 'rgba(60,40,30,.12)'; ctx.save(); ctx.translate(1, 1.5); sarong(); ctx.fill(); ctx.restore();
    ctx.fillStyle = M.main; sarong(); ctx.fill();
    ctx.save(); sarong(); ctx.clip();
    for (const [y0, i] of [[9.5, 0], [14, 1], [18.5, 2]]) {
      for (const [col, w, off] of [[M.deep, 2.2, 0], [M.cream, 0.9, 0], [M.gold, 0.6, 1.9]]) {
        ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath();
        for (let x = -11; x <= 11; x += 1) { const y = y0 + off + Math.sin(x * 0.75 + i * 1.6) * 1.4; ctx[x === -11 ? 'moveTo' : 'lineTo'](x, y); }
        ctx.stroke();
      }
    }
    ctx.restore();
    ctx.strokeStyle = M.deep; ctx.lineWidth = 1; sarong(); ctx.stroke();
    const blouse = () => {
      ctx.beginPath(); ctx.moveTo(-4, -17.5); ctx.lineTo(4, -17.5); ctx.lineTo(10, -15.2); ctx.quadraticCurveTo(13.5, -13.5, 14.2, -9.5); ctx.lineTo(16.8, 7);
      ctx.lineTo(12.6, 8); ctx.lineTo(10, -2.5); ctx.quadraticCurveTo(9.4, 0.5, 9.8, 2.8); ctx.quadraticCurveTo(0, 4.6, -9.8, 2.8); ctx.quadraticCurveTo(-9.4, 0.5, -10, -2.5);
      ctx.lineTo(-12.6, 8); ctx.lineTo(-16.8, 7); ctx.lineTo(-14.2, -9.5); ctx.quadraticCurveTo(-13.5, -13.5, -10, -15.2); ctx.closePath();
    };
    ctx.fillStyle = 'rgba(60,40,30,.12)'; ctx.save(); ctx.translate(1, 1.5); blouse(); ctx.fill(); ctx.restore();
    ctx.fillStyle = M.blouse; blouse(); ctx.fill();
    ctx.save(); blouse(); ctx.clip();
    ctx.fillStyle = M.cuff; ctx.fillRect(11, 5, 8, 3.2); ctx.fillRect(-19, 5, 8, 3.2);
    ctx.restore();
    ctx.strokeStyle = M.lace; ctx.lineWidth = 1.1; blouse(); ctx.stroke();
    ctx.fillStyle = M.lace; for (let x = -7.5; x <= 7.5; x += 2.5) { ellipse(ctx, x, 2.4 + 0.9 * (1 - (x / 9.8) ** 2) - 1.4, 0.55, 0.55); ctx.fill(); }
    // The opening across to her side, with little gold buttons.
    ctx.beginPath(); ctx.moveTo(0.5, -15.5); ctx.quadraticCurveTo(2.5, -10.5, 9.6, -8.5); ctx.stroke();
    ctx.fillStyle = M.gold; for (const [x, y] of [[2.6, -11.8], [5.6, -9.6], [8.2, -8.7]]) { ellipse(ctx, x, y, 0.85, 0.85); ctx.fill(); }
    // The sheer shawl over both shoulders, falling down in front.
    const shawl = (s) => { ctx.beginPath(); ctx.moveTo(s * 4, -17); ctx.quadraticCurveTo(s * 12, -16, s * 13, -9); ctx.quadraticCurveTo(s * 15, 4, s * 13.5, 15); ctx.lineTo(s * 9.5, 14); ctx.quadraticCurveTo(s * 10.6, 3, s * 9, -8); ctx.quadraticCurveTo(s * 8, -13, s * 2.5, -14.5); ctx.closePath(); };
    for (const s of [-1, 1]) {
      ctx.fillStyle = M.shawl; shawl(s); ctx.fill();
      ctx.strokeStyle = M.shawlEdge; ctx.lineWidth = 0.8; ctx.setLineDash([1, 1.6]); shawl(s); ctx.stroke(); ctx.setLineDash([]);
    }
    ctx.fillStyle = M.blouse; rrect(ctx, -4, -20, 8, 3.6, 1.8); ctx.fill();
    ctx.strokeStyle = M.lace; ctx.lineWidth = 1; rrect(ctx, -4, -20, 8, 3.6, 1.8); ctx.stroke();
    return;
  }
  if (key === 'gaungbaung') {
    // Jonny's gaung baung from the front: soft peach silk wrapped round the head in folds, tied at the
    // side with its flap fanning up and out.
    ctx.translate(1, 3);
    // On the top of his head, so it reads as something worn: his ears, his sleepy eyes and pink cheeks.
    ctx.fillStyle = '#b98a5e'; ctx.beginPath(); ctx.ellipse(0, 14, 17, 15, 0, Math.PI, TAU); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#a8794f'; ellipse(ctx, -14, 4, 3.4, 4.2, -0.5); ctx.fill(); ellipse(ctx, 14, 4, 3.4, 4.2, 0.5); ctx.fill();
    for (const s of [-1, 1]) {
      ctx.strokeStyle = '#3e2818'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(s * 6 - 2, 9); ctx.quadraticCurveTo(s * 6, 10.9, s * 6 + 2, 9); ctx.stroke();
      ctx.fillStyle = 'rgba(255,140,170,.75)'; ellipse(ctx, s * 10.5, 12, 2.4, 1.5); ctx.fill();
    }
    // The crown, then the twisted roll of cloth round its foot, then the fan of cloth from the knot.
    const crown = () => { ctx.beginPath(); ctx.ellipse(0, -2, 13, 11, 0, Math.PI, TAU); ctx.closePath(); };
    ctx.fillStyle = 'rgba(60,40,30,.12)'; ctx.save(); ctx.translate(1, 1.5); crown(); ctx.fill(); ctx.restore();
    ctx.fillStyle = '#f7bd92'; crown(); ctx.fill();
    ctx.save(); crown(); ctx.clip();
    ctx.strokeStyle = 'rgba(214,138,92,.5)'; ctx.lineWidth = 1;
    for (const d of [-8, -2, 4, 10]) { ctx.beginPath(); ctx.moveTo(d - 5, -13); ctx.lineTo(d + 2, -1); ctx.stroke(); }
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ellipse(ctx, 4, -9, 4, 2, 0.3); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = '#e6a173'; ctx.lineWidth = 1; crown(); ctx.stroke();
    const roll = () => rrect(ctx, -17, -4, 34, 8.5, 4.25);
    ctx.fillStyle = 'rgba(60,40,30,.12)'; ctx.save(); ctx.translate(1, 1.5); roll(); ctx.fill(); ctx.restore();
    ctx.fillStyle = '#ffd3b0'; roll(); ctx.fill();
    ctx.save(); roll(); ctx.clip();
    ctx.strokeStyle = 'rgba(214,138,92,.55)'; ctx.lineWidth = 1.1;
    for (let x = -16; x <= 16; x += 4.2) { ctx.beginPath(); ctx.moveTo(x - 1.5, -4); ctx.quadraticCurveTo(x + 1, 0, x + 2.5, 4.5); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-14, -1.8); ctx.lineTo(14, -1.8); ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = '#e6a173'; ctx.lineWidth = 1; roll(); ctx.stroke();
    const flap = () => { ctx.beginPath(); ctx.moveTo(-10, -3); ctx.quadraticCurveTo(-18, -6, -20.5, -13); ctx.quadraticCurveTo(-20, -19.5, -14, -18.5); ctx.quadraticCurveTo(-9.5, -15, -7, -6); ctx.closePath(); };
    ctx.fillStyle = 'rgba(60,40,30,.12)'; ctx.save(); ctx.translate(1, 1.5); flap(); ctx.fill(); ctx.restore();
    ctx.fillStyle = '#ffc79c'; flap(); ctx.fill();
    ctx.strokeStyle = 'rgba(214,138,92,.5)'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(-9, -4); ctx.quadraticCurveTo(-15, -9, -16.5, -17); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ellipse(ctx, -17, -11, 1.3, 2.6, 0.4); ctx.fill();
    ctx.strokeStyle = '#e6a173'; ctx.lineWidth = 1; flap(); ctx.stroke();
    ctx.fillStyle = '#f2b386'; ellipse(ctx, -9.5, -2, 3.6, 3); ctx.fill();
    ctx.strokeStyle = '#e6a173'; ctx.lineWidth = 0.8; ellipse(ctx, -9.5, -2, 3.6, 3); ctx.stroke();
    return;
  }
  if (key === 'padauk') {
    // A sprig of padauk: little golden flowers in clusters along a twig, with green leaves.
    ctx.strokeStyle = '#8a9e5a'; ctx.lineWidth = 1.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-14, 18); ctx.quadraticCurveTo(-5, 6, 5, -7); ctx.moveTo(-3, 3); ctx.quadraticCurveTo(4, 1, 11, -3); ctx.stroke();
    for (const [x, y, a] of [[-10, 11, -0.9], [-1, 9, 0.4], [-6, 1, -1.5], [8, 3, 0.2]]) {
      ctx.fillStyle = '#8cc084'; ellipse(ctx, x, y, 6, 2.5, a); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(x - Math.cos(a) * 5, y - Math.sin(a) * 5); ctx.lineTo(x + Math.cos(a) * 5, y + Math.sin(a) * 5); ctx.stroke();
    }
    for (const [x, y, r] of [[5, -8, 3.6], [10, -4, 3.2], [1, -12.5, 3.2], [8.5, -13, 3], [13.5, -9.5, 2.6], [-2.5, -6, 2.8], [5, -17, 2.6], [13, -15.5, 2.2], [12, -1, 2.4], [-5, -1.5, 2.2]]) {
      ctx.fillStyle = 'rgba(60,40,30,.13)'; ellipse(ctx, x + 0.7, y + 1, r, r); ctx.fill();
      plumBlossom(x, y, r * 1.05, '#ffcf3a', '#f29d0b');
    }
    return;
  }
  if (key === 'thanaka') {
    // Thanaka on a little capybara face: a round patch on each cheek and a stripe down the nose,
    // brushed plain for Jonny and pressed with a leaf for Ellis.
    // A capybara's face: long and boxy, little ears up top, and a broad muzzle.
    ctx.fillStyle = '#a8794f'; for (const s of [-1, 1]) { ellipse(ctx, s * 10.5, -14.5, 3.2, 3.8, s * 0.3); ctx.fill(); }
    ctx.fillStyle = '#b98a5e'; rrect(ctx, -14, -16, 28, 33, 13); ctx.fill();
    ctx.fillStyle = '#ad7f55'; rrect(ctx, -11.5, 4, 23, 12, 6); ctx.fill();
    ctx.fillStyle = '#5a3a26'; rrect(ctx, -6, 6.5, 12, 3.2, 1.6); ctx.fill();
    ctx.strokeStyle = 'rgba(90,58,38,.5)'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(0, 9.7); ctx.lineTo(0, 12.5); ctx.stroke();
    const paste = (alpha) => `rgba(244,224,160,${alpha})`;
    ctx.fillStyle = paste(0.85); rrect(ctx, -1.8, -14, 3.6, 16, 1.8); ctx.fill();
    for (const s of [-1, 1]) {
      ctx.fillStyle = paste(0.45); ellipse(ctx, s * 9.5, 1.5, 5.2, 4.8); ctx.fill();
      ctx.fillStyle = paste(0.9); ellipse(ctx, s * 9.5, 1.5, 4.3, 3.9); ctx.fill();
      if (her) {
        ctx.save(); ctx.translate(s * 9.5, 1.5); ctx.rotate(s * 0.6);
        ctx.strokeStyle = 'rgba(196,158,80,.75)'; ctx.lineWidth = 0.6;
        ctx.beginPath(); ctx.moveTo(-3, 0); ctx.quadraticCurveTo(0, -2.2, 3, 0); ctx.quadraticCurveTo(0, 2.2, -3, 0); ctx.moveTo(-3, 0); ctx.lineTo(3, 0); ctx.stroke(); ctx.restore();
      } else {
        ctx.strokeStyle = 'rgba(214,186,110,.6)'; ctx.lineWidth = 0.6;
        for (const k of [-1.6, 0, 1.6]) { ctx.beginPath(); ctx.moveTo(s * 9.5 - 3, 1.5 + k); ctx.quadraticCurveTo(s * 9.5, 0.9 + k, s * 9.5 + 3, 1.5 + k); ctx.stroke(); }
      }
      if (her) { ctx.fillStyle = '#2e1d12'; ellipse(ctx, s * 6.5, -7, 1.5, 1.6); ctx.fill(); ctx.fillStyle = '#fff'; ellipse(ctx, s * 6.5 + 0.5, -7.5, 0.5, 0.5); ctx.fill(); }
      else { ctx.strokeStyle = '#3e2818'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(s * 6.5 - 2, -7.5); ctx.quadraticCurveTo(s * 6.5, -5.6, s * 6.5 + 2, -7.5); ctx.stroke(); }
    }
    return;
  }
  if (key === 'aodai') {
    // An áo dài: a fitted silk top with long sleeves and a stand-up collar, slit at the waist into a
    // long front panel over wide white trousers that show at the sides and below the hem, and the opening from the collar across to the side.
    // Jonny's is periwinkle with gold brocade rings and a gold collar, Ellis's yellow with a peach blossom branch.
    const A = AODAI[her ? 'Ellis' : 'Jonny'];
    ctx.translate(0, -1);
    // Wide white silk trousers, flaring to the floor: they show through the side slits and below the hem.
    const pants = () => {
      ctx.beginPath(); ctx.moveTo(-7, -1); ctx.lineTo(7, -1); ctx.quadraticCurveTo(10, 9, 12.5, 22.5); ctx.lineTo(1.6, 22.5); ctx.lineTo(0, 15);
      ctx.lineTo(-1.6, 22.5); ctx.lineTo(-12.5, 22.5); ctx.quadraticCurveTo(-10, 9, -7, -1); ctx.closePath();
    };
    ctx.fillStyle = '#fffdf9'; pants(); ctx.fill();
    ctx.strokeStyle = '#d8c8b4'; ctx.lineWidth = 1; pants(); ctx.stroke();
    ctx.strokeStyle = 'rgba(190,170,150,.45)'; ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.moveTo(-9.5, 8); ctx.quadraticCurveTo(-9.5, 16, -8.5, 22); ctx.moveTo(9.5, 8); ctx.quadraticCurveTo(9.5, 16, 8.5, 22); ctx.stroke();
    const dress = () => {
      ctx.beginPath(); ctx.moveTo(-4.5, -17.5); ctx.lineTo(4.5, -17.5); ctx.lineTo(10.5, -15.2); ctx.quadraticCurveTo(14, -13.5, 14.8, -9.5); ctx.lineTo(17.5, 7);
      ctx.lineTo(13.2, 8); ctx.lineTo(10.4, -4.5); ctx.quadraticCurveTo(6.8, -2.5, 6.8, 1); ctx.quadraticCurveTo(7.2, 10, 7.8, 18); ctx.quadraticCurveTo(0, 19.4, -7.8, 18); ctx.quadraticCurveTo(-7.2, 10, -6.8, 1);
      ctx.quadraticCurveTo(-6.8, -2.5, -10.4, -4.5); ctx.lineTo(-13.2, 8); ctx.lineTo(-17.5, 7); ctx.lineTo(-14.8, -9.5); ctx.quadraticCurveTo(-14, -13.5, -10.5, -15.2); ctx.closePath();
    };
    ctx.fillStyle = 'rgba(60,40,30,.12)'; ctx.save(); ctx.translate(1, 1.5); dress(); ctx.fill(); ctx.restore();
    ctx.fillStyle = A.main; dress(); ctx.fill();
    ctx.save(); dress(); ctx.clip();
    if (her) peachBranch([[-6, 17.5], [-3, 11], [2, 4], [5, -4]], [[-4.5, 13, 2.8], [1, 6, 3.2], [5, -3, 2.6], [-9.5, -9, 2.2], [10, -11, 2]], [[-5.5, 16.5], [3.5, 11], [-1, 1]], A, 0.9);
    else {
      for (const [x, y] of [[-3.5, 3], [3.5, 10], [-2.5, 15], [-9, -9], [9.5, -10], [2.5, -5]]) medallion(x, y, 1.9, A.print);
    }
    ctx.fillStyle = A.cuff; ctx.fillRect(11.5, 5, 8, 3.5); ctx.fillRect(-19.5, 5, 8, 3.5);
    const g = ctx.createLinearGradient(-12, -18, 10, 10);
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.42, 'rgba(255,255,255,.28)'); g.addColorStop(0.58, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(-20, -20, 40, 42);
    ctx.restore();
    ctx.strokeStyle = A.deep; ctx.lineWidth = 1.1; dress(); ctx.stroke();
    ctx.strokeStyle = A.trim; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(1, -15.5); ctx.quadraticCurveTo(3, -11, 10.4, -9.5); ctx.stroke();
    ctx.fillStyle = A.deep; for (const [x, y] of [[3.2, -12.2], [6.8, -10.2]]) { ellipse(ctx, x, y, 0.9, 0.9); ctx.fill(); }
    ctx.fillStyle = her ? A.main : A.trim; rrect(ctx, -4.5, -20, 9, 3.8, 1.8); ctx.fill();
    ctx.strokeStyle = her ? A.trim : A.deep; ctx.lineWidth = 1; rrect(ctx, -4.5, -20, 9, 3.8, 1.8); ctx.stroke();
    return;
  }
  if (key === 'beanie') {
    ctx.translate(0, 8);
    ctx.fillStyle = '#e8dcc6';
    ctx.beginPath(); ctx.ellipse(0, -2, 15, 16, 0, Math.PI, TAU); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(170,145,110,.4)'; ctx.lineWidth = 1.2;
    for (const x of [-9, -4.5, 0, 4.5, 9]) { ctx.beginPath(); ctx.moveTo(x, -3); ctx.quadraticCurveTo(x * 0.85, -10, x * 0.55, -15); ctx.stroke(); }
    ctx.fillStyle = '#d6c6aa'; rrect(ctx, -16, -6, 32, 8, 4); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.45)';
    for (let x = -13; x <= 13; x += 3.25) { ctx.beginPath(); ctx.moveTo(x, -5); ctx.lineTo(x, 1); ctx.stroke(); }
    ctx.fillStyle = wc.main; ellipse(ctx, 0, -19, 5.8, 5.8); ctx.fill();
    ctx.fillStyle = wc.light; ellipse(ctx, -1.5, -20.5, 1.6, 1.6); ctx.fill();
    return;
  }
  if (key === 'cap') {
    ctx.translate(-2, 6);
    ctx.fillStyle = '#7fb08a'; ellipse(ctx, 11, 0, 11, 3.4); ctx.fill();
    ctx.fillStyle = '#9cc7a4';
    ctx.beginPath(); ctx.ellipse(-2, 0.5, 13.5, 13, 0, Math.PI, TAU); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(-2, -12); ctx.quadraticCurveTo(-6, -5, -5, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-2, -12); ctx.quadraticCurveTo(3, -5, 3.5, 0); ctx.stroke();
    ctx.fillStyle = wc.main; ellipse(ctx, -2, -12.5, 2.6, 2.2); ctx.fill();
    return;
  }
  if (key === 'bucket') {
    ctx.translate(0, 5);
    ctx.fillStyle = '#e7d5b0';
    ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(-9, -14); ctx.quadraticCurveTo(0, -17, 9, -14); ctx.lineTo(12, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = wc.main;
    ctx.beginPath(); ctx.moveTo(-11.2, -3.5); ctx.lineTo(-10.3, -7.5); ctx.lineTo(10.3, -7.5); ctx.lineTo(11.2, -3.5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#d8c39b';
    ctx.beginPath(); ctx.moveTo(-19, 5); ctx.quadraticCurveTo(0, 10, 19, 5); ctx.lineTo(13, -1); ctx.quadraticCurveTo(0, 2, -13, -1); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(150,120,70,.4)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(-16, 3.6); ctx.quadraticCurveTo(0, 7.5, 16, 3.6); ctx.stroke();
    return;
  }
  if (key === 'headphones') {
    ctx.translate(0, 2);
    ctx.strokeStyle = '#5f596b'; ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.arc(0, 2, 12, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
    for (const s of [-1, 1]) {
      ctx.fillStyle = wc.main; rrect(ctx, s * 13 - 5, -2.5, 10, 15, 5); ctx.fill();
      ctx.strokeStyle = '#5f596b'; ctx.lineWidth = 1.6; rrect(ctx, s * 13 - 5, -2.5, 10, 15, 5); ctx.stroke();
      ctx.fillStyle = '#fffaf2'; ellipse(ctx, s * 13, 5, 2.4, 3.6); ctx.fill();
    }
    return;
  }
  if (key === 'sunglasses' || key === 'hearts') {
    const hearts = key === 'hearts';
    ctx.strokeStyle = hearts ? wc.main : '#2e2836'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(-3.5, -1); ctx.quadraticCurveTo(0, -4, 3.5, -1); ctx.stroke();
    ctx.strokeStyle = wc.main;
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 16, -2); ctx.lineTo(s * 19.5, -4.5); ctx.stroke(); }
    for (const s of [-1, 1]) {
      ctx.save(); ctx.translate(s * 9.5, 0.5);
      if (hearts) {
        heartPath(ctx, 0, 3.6, 8.5); ctx.fillStyle = '#5a3346'; ctx.fill();
        ctx.lineWidth = 1.5; ctx.strokeStyle = wc.main; ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,.5)'; ellipse(ctx, -2.6, -2.6, 1.8, 1, -0.5); ctx.fill();
      } else {
        ctx.fillStyle = '#3b3446'; rrect(ctx, -6.5, -4.5, 13, 9.5, 4.5); ctx.fill();
        ctx.lineWidth = 1.5; ctx.strokeStyle = '#2e2836'; rrect(ctx, -6.5, -4.5, 13, 9.5, 4.5); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(-3.5, -1.5); ctx.lineTo(0, -2.5); ctx.stroke();
      }
      ctx.restore();
    }
    return;
  }
  if (key === 'bowtie') {
    ctx.fillStyle = '#56628f';
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(s * 14, -8); ctx.quadraticCurveTo(s * 16, 0, s * 14, 8); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = wc.main;
    for (const [x, y] of [[-9, -2], [-6, 3], [9, -2], [6, 3], [-11.5, 3.5], [11.5, 3.5]]) { ellipse(ctx, x, y, 1.2, 1.2); ctx.fill(); }
    ctx.fillStyle = '#46507a'; rrect(ctx, -3.5, -4.5, 7, 9, 3); ctx.fill();
    return;
  }
  if (key === 'pearls') {
    for (let i = 0; i <= 8; i++) {
      const a = Math.PI * (0.12 + (i / 8) * 0.76), x = Math.cos(a) * 15, y = -9 + Math.sin(a) * 15;
      ctx.fillStyle = 'rgba(60,40,30,.14)'; ellipse(ctx, x + 0.7, y + 0.9, 3.1, 3.1); ctx.fill();
      ctx.fillStyle = '#fffaf5'; ellipse(ctx, x, y, 3.1, 3.1); ctx.fill();
      ctx.strokeStyle = '#c7b3c6'; ctx.lineWidth = 1.1; ellipse(ctx, x, y, 3.1, 3.1); ctx.stroke();
      ctx.fillStyle = '#fff'; ellipse(ctx, x - 1, y - 1, 0.9, 0.9); ctx.fill();
    }
    heartPath(ctx, 0, 12.5, 7); ctx.fillStyle = wc.deep; ctx.fill();
    return;
  }
  if (key === 'bow') {
    ctx.translate(0, 4);
    ctx.fillStyle = '#f1dfc8';
    ctx.beginPath(); ctx.moveTo(-2, -4); ctx.lineTo(-7, 6); ctx.lineTo(-3, 5); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(2, -4); ctx.lineTo(7, 6); ctx.lineTo(3, 5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff5e9'; ellipse(ctx, -9, -7, 9, 6, 0.35); ctx.fill(); ellipse(ctx, 9, -7, 9, 6, -0.35); ctx.fill();
    ctx.strokeStyle = '#f1dfc8'; ctx.lineWidth = 1; ellipse(ctx, -9, -7, 9, 6, 0.35); ctx.stroke(); ellipse(ctx, 9, -7, 9, 6, -0.35); ctx.stroke();
    ctx.fillStyle = wc.main;
    for (const [x, y] of [[-12, -8], [-7, -5], [-9, -10.5], [12, -8], [7, -5], [9, -10.5]]) { ellipse(ctx, x, y, 1.3, 1.3); ctx.fill(); }
    ellipse(ctx, 0, -6, 3.8, 4.3); ctx.fill();
    return;
  }
  if (key === 'sunhat') {
    ctx.translate(0, 6);
    ctx.fillStyle = '#f2d59b'; ellipse(ctx, 0, -2, 21, 8); ctx.fill();
    ctx.strokeStyle = '#dfbd7a'; ctx.lineWidth = 1.2; ellipse(ctx, 0, -2, 21, 8); ctx.stroke();
    ctx.fillStyle = '#f7e2b0';
    ctx.beginPath(); ctx.ellipse(0, -4, 11, 11, 0, Math.PI, TAU); ctx.closePath(); ctx.fill();
    ctx.fillStyle = wc.main; rrect(ctx, -11, -8.5, 22, 4.5, 2.2); ctx.fill();
    ctx.fillStyle = '#fff'; for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; ellipse(ctx, 7.5 + Math.cos(a) * 2.2, -6.3 + Math.sin(a) * 2.2, 1.6, 1.6); ctx.fill(); }
    ctx.fillStyle = '#ffd36e'; ellipse(ctx, 7.5, -6.3, 1.4, 1.4); ctx.fill();
    return;
  }
  if (key === 'beret') {
    ctx.translate(0, 4);
    ctx.fillStyle = '#b8405f'; ellipse(ctx, 0, 2, 13, 3); ctx.fill();
    ctx.fillStyle = '#e2648a';
    ctx.beginPath(); ctx.ellipse(-1, 0, 17, 10, -0.12, Math.PI * 0.98, TAU + 0.04); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.3)'; ellipse(ctx, -6, -5, 6, 2.6, -0.15); ctx.fill();
    ctx.fillStyle = '#b8405f'; rrect(ctx, -2.5, -13.5, 2.6, 4.5, 1.2); ctx.fill();
    heartPath(ctx, 8, -1.5, 4.4); ctx.fillStyle = '#fff4f7'; ctx.fill();
    return;
  }
};
