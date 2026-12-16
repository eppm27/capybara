// ---------- Dress-up: a little wardrobe on the rocks, and both phones see what's worn ----------
// Each has a wardrobe of their own, Jonny's a little more boyish and Ellis's a little more girly, with
// the festive things in both: one thing on the head, one on the face, one at the neck and one to wear.
// Each thing says what weather it suits (hot, mild, cold, rain or snow, or any); what suits today's
// weather, and anything festive in its season, comes first.
const WARDROBE = onLayout({ x: 46, y: 300, hit: 54 });
const WARDROBES = {
  Jonny: [
    ['beanie', 'head', 'cold snow mild'], ['cap', 'head', 'hot mild'], ['bucket', 'head', 'hot mild rain'], ['chef', 'head', 'any'],
    ['headphones', 'head', 'any'], ['souwester', 'head', 'rain'], ['umbrella', 'head', 'rain'], ['earmuffs', 'head', 'cold snow'],
    ['santa', 'head', 'any'], ['antlers', 'head', 'any'], ['witch', 'head', 'any'], ['party', 'head', 'any'], ['mortarboard', 'head', 'any'], ['tophat', 'head', 'any'], ['luckycap', 'head', 'any'], ['nonla', 'head', 'hot mild rain'], ['gaungbaung', 'head', 'any'],
    ['sunglasses', 'face', 'hot mild'], ['specs', 'face', 'any'], ['snorkel', 'face', 'hot'], ['goggles', 'face', 'snow'], ['thanaka', 'face', 'hot mild'], ['sleepmask', 'face', 'any'],
    ['bowtie', 'neck', 'any'], ['scarf', 'neck', 'cold snow rain'], ['lei', 'neck', 'hot'], ['swimring', 'neck', 'hot'], ['lights', 'neck', 'any'],
    ['pjs', 'body', 'any'], ['trunks', 'body', 'hot'], ['jumper', 'body', 'any'], ['lunartop', 'body', 'any'], ['aodai', 'body', 'any'], ['longyi', 'body', 'any'], ['gradgown', 'body', 'any'], ['tux', 'body', 'any'],
  ],
  Ellis: [
    ['bow', 'head', 'any'], ['sunhat', 'head', 'hot'], ['beret', 'head', 'mild cold'], ['crown', 'head', 'hot mild'], ['bunny', 'head', 'mild'],
    ['umbrella', 'head', 'rain'], ['earmuffs', 'head', 'cold snow'], ['bobble', 'head', 'cold snow'],
    ['santa', 'head', 'any'], ['antlers', 'head', 'any'], ['witch', 'head', 'any'], ['party', 'head', 'any'], ['mortarboard', 'head', 'any'], ['tiara', 'head', 'any'], ['buns', 'head', 'any'], ['nonla', 'head', 'hot mild rain'], ['padauk', 'head', 'hot mild'],
    ['hearts', 'face', 'hot mild'], ['specs', 'face', 'any'], ['snorkel', 'face', 'hot'], ['goggles', 'face', 'snow'], ['stars', 'face', 'any'], ['thanaka', 'face', 'hot mild'], ['sleepmask', 'face', 'any'],
    ['pearls', 'neck', 'any'], ['scarf', 'neck', 'cold snow rain'], ['lei', 'neck', 'hot'], ['swimring', 'neck', 'hot'], ['lights', 'neck', 'any'],
    ['pjs', 'body', 'any'], ['swimsuit', 'body', 'hot'], ['jumper', 'body', 'any'], ['qipao', 'body', 'any'], ['aodai', 'body', 'any'], ['htamein', 'body', 'any'], ['gradgown', 'body', 'any'], ['gown', 'body', 'any'],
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
// What's put on stays on until it's changed, except a few things that tidy themselves away:
//  - pyjamas and the sleep mask come off at 9 in the morning where the wearer is;
//  - the festive things stay till their season's over (the Christmas ones till Boxing Day is done,
//    the witch's hat till Halloween is, the Lunar New Year clothes and hats till the Lantern Festival is); put on any other time, they come off at midnight, like the
//    party hat;
//  - rain and cold things come off once the weather where the wearer is stops calling for them.
// Only their own wardrobe counts.
const MORNING_HOUR = 9;
// Each season as [month from 0, first day, last day].
const FESTIVE_DAYS = { christmas: [11, 1, 26], halloween: [9, 15, 31] };
const SEASONAL = { santa: 'christmas', antlers: 'christmas', lights: 'christmas', jumper: 'christmas', witch: 'halloween', lunartop: 'lunar', qipao: 'lunar', aodai: 'lunar', luckycap: 'lunar', buns: 'lunar' };
const nextMorning = () => { const d = new Date(); d.setHours(MORNING_HOUR, 0, 0, 0); if (d <= new Date()) d.setDate(d.getDate() + 1); return d.getTime(); };
const nextMidnight = () => { const d = new Date(); d.setHours(24, 0, 0, 0); return d.getTime(); };
// Lunar New Year moves every year, so its season is worked out from its date (in festivals.js, read
// only once everything's loaded): from its eve to the Lantern Festival, fifteen days in.
const lunarSeasonEnd = () => {
  const d = new Date(), y = d.getFullYear();
  const day = typeof LUNAR_NEW_YEAR === 'undefined' ? null : LUNAR_NEW_YEAR[y];
  if (!day) return null;
  const first = new Date(y, day[0] - 1, day[1] - 1), end = new Date(y, day[0] - 1, day[1] + 15);
  return d >= first && d < end ? end.getTime() : null;
};
// When a festive thing's season ends, if it's in season now.
const seasonEnd = (key) => {
  if (SEASONAL[key] === 'lunar') return lunarSeasonEnd();
  const s = FESTIVE_DAYS[SEASONAL[key]], d = new Date();
  if (!s || d.getMonth() !== s[0] || d.getDate() < s[1] || d.getDate() > s[2]) return null;
  return new Date(d.getFullYear(), s[0], s[2] + 1).getTime();
};
// When one thing put on now comes off by itself, if it does.
const offFor = (key) => {
  if (key === 'pjs' || key === 'sleepmask') return nextMorning();
  if (SEASONAL[key] || key === 'party') return seasonEnd(key) || nextMidnight();
  return null;
};
// The weather things, and what they need. They stay at least a little while after being put on,
// whatever the sky's doing, so one put on for fun doesn't vanish straight away.
const WEATHER_WEAR = { umbrella: 'rain', souwester: 'rain', earmuffs: 'cold' };
const WEATHER_GRACE_MS = 2 * 3600e3;
const RAINY = (code) => (code >= 51 && code <= 67) || (code >= 80 && code <= 82) || code >= 95;
// Does the weather where they are still call for it? Unsure (no forecast lately) counts as yes.
const weatherCalls = (needs, name) => {
  const w = name === me && typeof myForecast !== 'undefined' && myForecast ? myForecast : typeof forecasts !== 'undefined' ? forecasts[name] : null;
  if (!w || !w.now || Date.now() - (w.at || 0) > 3 * 3600e3) return true;
  if (needs === 'cold') return (w.now.feels ?? w.now.temp ?? 99) <= 12;
  const soon = (w.hours || []).filter((h) => h.at > Date.now() - 3600e3 && h.at < Date.now() + 3 * 3600e3);
  return RAINY(w.now.code) || soon.some((h) => RAINY(h.code) || (h.rain || 0) >= 50);
};
const stillOn = (o, slot, key, name) => {
  if (Number.isFinite(o.until) && Date.now() >= o.until) return false;
  if (Number.isFinite(o.off?.[slot]) && Date.now() >= o.off[slot]) return false;
  const needs = WEATHER_WEAR[key];
  return !needs || Date.now() - (o.on?.[slot] || 0) < WEATHER_GRACE_MS || weatherCalls(needs, name);
};
const outfitOf = (name) => {
  const o = outfits[name] || {}, mine = WARDROBES[name] || [], worn = {};
  for (const slot of SLOTS) worn[slot] = mine.some((i) => i.slot === slot && i.key === o[slot]) && stillOn(o, slot, o[slot], name) ? o[slot] : null;
  return worn;
};
// What's worn, with when each was put on and comes off, ready to send.
const outfitToSend = (worn, was = {}) => {
  const next = { ...worn, on: {}, off: {} };
  for (const slot of SLOTS) {
    if (!worn[slot]) continue;
    const same = was[slot] === worn[slot];
    next.on[slot] = same && Number.isFinite(was.on?.[slot]) ? was.on[slot] : Date.now();
    const off = same && Number.isFinite(was.off?.[slot]) ? was.off[slot] : offFor(worn[slot]);
    if (off) next.off[slot] = off;
  }
  return next;
};
const sendOutfit = (next) => api('outfit', next).catch((err) => { if (err.reason === 'offline') queue('outfit', { ...next, at: Date.now() }); });
// Something of yours that's come off by itself (it's morning, or the rain's stopped) is taken off
// for good here, so it doesn't come back with the next shower.
const tidyOutfit = () => {
  if (!paired() || !me || outbox().outfit) return;
  const o = outfits[me] || {}, worn = outfitOf(me);
  if (!SLOTS.some((slot) => o[slot] && !worn[slot])) return;
  outfits[me] = outfitToSend(worn, o);
  saved.set('outfits', JSON.stringify(outfits));
  sendOutfit(outfits[me]);
};
setInterval(() => { if (document.visibilityState === 'visible') tidyOutfit(); }, 60e3);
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
  tidyOutfit();
};
const toggleOutfit = (item) => {
  const worn = outfitOf(me);
  worn[item.slot] = worn[item.slot] === item.key ? null : item.key;
  const next = outfitToSend(worn, outfits[me] || {});
  outfits[me] = next;
  saved.set('outfits', JSON.stringify(outfits));
  const c = capyNamed(me), h = headPoint(c), t = now();
  c.happy = 1;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU, v = rand(40, 70);
    sparkles.push({ ...viewAt(h, 0, -(10)), vx: Math.cos(a) * v, vy: Math.sin(a) * v, age: 0 });
  }
  if (navigator.vibrate) navigator.vibrate(10);
  sendOutfit(next);
  renderSkies();
  if (reduce) draw(t);
};
const choose = (spot) => {
  setMood(spot.item.key);
  picker = null;
};
// The wardrobe panel. Each piece is a round button with its picture, drawn by the same code as the
// spring itself; what's in season or suits today's weather comes first in each row.
const WEAR_NAMES = {
  beanie: 'Beanie', cap: 'Cap', bucket: 'Bucket hat', chef: "Chef's hat", headphones: 'Headphones', souwester: 'Rain hat',
  umbrella: 'Umbrella', earmuffs: 'Earmuffs', santa: 'Christmas hat', antlers: 'Antlers', witch: "Witch's hat", party: 'Party hat', mortarboard: 'Graduation cap',
  tophat: 'Top hat', nonla: 'Conical hat', luckycap: 'Lucky cap', buns: 'Lucky buns', gaungbaung: 'Gaung baung', padauk: 'Padauk flowers', bow: 'Bow', sunhat: 'Sun hat', beret: 'Beret', crown: 'Flower crown', bunny: 'Bunny ears', bobble: 'Bobble hat',
  tiara: 'Tiara', sunglasses: 'Sunglasses', specs: 'Round glasses', goggles: 'Ski goggles', hearts: 'Heart glasses',
  stars: 'Star stickers', thanaka: 'Thanaka', sleepmask: 'Sleep mask', snorkel: 'Snorkel mask', bowtie: 'Bow tie', scarf: 'Scarf', lei: 'Flower necklace', swimring: 'Swim ring',
  pearls: 'Pearls', lights: 'Christmas lights', pjs: 'Pyjamas', trunks: 'Board shorts', swimsuit: 'Bikini', jumper: 'Christmas jumper', lunartop: 'Lunar New Year top', qipao: 'Qipao', aodai: 'Áo dài', longyi: 'Longyi', htamein: 'Htamein', gradgown: 'Graduation gown', tux: 'Wedding suit', gown: 'Wedding dress',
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
    // In season first, then what suits the weather, and festive things out of season last.
    const suits = (i) => (seasonEnd(i.key) ? -1 : SEASONAL[i.key] ? 2 : i.w.includes(w) ? 0 : 1);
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
