// ---------- Dress-up: a little wardrobe on the rocks, and both phones see what's worn ----------
// Each has a big wardrobe of their own, Jonny's a little more boyish and Ellis's a little more girly:
// one thing on the head, one on the face and one at the neck. Each thing says what weather it suits:
// hot, mild, cold, rain or snow, or any. Each day eight of them come out, picked to suit the weather.
const WARDROBE = onLayout({ x: 46, y: 300, hit: 54 });
const WARDROBES = {
  Jonny: [
    ['beanie', 'head', 'cold snow mild'], ['cap', 'head', 'hot mild'], ['bucket', 'head', 'hot mild rain'], ['chef', 'head', 'any'],
    ['bandana', 'head', 'hot mild'], ['headphones', 'head', 'any'], ['souwester', 'head', 'rain'], ['umbrella', 'head', 'rain'],
    ['earmuffs', 'head', 'cold snow'], ['trapper', 'head', 'cold snow'], ['santa', 'head', 'cold snow'], ['tophat', 'head', 'mild cold'],
    ['cowboy', 'head', 'hot'], ['mortarboard', 'head', 'mild'],
    ['sunglasses', 'face', 'hot mild'], ['specs', 'face', 'any'], ['goggles', 'face', 'snow'], ['moustache', 'face', 'any'], ['snorkel', 'face', 'hot'],
    ['bowtie', 'neck', 'any'], ['scarf', 'neck', 'cold snow rain'], ['cape', 'neck', 'mild rain'], ['lei', 'neck', 'hot'], ['swimring', 'neck', 'hot'],
    ['pjs', 'body', 'any'], ['tux', 'body', 'any'],
  ],
  Ellis: [
    ['bow', 'head', 'any'], ['flower', 'head', 'hot mild'], ['clips', 'head', 'any'], ['sunhat', 'head', 'hot'], ['beret', 'head', 'mild cold'],
    ['crown', 'head', 'hot mild'], ['catears', 'head', 'any'], ['earmuffs', 'head', 'cold snow'], ['bunny', 'head', 'mild'],
    ['umbrella', 'head', 'rain'], ['bobble', 'head', 'cold snow'], ['antlers', 'head', 'cold snow'], ['headscarf', 'head', 'rain mild'], ['tiara', 'head', 'any'],
    ['hearts', 'face', 'hot mild'], ['specs', 'face', 'any'], ['goggles', 'face', 'snow'], ['gum', 'face', 'hot mild'], ['stars', 'face', 'any'],
    ['pearls', 'neck', 'any'], ['scarf', 'neck', 'cold snow rain'], ['lei', 'neck', 'hot'], ['swimring', 'neck', 'hot'], ['ribbon', 'neck', 'mild rain'],
    ['pjs', 'body', 'any'], ['gown', 'body', 'any'],
  ],
};
// Plain cream bubbles in the picker, so each one's own colours stand out on them.
for (const name in WARDROBES) WARDROBES[name] = WARDROBES[name].map(([key, slot, w]) => ({ key, slot, w: w.split(' '), tint: '#fff8ef' }));
const SLOTS = ['head', 'face', 'neck', 'body'];
// What each one wears comes in a richer shade of their own name-tag colour: lavender for Jonny,
// pink for Ellis. Keyed by the tag colour, which is what the drawing code has to hand.
const WEAR_COLOURS = {
  '#d6c8ff': { main: '#b9a3f5', deep: '#9a80e6', light: '#e6deff' },
  '#ffc2d5': { main: '#ff9fbf', deep: '#f07aa0', light: '#ffdbe7' },
};
const wearColours = (tag) => WEAR_COLOURS[tag] || WEAR_COLOURS['#ffc2d5'];
let outfits = {};
try { outfits = JSON.parse(saved.get('outfits') || '{}') || {}; } catch {}
// Dressed for the day only: what's put on lasts until midnight where the one wearing it is, and
// both phones take it off at that same moment, wherever each is. Only their own wardrobe counts.
const dayKey = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
let today = dayKey();
const nextMidnight = () => { const d = new Date(); d.setHours(24, 0, 0, 0); return d.getTime(); };
const outfitOf = (name) => {
  const o = outfits[name] || {}, mine = WARDROBES[name] || [], worn = {};
  // An outfit saved before `until` existed carries the day it was put on instead.
  const on = Number.isFinite(o.until) ? Date.now() < o.until : o.day === today;
  for (const slot of SLOTS) worn[slot] = on && mine.some((i) => i.slot === slot && i.key === o[slot]) ? o[slot] : null;
  return worn;
};
// What the weather's like for dressing: snow, rain, or else hot, mild or cold by the temperature
// (or, before that's known, by the season).
const wearWeather = () => {
  if (weather.kind === 'snow') return 'snow';
  if (weather.kind) return 'rain';
  const c = airTemp ?? { winter: 5, spring: 16, autumn: 13, summer: 27 }[seasonName];
  return c >= 23 ? 'hot' : c <= 10 ? 'cold' : 'mild';
};
const takeOutfits = (fresh) => {
  for (const name of ['Jonny', 'Ellis']) {
    // Something put on here with no signal is newer than what the server has.
    if (name === me && outbox().outfit) continue;
    outfits[name] = fresh[name] || {};
  }
  saved.set('outfits', JSON.stringify(outfits));
};
const toggleOutfit = (item) => {
  const next = { ...outfitOf(me), until: nextMidnight() };
  next[item.slot] = next[item.slot] === item.key ? null : item.key;
  outfits[me] = next;
  saved.set('outfits', JSON.stringify(outfits));
  const c = capyNamed(me), h = headPoint(c), t = now();
  c.happy = 1;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU, v = rand(40, 70);
    sparkles.push({ ...viewAt(h, 0, -(10)), vx: Math.cos(a) * v, vy: Math.sin(a) * v, age: 0 });
  }
  if (navigator.vibrate) navigator.vibrate(10);
  api('outfit', next).catch((err) => { if (err.reason === 'offline') queue('outfit', { ...next, at: Date.now() }); });
  renderSkies();
  if (reduce) draw(t);
};
const choose = (spot) => {
  setMood(spot.item.key);
  picker = null;
};
// The wardrobe panel. Each piece is a round button with its picture, drawn by the same code as the
// spring itself; what suits today's weather comes first in each row.
const WEAR_NAMES = {
  beanie: 'Beanie', cap: 'Cap', bucket: 'Bucket hat', chef: "Chef's hat", bandana: 'Bandana', headphones: 'Headphones', souwester: 'Rain hat',
  umbrella: 'Umbrella', earmuffs: 'Earmuffs', trapper: 'Trapper hat', santa: 'Christmas hat', tophat: 'Top hat', cowboy: 'Cowboy hat',
  mortarboard: 'Graduation cap', bow: 'Bow', flower: 'Flower', clips: 'Hair clips', sunhat: 'Sun hat', beret: 'Beret', crown: 'Flower crown',
  catears: 'Cat ears', bunny: 'Bunny ears', bobble: 'Bobble hat', antlers: 'Antlers', headscarf: 'Headscarf', tiara: 'Tiara',
  sunglasses: 'Sunglasses', specs: 'Round glasses', goggles: 'Ski goggles', moustache: 'Moustache', snorkel: 'Snorkel mask',
  hearts: 'Heart glasses', gum: 'Bubblegum', stars: 'Star stickers', bowtie: 'Bow tie', scarf: 'Scarf', cape: 'Cape', lei: 'Flower necklace',
  swimring: 'Swim ring', pearls: 'Pearls', ribbon: 'Ribbon bow', pjs: 'Pyjamas', tux: 'Wedding suit', gown: 'Wedding dress',
};
const SLOT_NAMES = { head: 'On the head', face: 'On the face', neck: 'Round the neck', body: 'To wear' };
const wearDialog = document.getElementById('wear');
const wearRows = document.getElementById('wear-rows');
const iconInto = (cv, key, tag) => {
  const dpr = Math.min(2, window.devicePixelRatio || 1), px = 48 * dpr;
  cv.width = cv.height = px;
  const keep = ctx;
  ctx = cv.getContext('2d');
  try { ctx.setTransform(dpr, 0, 0, dpr, px / 2, px / 2); outfitIcon(key, tag, now()); } finally { ctx = keep; }
};
const markWorn = () => {
  const worn = outfitOf(me);
  for (const b of wearRows.querySelectorAll('.item')) b.setAttribute('aria-pressed', String(worn[b.dataset.slot] === b.dataset.key));
};
const openWear = () => {
  if (wearDialog.open) return;
  const c = capyNamed(me), w = wearWeather();
  wearDialog.style.setProperty('--sel', wearColours(c.tag).deep);
  document.getElementById('wear-title').textContent = `${me}'s wardrobe`;
  wearRows.replaceChildren();
  for (const slot of SLOTS) {
    const items = WARDROBES[me].filter((i) => i.slot === slot);
    const suits = (i) => (i.w.includes(w) ? 0 : 1);
    const h3 = document.createElement('h3'); h3.textContent = SLOT_NAMES[slot];
    const row = document.createElement('div'); row.className = 'items';
    for (const item of [...items].sort((a, b) => suits(a) - suits(b))) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'item'; b.dataset.key = item.key; b.dataset.slot = slot;
      b.setAttribute('aria-label', WEAR_NAMES[item.key] || item.key);
      const cv = document.createElement('canvas'); iconInto(cv, item.key, c.tag); b.append(cv);
      b.addEventListener('click', () => { toggleOutfit(item); markWorn(); });
      row.append(b);
    }
    wearRows.append(h3, row);
  }
  markWorn();
  openPanel(wearDialog);
  wearRows.scrollTop = 0;
  // The end of the tap that opened it mustn't land on a piece.
  wearDialog.style.pointerEvents = 'none';
  setTimeout(() => { wearDialog.style.pointerEvents = ''; }, 400);
};
document.getElementById('wear-done').addEventListener('click', () => wearDialog.close());
wearDialog.addEventListener('click', (e) => { if (e.target === wearDialog) wearDialog.close(); });

