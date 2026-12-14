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

// What each thing looks like is drawn in js/spring/outfits.js.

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