// Hats drawn side-on, standing upright with their bottom edge at y = 0: the party hat on the head on
// a birthday or the anniversary, and in the picker the tall hats, which read best from the side.
const UPRIGHT = { party: [0.8, 13], chef: [0.78, 14], tophat: [0.86, 12], santa: [0.85, 12], cowboy: [0.95, 9], bunny: [0.8, 14], antlers: [0.85, 12], tiara: [0.95, 9] };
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
  } else if (kind === 'cowboy') {
    // A sandy cowboy hat with its brim turned up at the sides and a dent in the top.
    ctx.fillStyle = 'rgba(60,40,30,.14)'; ellipse(ctx, 1.5, 1.5, 19, 4); ctx.fill();
    ctx.fillStyle = '#ebc386';
    ctx.beginPath(); ctx.moveTo(-10, -3); ctx.lineTo(-11.5, -17); ctx.quadraticCurveTo(-6, -23, 0, -18.5); ctx.quadraticCurveTo(6, -23, 11.5, -17); ctx.lineTo(10, -3); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.18)'; ellipse(ctx, -6, -14, 2.2, 5, 0.1); ctx.fill();
    ctx.fillStyle = '#6f4a2c'; ctx.fillRect(-10.6, -8.5, 21.2, 4);
    ctx.fillStyle = wc.main; starPath(0, -6.5, 3.6); ctx.fill();
    ctx.fillStyle = '#d3a463';
    ctx.beginPath(); ctx.moveTo(-22, -10); ctx.quadraticCurveTo(-17, 2, 0, 2); ctx.quadraticCurveTo(17, 2, 22, -10);
    ctx.quadraticCurveTo(16, -3, 0, -3.5); ctx.quadraticCurveTo(-16, -3, -22, -10); ctx.closePath(); ctx.fill();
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
    ctx.fillStyle = '#c8c2d4';
    ctx.beginPath(); ctx.moveTo(-12, 1); ctx.lineTo(-12, -5); ctx.lineTo(-7.5, -10); ctx.lineTo(-4, -5.5); ctx.lineTo(0, -15); ctx.lineTo(4, -5.5); ctx.lineTo(7.5, -10); ctx.lineTo(12, -5); ctx.lineTo(12, 1); ctx.closePath(); ctx.fill();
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
    const x = -7;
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
  } else if (kind === 'cowboy') {
    // A cowboy hat: a long brim turned up at the sides, a band with a star, and the crown with a
    // dent down the middle.
    const x = -7;
    ctx.fillStyle = 'rgba(60,40,30,.18)'; ellipse(ctx, x + 3, 4, 19, 23); ctx.fill();
    ctx.fillStyle = '#dcae6c'; ellipse(ctx, x, 0, 19, 23); ctx.fill();
    ctx.strokeStyle = '#a8773f'; ctx.lineWidth = 1.3; ellipse(ctx, x, 0, 19, 23); ctx.stroke();
    ctx.fillStyle = '#ebc386'; ellipse(ctx, x, 0, 17, 16.5); ctx.fill();
    ctx.strokeStyle = '#b8854a'; ctx.lineWidth = 2.4;
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(x, 0, 18, 22, 0, s > 0 ? 0.35 : Math.PI + 0.35, s > 0 ? Math.PI - 0.35 : TAU - 0.35); ctx.stroke(); }
    let top = column(x, 0, 2.5, 10, 10, '#6f4a2c');
    ctx.fillStyle = wc.main; starPath(x + 1, 8, 3.2); ctx.fill();
    top = column(top.x, top.y, 6, 10, 9, '#efc98c', '#d9ad6c');
    ctx.fillStyle = '#f3d49c'; ellipse(ctx, top.x, top.y, 9, 9); ctx.fill();
    ctx.strokeStyle = '#b8854a'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(top.x - 6, top.y); ctx.quadraticCurveTo(top.x, top.y + 1, top.x + 6, top.y); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.22)'; ellipse(ctx, top.x - 3, top.y - 4, 3.5, 1.8, -0.2); ctx.fill();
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
    const bx = (y) => -5 + 6 * (1 - (y / 20) ** 2);
    // Tipped forward as well as leaning, so the points never lie flat along the band.
    const tip = (h) => ({ x: h * 0.75 + hatUp.x * h * 0.3, y: hatUp.y * h * 0.5 });
    ctx.strokeStyle = 'rgba(60,40,30,.16)'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(-3.5, -19); ctx.quadraticCurveTo(2.5, 2, -3.5, 21); ctx.stroke();
    ctx.strokeStyle = '#9d95b3'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-5, -20); ctx.quadraticCurveTo(1, 0, -5, 20); ctx.stroke();
    ctx.fillStyle = '#fbfaff'; ctx.strokeStyle = '#8e86a6'; ctx.lineWidth = 1.3; ctx.lineJoin = 'round';
    const pts = [[-13, 7], [-6.5, 11], [0, 16], [6.5, 11], [13, 7]];
    for (const [y, h] of [...pts].sort((a, b) => (a[0] - b[0]) * hatUp.y)) {
      const x = bx(y);
      ctx.beginPath(); ctx.moveTo(x, y - 3.4); ctx.lineTo(x + tip(h).x, y + tip(h).y); ctx.lineTo(x, y + 3.4); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    ctx.strokeStyle = '#f4f2f8'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(-5, -19); ctx.quadraticCurveTo(1, 0, -5, 19); ctx.stroke();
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
    // A band over the head and a fluffy muff over each ear.
    const her = tag === '#ffc2d5';
    ctx.strokeStyle = 'rgba(60,40,30,.16)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-9.5, -18); ctx.quadraticCurveTo(-2.5, 2, -9.5, 22); ctx.stroke();
    ctx.strokeStyle = wc.main; ctx.lineWidth = 3.6;
    ctx.beginPath(); ctx.moveTo(-11, -20); ctx.quadraticCurveTo(-4, 0, -11, 20); ctx.stroke();
    for (const s of [-1, 1]) fluff(-12, s * 20.5, 9.5, her ? '#fffaf5' : '#c9ad8c', her ? '#eadfe2' : '#a88d6e');
  } else if (kind === 'trapper') {
    // A red-and-black check hat lined with cream fleece: flaps down over the ears, a fleece rim in front.
    for (const s of [-1, 1]) fluff(-13, s * 19, 9.5, '#f3ead9', '#d9ccb4');
    ctx.fillStyle = 'rgba(60,40,30,.16)'; rrect(ctx, -20, -16.5, 26, 35, 14); ctx.fill();
    ctx.save();
    rrect(ctx, -22, -17.5, 26, 35, 14); ctx.clip();
    ctx.fillStyle = '#b8453a'; ctx.fillRect(-23, -18, 28, 36);
    ctx.fillStyle = 'rgba(40,20,25,.38)';
    for (let x = -21; x < 4; x += 7) ctx.fillRect(x, -18, 3.5, 36);
    for (let y = -17; y < 18; y += 7) ctx.fillRect(-23, y, 28, 3.5);
    ctx.restore();
    ctx.fillStyle = '#e8dcc6'; rrect(ctx, -2, -18.5, 9, 37, 4.5); ctx.fill();
    ctx.fillStyle = '#f7efe1'; for (let y = -15; y <= 15; y += 5) { ellipse(ctx, 2.5, y, 3.3, 3); ctx.fill(); }
    ctx.fillStyle = wc.main; ellipse(ctx, -10, 0, 3, 3); ctx.fill();
  } else if (kind === 'mortarboard') {
    // A graduation cap: a snug cap on the head with the flat square board on top of it, and a tassel
    // in their colour hanging off the board.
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
    // oatmeal with a lavender pom for Jonny, cream with pink stripes and a big fluffy pom for Ellis.
    const her = kind === 'bobble';
    ctx.fillStyle = 'rgba(60,40,30,.16)'; rrect(ctx, -19, -16.5, 28, 35, 15); ctx.fill();
    ctx.fillStyle = her ? '#f7f0e8' : '#e8dcc6'; rrect(ctx, -21, -17.5, 27, 35, 15); ctx.fill();
    ctx.strokeStyle = her ? 'rgba(200,170,160,.4)' : 'rgba(170,145,110,.4)'; ctx.lineWidth = 1.3;
    for (const y of [-10, -5, 0, 5, 10]) { ctx.beginPath(); ctx.moveTo(-1, y); ctx.quadraticCurveTo(-10, y * 1.05, -17, y * 0.7); ctx.stroke(); }
    if (her) { ctx.strokeStyle = wc.main; ctx.lineWidth = 2.4; for (const r of [12.5, 16]) { ctx.beginPath(); ctx.ellipse(-8, 0, r * 0.75, r, 0, Math.PI * 0.62, Math.PI * 1.38); ctx.stroke(); } }
    ctx.fillStyle = her ? '#efe3d8' : '#d6c6aa'; rrect(ctx, -1, -18.5, 8.5, 37, 4.2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 1.1;
    for (let y = -15.5; y <= 15.5; y += 3.1) { ctx.beginPath(); ctx.moveTo(0.5, y); ctx.lineTo(6, y); ctx.stroke(); }
    if (her) fluff(-8, 0, 9, '#fffaf5', '#e8dde0');
    else {
      shade(-8, 0, 7, 7);
      ctx.fillStyle = wc.main; ellipse(ctx, -8, 0, 7, 7); ctx.fill();
      ctx.fillStyle = wc.light;
      for (const [x, y] of [[-10, -2.5], [-6, -3], [-9.5, 2.5], [-5.5, 1.5]]) { ellipse(ctx, x, y, 1.2, 1.2); ctx.fill(); }
    }
  } else if (kind === 'bandana' || kind === 'headscarf') {
    // A scarf tied over the head, its knot and two ends out at the back: blue with white spots for
    // Jonny, cherry red with white polka dots for Ellis.
    const her = kind === 'headscarf', main = her ? '#d9505c' : '#7c9fd2', dark = her ? '#bf3f4c' : '#6a8cc0';
    for (const s of [-1, 1]) {
      ctx.fillStyle = dark;
      ctx.beginPath(); ctx.moveTo(-20, s * 1.5); ctx.quadraticCurveTo(-27, s * 4, -33, s * 9); ctx.quadraticCurveTo(-29, s * 3, -21, s * 5); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = 'rgba(60,40,30,.16)'; rrect(ctx, -19, -16, 25, 34, 12); ctx.fill();
    ctx.fillStyle = main; rrect(ctx, -21, -17.5, 25, 35, 12.5); ctx.fill();
    ctx.fillStyle = dark; rrect(ctx, -0.5, -18, 5, 36, 2.5); ctx.fill();
    let k = 0;
    for (const x of [-16, -10.5, -5]) {
      for (const y of [-12, -6, 0, 6, 12]) {
        k++;
        ctx.fillStyle = k % 4 === 0 ? wc.main : 'rgba(255,255,255,.9)';
        ellipse(ctx, x + (k % 2) * 1.5, y, her ? 1.8 : 1.3, her ? 1.8 : 1.3); ctx.fill();
      }
    }
    ctx.fillStyle = dark; ellipse(ctx, -22, 0, 3.4, 4); ctx.fill();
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
  } else if (kind === 'flower') {
    // A buttery yellow flower tucked in by one ear.
    ctx.translate(-9, -16);
    ctx.fillStyle = '#8fcf72'; ellipse(ctx, -7, -2, 6, 2.6, 0.4); ctx.fill();
    ctx.fillStyle = 'rgba(60,40,30,.15)';
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + 0.3; ellipse(ctx, 1 + Math.cos(a) * 6.5, 1.5 + Math.sin(a) * 6.5, 5.8, 4.6, a); ctx.fill(); }
    ctx.fillStyle = '#ffe99a';
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + 0.3; ellipse(ctx, Math.cos(a) * 6.5, Math.sin(a) * 6.5, 5.8, 4.6, a); ctx.fill(); }
    ctx.fillStyle = '#fff8dc';
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + 0.3; ellipse(ctx, Math.cos(a) * 5.5, Math.sin(a) * 5.5, 2.6, 2, a); ctx.fill(); }
    ctx.fillStyle = wc.main; ellipse(ctx, 0, 0, 3.8, 3.8); ctx.fill();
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
  } else if (kind === 'catears') {
    // A dark headband over the top of the head with two cat ears standing up on it, leaning toward
    // us like the tall hats (and tipped a little forward, so they show from every side).
    ctx.strokeStyle = 'rgba(60,40,30,.16)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-5.5, -20); ctx.quadraticCurveTo(0.5, 2, -5.5, 22); ctx.stroke();
    ctx.strokeStyle = '#4a4152'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(-7, -21); ctx.quadraticCurveTo(-1, 0, -7, 21); ctx.stroke();
    const ear = (s, k, fill) => {
      const ax = -2.6, ay = s * 3.5, bx = -6.2, by = s * 19, mx = (ax + bx) / 2, my = (ay + by) / 2;
      const tx = mx + (14 + hatUp.x * 4) * k, ty = my + (s * 4 + hatUp.y * 7) * k;
      const cx = mx + (ax - mx) * k, cy = my + (ay - my) * k, dx = mx + (bx - mx) * k, dy = my + (by - my) * k;
      ctx.fillStyle = fill; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(tx, ty); ctx.lineTo(dx, dy); ctx.closePath(); ctx.fill();
    };
    for (const s of [-1, 1].sort((a, b) => (a - b) * hatUp.y)) { ear(s, 1, '#4a4152'); ear(s, 0.62, '#ff9cbf'); }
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
  } else if (kind === 'clips') {
    // Two hair clips, one by each ear: a yellow star and a pink heart.
    for (const s of [-1, 1]) {
      ctx.fillStyle = 'rgba(60,40,30,.16)'; rrect(ctx, -11, s * 16 - 1.5, 17, 5, 2.5); ctx.fill();
      ctx.fillStyle = '#efe7ef'; rrect(ctx, -12.5, s * 16 - 2.5, 17, 5, 2.5); ctx.fill();
    }
    ctx.lineJoin = 'round';
    ctx.fillStyle = 'rgba(60,40,30,.18)'; starPath(-1, -14, 9.5); ctx.fill();
    ctx.fillStyle = '#ffd84d'; starPath(-3, -16, 9.5); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.4; starPath(-3, -16, 9.5); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.6)'; ellipse(ctx, -5, -19, 1.8, 1.8); ctx.fill();
    ctx.save(); ctx.translate(-3, 16.5); ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = 'rgba(60,40,30,.18)'; heartPath(ctx, 1.8, 4.4, 10); ctx.fill();
    heartPath(ctx, 0, 2.8, 10); ctx.fillStyle = '#ff8fb3'; ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.6)'; ellipse(ctx, -2.6, 0.6, 1.6, 1.1, -0.5); ctx.fill();
    ctx.restore();
  }
  ctx.restore();
};
// On the face: glasses on the eyes with their arms running back to the ears, a moustache under the
// nose, or a bubblegum bubble blown out past the snout.
const wornOnFace = (kind, tag) => {
  const wc = wearColours(tag), her = tag === '#ffc2d5';
  ctx.save();
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (kind === 'moustache') {
    // A curly handlebar moustache just behind the nose.
    for (const s of [-1, 1]) {
      ctx.fillStyle = 'rgba(40,25,15,.2)';
      ctx.beginPath(); ctx.moveTo(31.5, 1); ctx.bezierCurveTo(33, s * 8 + 1, 29, s * 14 + 1, 23, s * 14 + 1); ctx.bezierCurveTo(20, s * 13.5 + 1, 20, s * 10 + 1, 23, s * 10 + 1);
      ctx.bezierCurveTo(26, s * 10 + 1, 27, s * 5 + 1, 28.5, 1); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#4a3123';
      ctx.beginPath(); ctx.moveTo(31, 0); ctx.bezierCurveTo(32.5, s * 8, 28.5, s * 14, 22.5, s * 14); ctx.bezierCurveTo(19.5, s * 13.5, 19.5, s * 10, 22.5, s * 10);
      ctx.bezierCurveTo(25.5, s * 10, 26.5, s * 5, 28, 0); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.22)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(30.5, s * 2.5); ctx.quadraticCurveTo(30, s * 9, 26, s * 12); ctx.stroke();
    }
  } else if (kind === 'stars') {
    // Sparkly star stickers on her cheeks: a big butter-yellow one, a pink one and a little blue one.
    for (const s of [-1, 1]) {
      for (const [x, y, r, col] of [[20, 18.5, 5.6, '#ffd84d'], [27.5, 12.5, 3.9, wc.main], [13.5, 21.5, 3.2, '#a9d4ff']]) {
        ctx.fillStyle = 'rgba(60,40,30,.18)'; starPath(x + 0.8, s * y + 1, r); ctx.fill();
        ctx.fillStyle = col; starPath(x, s * y, r); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 0.9; starPath(x, s * y, r); ctx.stroke();
      }
      ctx.fillStyle = '#fff'; ellipse(ctx, 24.5, s * 22, 0.9, 0.9); ctx.fill(); ellipse(ctx, 16.5, s * 15.5, 0.7, 0.7); ctx.fill();
    }
  } else if (kind === 'gum') {
    // Bubblegum: a pink bubble slowly blown out past the snout, a moment held, then pop! and a
    // little pink splat on the nose before she starts again.
    const cyc = (performance.now() / 1000 + 0.6) % 4.2;
    if (cyc < 3.2) {
      const grow = Math.min(1, cyc / 2.8), r = 3 + 10.5 * (1 - (1 - grow) ** 2) + (cyc > 2.8 ? Math.sin((cyc - 2.8) * 30) * 0.4 : 0);
      const x = 38 + r * 0.82;
      ctx.fillStyle = 'rgba(60,40,30,.16)'; ellipse(ctx, x + 2, 2.5, r, r); ctx.fill();
      const g = ctx.createRadialGradient(x - r * 0.35, -r * 0.35, r * 0.1, x, 0, r);
      g.addColorStop(0, '#ffd6e8'); g.addColorStop(0.7, '#ff9cc8'); g.addColorStop(1, '#f77fb3');
      ctx.fillStyle = g; ellipse(ctx, x, 0, r, r); ctx.fill();
      ctx.strokeStyle = 'rgba(214,80,140,.45)'; ctx.lineWidth = 1; ellipse(ctx, x, 0, r, r); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = Math.max(1, r * 0.12); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(x, 0, r * 0.68, Math.PI * 1.1, Math.PI * 1.45); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.8)'; ellipse(ctx, x + r * 0.35, -r * 0.5, r * 0.09, r * 0.09); ctx.fill();
    } else {
      // Popped: a few pink bits flying off, then a soft pink splat left on the nose.
      const k = Math.min(1, (cyc - 3.2) / 0.25);
      ctx.fillStyle = '#ff9cc8';
      if (k < 1) for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; ellipse(ctx, 46 + Math.cos(a) * (6 + k * 10), Math.sin(a) * (6 + k * 10), 2.2 * (1 - k * 0.5), 2.2 * (1 - k * 0.5)); ctx.fill(); }
      ctx.beginPath();
      for (let i = 0; i <= 12; i++) { const a = (i / 12) * TAU, rr = 7 + Math.sin(a * 5) * 1.6; ctx.lineTo(38 + Math.cos(a) * rr * 0.7, Math.sin(a) * rr); }
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.6)'; ellipse(ctx, 37, -3, 1.4, 1.4); ctx.fill();
    }
  } else if (kind === 'goggles' || kind === 'snorkel') {
    // One wide lens across both eyes on a strap round the back of the head: mirrored ski goggles,
    // or a yellow snorkel mask with its tube up by one ear.
    const snork = kind === 'snorkel';
    const strap = snork ? '#ffd23f' : her ? wc.main : '#3a3544';
    ctx.strokeStyle = 'rgba(60,40,30,.16)'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.ellipse(-1, 1.5, 13, 22.5, 0, Math.PI * 0.5, Math.PI * 1.5); ctx.stroke();
    ctx.strokeStyle = strap; ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.ellipse(-2, 0, 13, 22, 0, Math.PI * 0.5, Math.PI * 1.5); ctx.stroke();
    if (!snork) { ctx.strokeStyle = her ? '#fff' : wc.main; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(-2, 0, 13, 22, 0, Math.PI * 0.55, Math.PI * 1.45); ctx.stroke(); }
    const g = ctx.createLinearGradient(0, -20, 0, 20);
    if (snork) { g.addColorStop(0, 'rgba(160,225,240,.85)'); g.addColorStop(1, 'rgba(120,200,225,.85)'); }
    else if (her) { g.addColorStop(0, '#ffc0d8'); g.addColorStop(0.5, '#d9b3ff'); g.addColorStop(1, '#a58bf0'); }
    else { g.addColorStop(0, '#ffb347'); g.addColorStop(0.5, '#ff7a6b'); g.addColorStop(1, '#8e6ad8'); }
    ctx.fillStyle = 'rgba(60,40,30,.18)'; rrect(ctx, 6.5, -20, 12, 42, 6); ctx.fill();
    ctx.fillStyle = g; rrect(ctx, 5, -21.5, 12, 43, 6); ctx.fill();
    ctx.lineWidth = 2.2; ctx.strokeStyle = snork ? '#ffd23f' : her ? '#fff' : '#2e2836'; rrect(ctx, 5, -21.5, 12, 43, 6); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(8.5, -15); ctx.lineTo(8.5, -6); ctx.stroke();
    if (snork) {
      ctx.strokeStyle = 'rgba(60,40,30,.16)'; ctx.lineWidth = 4.5;
      ctx.beginPath(); ctx.moveTo(8, -21); ctx.quadraticCurveTo(0, -29, -10, -27); ctx.stroke();
      ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(7, -22); ctx.quadraticCurveTo(-1, -30, -11, -28); ctx.stroke();
      ctx.fillStyle = '#ff8a3d'; ellipse(ctx, -12, -28, 3.2, 3.2); ctx.fill();
      ctx.fillStyle = wc.main; ellipse(ctx, 2, -26.5, 1.6, 1.6); ctx.fill();
    }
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
    // A white collar round the back of the neck, with a navy bow tie on it out past a backwards cap's peak.
    ctx.fillStyle = '#fffaf2'; rrect(ctx, -32, -22, 16, 44, 7); ctx.fill();
    ctx.fillStyle = 'rgba(60,40,30,.08)'; rrect(ctx, -32, -22, 4, 44, 2); ctx.fill();
    ctx.save(); ctx.translate(-10.5, 0);
    ctx.fillStyle = 'rgba(60,40,30,.16)';
    ctx.beginPath(); ctx.moveTo(-22.5, 2); ctx.lineTo(-27.5, -9); ctx.lineTo(-17.5, -9); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-22.5, 2); ctx.lineTo(-27.5, 13); ctx.lineTo(-17.5, 13); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#56628f';
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(-24, 0); ctx.lineTo(-29.5, s * 11); ctx.quadraticCurveTo(-24, s * 12.5, -18.5, s * 11); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = wc.main;
    for (const [x, y] of [[-25.5, -7], [-22, -4.5], [-25.5, 7], [-22, 4.5]]) { ellipse(ctx, x, y, 1.1, 1.1); ctx.fill(); }
    ctx.fillStyle = '#46507a'; rrect(ctx, -27, -3, 6, 6, 2.5); ctx.fill();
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
    // green with cream stripes for Jonny, cream with pink stripes for Ellis.
    const her = tag === '#ffc2d5', main = her ? '#fff4ec' : '#5e8a6a', stripe = her ? wc.main : '#f3ead9';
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
  } else if (kind === 'swimring') {
    // Floating in a ring: it lies flat on the water round their middle, the body through the hole
    // and the head and back poking out either side, with a bright line where it meets the water.
    ctx.strokeStyle = 'rgba(255,255,255,.3)'; ctx.lineWidth = 16; ellipse(ctx, -27, 0, 35.5, 35.5); ctx.stroke();
    floatRing(-27, 0, 35.5, 11, tag === '#ffc2d5', wc);
  } else if (kind === 'cape') {
    // A red superhero cape spread out behind on the water, with a star on the back.
    const w = Math.sin(performance.now() / 500) * 1.5;
    ctx.fillStyle = 'rgba(60,40,30,.14)';
    ctx.beginPath(); ctx.moveTo(-22, -15); ctx.quadraticCurveTo(-38, -22, -56, -25 + w); ctx.quadraticCurveTo(-60, -12, -57, 0 - w); ctx.quadraticCurveTo(-60, 12, -56, 25 + w); ctx.quadraticCurveTo(-38, 22, -22, 15); ctx.closePath();
    ctx.save(); ctx.translate(2, 3); ctx.fill(); ctx.restore();
    ctx.fillStyle = '#d1544a'; ctx.fill();
    ctx.fillStyle = 'rgba(120,20,20,.18)';
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(-30, s * 10); ctx.quadraticCurveTo(-44, s * 13, -54, s * 15); ctx.lineTo(-54, s * 11); ctx.quadraticCurveTo(-44, s * 9, -30, s * 7); ctx.closePath(); ctx.fill(); }
    ctx.fillStyle = '#b8443c'; rrect(ctx, -27, -17, 8, 34, 4); ctx.fill();
    ctx.fillStyle = '#fff3d6'; ellipse(ctx, -41, 0, 7, 7); ctx.fill();
    ctx.save(); ctx.translate(-41, 0); ctx.rotate(-Math.PI / 2); ctx.fillStyle = wc.deep; starPath(0, 0.5, 5.4); ctx.fill(); ctx.restore();
  } else if (kind === 'ribbon') {
    // A sky-blue ribbon round the neck tied in a big bow at the back, with a little pink heart charm.
    ctx.fillStyle = '#a9c7ec'; rrect(ctx, -25, -22, 7, 44, 3.5); ctx.fill();
    ctx.save(); ctx.translate(-30, 0);
    ctx.fillStyle = '#8fb2dd';
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(0, s * 1); ctx.lineTo(-16, s * 9); ctx.lineTo(-13, s * 4); ctx.lineTo(-17, s * 2); ctx.closePath(); ctx.fill(); }
    ctx.fillStyle = 'rgba(60,40,30,.15)'; ellipse(ctx, 1, -7, 6, 9, -0.3); ctx.fill(); ellipse(ctx, 1, 9, 6, 9, 0.3); ctx.fill();
    ctx.fillStyle = '#a9c7ec'; ellipse(ctx, 0, -8.5, 6, 9, -0.3); ctx.fill(); ellipse(ctx, 0, 8.5, 6, 9, 0.3); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.ellipse(0, -8.5, 3.6, 6, -0.3, Math.PI * 0.9, Math.PI * 1.6); ctx.stroke();
    ctx.fillStyle = '#8fb2dd'; ellipse(ctx, 0, 0, 3.6, 3.6); ctx.fill();
    ctx.rotate(Math.PI / 2); heartPath(ctx, 0, 2, 4.2); ctx.fillStyle = wc.main; ctx.fill();
    ctx.restore();
  }
  ctx.restore();
};
// The same things in the picker, seen from the side, each sitting in the middle of its bubble.
const outfitIcon = (key, tag, t) => {
  const wc = wearColours(tag);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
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
    ctx.strokeStyle = wc.main; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.arc(0, 2, 13, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
    for (const s of [-1, 1]) fluff(s * 13, 4, 7.5, her ? '#fffaf5' : '#c9ad8c', her ? '#eadfe2' : '#a88d6e');
    return;
  }
  if (key === 'trapper') {
    ctx.translate(0, 4);
    for (const s of [-1, 1]) { ctx.fillStyle = '#f3ead9'; rrect(ctx, s * 13 - 4.5, -4, 9, 16, 4.5); ctx.fill(); }
    ctx.save(); ctx.beginPath(); ctx.ellipse(0, -1, 14, 15, 0, Math.PI, TAU); ctx.closePath(); ctx.clip();
    ctx.fillStyle = '#b8453a'; ctx.fillRect(-15, -17, 30, 17);
    ctx.fillStyle = 'rgba(40,20,25,.38)';
    for (let x = -13; x < 15; x += 6) ctx.fillRect(x, -17, 3, 17);
    for (let y = -15; y < 0; y += 6) ctx.fillRect(-15, y, 30, 3);
    ctx.restore();
    ctx.fillStyle = '#f3ead9'; rrect(ctx, -15, -4, 30, 6, 3); ctx.fill();
    ctx.fillStyle = wc.main; ellipse(ctx, 0, -16, 2.4, 2); ctx.fill();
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
  if (key === 'bobble') {
    ctx.translate(0, 8);
    ctx.fillStyle = '#f7f0e8';
    ctx.beginPath(); ctx.ellipse(0, -2, 15, 16, 0, Math.PI, TAU); ctx.closePath(); ctx.fill();
    ctx.fillStyle = wc.main; for (const y of [-9, -13.5]) { ctx.save(); ctx.beginPath(); ctx.ellipse(0, -2, 15, 16, 0, Math.PI, TAU); ctx.clip(); ctx.fillRect(-16, y, 32, 2.4); ctx.restore(); }
    ctx.fillStyle = '#efe3d8'; rrect(ctx, -16, -6, 32, 8, 4); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1.2;
    for (let x = -13; x <= 13; x += 3.25) { ctx.beginPath(); ctx.moveTo(x, -5); ctx.lineTo(x, 1); ctx.stroke(); }
    fluff(0, -20, 7.5, '#fffaf5', '#e8dde0');
    return;
  }
  if (key === 'headscarf') {
    ctx.translate(0, -1);
    ctx.fillStyle = '#bf3f4c';
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 14, -7); ctx.lineTo(s * 20, -12); ctx.lineTo(s * 18, -4); ctx.closePath(); ctx.fill(); }
    ctx.fillStyle = '#d9505c';
    ctx.beginPath(); ctx.moveTo(-16, -7); ctx.lineTo(16, -7); ctx.lineTo(0, 13); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#bf3f4c'; rrect(ctx, -16.5, -9, 33, 4, 2); ctx.fill();
    let k = 0;
    for (const [x, y] of [[-9, -2], [-3, -2], [3, -2], [9, -2], [-6, 3], [0, 3], [6, 3], [-3, 8], [3, 8]]) {
      k++; ctx.fillStyle = k % 3 === 0 ? wc.main : 'rgba(255,255,255,.9)'; ellipse(ctx, x, y, 1.7, 1.7); ctx.fill();
    }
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
  if (key === 'goggles' || key === 'snorkel') {
    const snork = key === 'snorkel';
    ctx.strokeStyle = snork ? '#ffd23f' : her ? wc.main : '#3a3544'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-20, 1); ctx.lineTo(20, 1); ctx.stroke();
    const g = ctx.createLinearGradient(-15, 0, 15, 0);
    if (snork) { g.addColorStop(0, 'rgba(160,225,240,.9)'); g.addColorStop(1, 'rgba(120,200,225,.9)'); }
    else if (her) { g.addColorStop(0, '#ffc0d8'); g.addColorStop(0.5, '#d9b3ff'); g.addColorStop(1, '#a58bf0'); }
    else { g.addColorStop(0, '#ffb347'); g.addColorStop(0.5, '#ff7a6b'); g.addColorStop(1, '#8e6ad8'); }
    ctx.fillStyle = g; rrect(ctx, -15, -7, 30, 15, 7); ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = snork ? '#ffd23f' : her ? '#fff' : '#2e2836'; rrect(ctx, -15, -7, 30, 15, 7); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(-10, -3); ctx.lineTo(-3, -4); ctx.stroke();
    if (snork) {
      ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.moveTo(16, 2); ctx.quadraticCurveTo(21, 0, 20, -10); ctx.lineTo(20, -17); ctx.stroke();
      ctx.fillStyle = '#ff8a3d'; rrect(ctx, 17.5, -21, 5, 5, 2); ctx.fill();
    }
    return;
  }
  if (key === 'moustache') {
    for (const s of [-1, 1]) {
      ctx.fillStyle = '#4a3123';
      ctx.beginPath(); ctx.moveTo(0, -2); ctx.bezierCurveTo(s * 7, -4.5, s * 13, -3, s * 15, 2); ctx.bezierCurveTo(s * 16, 5.5, s * 12, 6.5, s * 11, 3.5);
      ctx.bezierCurveTo(s * 10, 1.5, s * 6, 2.5, 0, 3); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,.22)'; ellipse(ctx, -6, -1.5, 3.5, 1, -0.1); ctx.fill(); ellipse(ctx, 6, -1.5, 3.5, 1, 0.1); ctx.fill();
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
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; ctx.fillStyle = wc.main; ellipse(ctx, -9 + Math.cos(a) * 1.8, -4 + Math.sin(a) * 1.8, 1.5, 1.5); ctx.fill(); }
    return;
  }
  if (key === 'gown') {
    ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.strokeStyle = 'rgba(220,200,215,.9)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(-3, -21); ctx.quadraticCurveTo(-16, -10, -19, 12); ctx.lineTo(-15, 13); ctx.quadraticCurveTo(-11, -6, -3, -17); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fffbf8';
    ctx.beginPath(); ctx.moveTo(-6, -18); ctx.lineTo(6, -18); ctx.lineTo(7.5, -5); ctx.quadraticCurveTo(17, 8, 20, 19); ctx.lineTo(-20, 19); ctx.quadraticCurveTo(-17, 8, -7.5, -5); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(232,205,218,.95)'; for (let x = -18; x <= 18; x += 4) { ellipse(ctx, x, 18.5, 1.3, 1.3); ctx.fill(); }
    ctx.fillStyle = wc.main; ctx.fillRect(-7.5, -7, 15, 3.5);
    for (const s of [-1, 1]) { ellipse(ctx, s * 3.5, -5.3, 3, 2.2, s * 0.4); ctx.fill(); }
    ctx.fillStyle = wc.deep; ellipse(ctx, 0, -5.3, 1.4, 1.4); ctx.fill();
    return;
  }
  if (key === 'gum') {
    // A big pink bubblegum bubble with a shine.
    const g = ctx.createRadialGradient(-5, -5, 1, 0, 0, 15);
    g.addColorStop(0, '#ffd6e8'); g.addColorStop(0.7, '#ff9cc8'); g.addColorStop(1, '#f77fb3');
    ctx.fillStyle = g; ellipse(ctx, 1, 1, 14, 14); ctx.fill();
    ctx.strokeStyle = 'rgba(214,80,140,.45)'; ctx.lineWidth = 1.2; ellipse(ctx, 1, 1, 14, 14); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(1, 1, 9.5, Math.PI * 1.1, Math.PI * 1.45); ctx.stroke();
    ctx.fillStyle = '#fff'; ellipse(ctx, 7, -6, 1.4, 1.4); ctx.fill();
    return;
  }
  if (key === 'scarf') {
    const main = her ? '#fff4ec' : '#5e8a6a', stripe = her ? wc.main : '#f3ead9';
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
  if (key === 'cape') {
    ctx.translate(0, -2);
    ctx.fillStyle = '#d1544a';
    ctx.beginPath(); ctx.moveTo(-7, -12); ctx.lineTo(7, -12); ctx.quadraticCurveTo(14, 4, 18, 16); ctx.quadraticCurveTo(9, 13, 0, 17); ctx.quadraticCurveTo(-9, 13, -18, 16); ctx.quadraticCurveTo(-14, 4, -7, -12); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#b8443c'; rrect(ctx, -9, -15, 18, 5, 2.5); ctx.fill();
    ctx.fillStyle = '#fff3d6'; ellipse(ctx, 0, 3, 6.5, 6.5); ctx.fill();
    ctx.fillStyle = wc.deep; starPath(0, 3.5, 5); ctx.fill();
    return;
  }
  if (key === 'ribbon') {
    ctx.translate(0, -2);
    ctx.fillStyle = '#8fb2dd';
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 1, 0); ctx.lineTo(s * 9, 16); ctx.lineTo(s * 4, 13); ctx.lineTo(s * 2, 17); ctx.closePath(); ctx.fill(); }
    ctx.fillStyle = '#a9c7ec'; ellipse(ctx, -9, -3, 9, 6.5, 0.3); ctx.fill(); ellipse(ctx, 9, -3, 9, 6.5, -0.3); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(-9, -3, 5.5, 3.5, 0.3, Math.PI * 1.1, Math.PI * 1.7); ctx.stroke();
    ctx.fillStyle = '#8fb2dd'; ellipse(ctx, 0, -2, 4, 4.5); ctx.fill();
    heartPath(ctx, 0, 4.5, 4.2); ctx.fillStyle = wc.main; ctx.fill();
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
  if (key === 'bandana') {
    ctx.translate(0, -1);
    ctx.fillStyle = '#6a8cc0';
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 14, -7); ctx.lineTo(s * 20, -12); ctx.lineTo(s * 18, -4); ctx.closePath(); ctx.fill(); }
    ctx.fillStyle = '#7c9fd2';
    ctx.beginPath(); ctx.moveTo(-16, -7); ctx.lineTo(16, -7); ctx.lineTo(0, 13); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#6a8cc0'; rrect(ctx, -16.5, -9, 33, 4, 2); ctx.fill();
    let k = 0;
    for (const [x, y] of [[-9, -2], [-3, -2], [3, -2], [9, -2], [-6, 3], [0, 3], [6, 3], [-3, 8], [3, 8]]) {
      k++; ctx.fillStyle = k % 3 === 0 ? wc.main : 'rgba(255,255,255,.85)'; ellipse(ctx, x, y, 1.3, 1.3); ctx.fill();
    }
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
      ctx.fillStyle = '#e8dce4'; ellipse(ctx, x + 0.6, y + 0.7, 2.7, 2.7); ctx.fill();
      ctx.fillStyle = '#fffaf5'; ellipse(ctx, x, y, 2.5, 2.5); ctx.fill();
    }
    heartPath(ctx, 0, 12.5, 6); ctx.fillStyle = wc.deep; ctx.fill();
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
  if (key === 'flower') {
    ctx.fillStyle = '#8fcf72'; ellipse(ctx, 8, 6, 6, 2.6, 0.5); ctx.fill();
    ctx.fillStyle = '#ffe99a';
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + 0.3; ellipse(ctx, Math.cos(a) * 7, Math.sin(a) * 7, 6.2, 5, a); ctx.fill(); }
    ctx.fillStyle = '#fff8dc';
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + 0.3; ellipse(ctx, Math.cos(a) * 6, Math.sin(a) * 6, 2.8, 2.1, a); ctx.fill(); }
    ctx.fillStyle = wc.main; ellipse(ctx, 0, 0, 4, 4); ctx.fill();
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
  if (key === 'catears') {
    ctx.translate(0, 5);
    ctx.strokeStyle = '#4a4152'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(0, 8, 15, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    for (const s of [-1, 1]) {
      ctx.fillStyle = '#4a4152';
      ctx.beginPath(); ctx.moveTo(s * 3, -5.5); ctx.lineTo(s * 8, -18); ctx.lineTo(s * 13.5, -3); ctx.closePath(); ctx.fill();
      ctx.fillStyle = wc.main;
      ctx.beginPath(); ctx.moveTo(s * 5.5, -6); ctx.lineTo(s * 8, -13.5); ctx.lineTo(s * 11, -5); ctx.closePath(); ctx.fill();
    }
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
  if (key === 'clips') {
    ctx.rotate(-0.35);
    ctx.fillStyle = '#efe7ef'; rrect(ctx, -16, -7, 15, 3.6, 1.8); ctx.fill(); rrect(ctx, 1, 4, 15, 3.6, 1.8); ctx.fill();
    ctx.fillStyle = '#ffd84d'; starPath(-5, -5.2, 7); ctx.fill();
    heartPath(ctx, 6, 9.5, 7); ctx.fillStyle = '#ff8fb3'; ctx.fill();
    return;
  }
};
// A pastel suitcase with a strap, a handle and a couple of travel stickers; while one of you is
// flying, its luggage tag in your colour gives a little flutter.
const drawSuitcase = (t) => {
  const { x, y } = SUITCASE;
  const up = ['Jonny', 'Ellis'].find((n) => airborne(n)), tagCol = up ? capyNamed(up)?.tag : null;
  softShadow(x + 5, y + 9, 30, 24, 0.55);
  ctx.save();
  ctx.translate(x, y); ctx.rotate(-0.12); ctx.scale(1.3, 1.3);
  ctx.strokeStyle = '#c98f62'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-6, -14); ctx.quadraticCurveTo(-6, -20, 0, -20); ctx.quadraticCurveTo(6, -20, 6, -14); ctx.stroke();
  ctx.fillStyle = '#9fd8c4'; rrect(ctx, -18, -14, 36, 27, 6); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.35)'; rrect(ctx, -16, -12, 32, 6, 3); ctx.fill();
  ctx.fillStyle = '#7cc1aa'; ctx.fillRect(-9, -14, 3.6, 27); ctx.fillRect(5.4, -14, 3.6, 27);
  ctx.fillStyle = '#ffd84d'; starPath(-13, 6, 4.2); ctx.fill();
  ctx.fillStyle = '#ff8fb1'; heartPath(ctx, 12.5, 4, 5); ctx.fill();
  ctx.fillStyle = '#fff'; ellipse(ctx, 0, 2, 3.2, 3.2); ctx.fill();
  ctx.fillStyle = '#8cc4ee'; ellipse(ctx, 0, 2, 1.7, 1.7); ctx.fill();
  ctx.fillStyle = '#c98f62'; rrect(ctx, -15, 12, 5, 3.5, 1.5); ctx.fill(); rrect(ctx, 10, 12, 5, 3.5, 1.5); ctx.fill();
  if (tagCol) {
    ctx.save(); ctx.translate(6, -16); ctx.rotate(0.5 + Math.sin(t * 3) * 0.18);
    ctx.strokeStyle = '#c98f62'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 6); ctx.stroke();
    ctx.fillStyle = tagCol; rrect(ctx, -3.5, 6, 7, 10, 2); ctx.fill();
    ctx.fillStyle = '#fff'; ellipse(ctx, 0, 8.4, 0.9, 0.9); ctx.fill();
    ctx.restore();
  }
  ctx.restore();
};
const drawWardrobe = (t) => {
  const { x, y } = WARDROBE;
  softShadow(x + 6, y + 10, 32, 40, 0.6);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1.4, 1.4);
  ctx.fillStyle = '#d9a273'; rrect(ctx, -17, -26, 34, 7, 3.5); ctx.fill();
  ctx.fillStyle = '#ecc195'; rrect(ctx, -15, -21, 30, 40, 5); ctx.fill();
  ctx.fillStyle = '#d9a273'; rrect(ctx, -13, 17, 5, 5, 2); ctx.fill(); rrect(ctx, 8, 17, 5, 5, 2); ctx.fill();
  ctx.strokeStyle = '#c98f62'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(0, -19); ctx.lineTo(0, 17); ctx.stroke();
  rrect(ctx, -12, -18, 24, 33, 3.5); ctx.stroke();
  ctx.fillStyle = '#fff3c4'; ellipse(ctx, -3, -1, 1.8, 1.8); ctx.fill(); ellipse(ctx, 3, -1, 1.8, 1.8); ctx.fill();
  // A scarf end caught in the door.
  ctx.save(); ctx.translate(2, 6); ctx.rotate(0.3 + Math.sin(t * 1.4) * 0.06);
  ctx.fillStyle = '#ff8f7e'; rrect(ctx, -2, 0, 7, 15, 3.5); ctx.fill();
  ctx.fillStyle = '#fff1df'; ctx.fillRect(-2, 7, 7, 3);
  ctx.restore();
  ctx.fillStyle = '#ff8fb1'; heartPath(ctx, 0, -22.5, 4); ctx.fill();
  ctx.restore();
};
