// ---------- Below the spring: the weather where you are, and trains between your places ----------
// Only on an upright phone, under the spring. Each phone shares its own forecast through the server,
// with just a rough area (about 50 km): together it's one card for the both of you, and when one of
// you is away it splits in two, so you can see the weather where the other one is.
const skiesBox = document.getElementById('skies'), tripsBox = document.getElementById('trips');
const SKY_KINDS = [
  [[0, 1], 'sun', 'Sunny'], [[2], 'part', 'Partly cloudy'], [[3], 'cloud', 'Cloudy'], [[45, 48], 'fog', 'Foggy'],
  [[51, 53, 55, 56, 57], 'rain', 'Drizzle'], [[61, 63, 65, 66, 67], 'rain', 'Rain'], [[80, 81, 82], 'rain', 'Showers'],
  [[71, 73, 75, 77, 85, 86], 'snow', 'Snow'], [[95, 96, 99], 'storm', 'Storms'],
];
const skyOf = (code) => { const k = SKY_KINDS.find(([codes]) => codes.includes(code)); return k ? { icon: k[1], word: k[2] } : { icon: 'cloud', word: 'Cloudy' }; };
// Small pastel pictures for each kind of weather, drawn like the cards' other little pictures: flat
// shapes, no outlines. A cloud is pale on top with a soft lilac underside (the same cloud twice, the
// top one lifted a little); the sun is yellow dots round a yellow middle; the moon a flat crescent.
const CLOUD_PATH = 'M10 26a7 7 0 0 1 1-13.9A9 9 0 0 1 28.5 10a7.5 7.5 0 1 1 2 15.9H10z';
const CLOUD = (top, belly, y = 0, fit = '') => `<g transform="translate(-1 ${y + 1})${fit}"><path d="${CLOUD_PATH}" fill="${belly}"/>`
  + `<path d="${CLOUD_PATH}" transform="translate(0 -2.2)" fill="${top}"/></g>`;
const SUN = (cx, cy, r) => `<g fill="#ffd36e">${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const a = (i * Math.PI) / 4; return `<circle cx="${(cx + Math.cos(a) * (r + 4.5)).toFixed(1)}" cy="${(cy + Math.sin(a) * (r + 4.5)).toFixed(1)}" r="1.8"/>`; }).join('')}<circle cx="${cx}" cy="${cy}" r="${r}" fill="#ffc94d"/></g>`;
const MOON = (cx, cy, r) => `<path d="M${cx + r * 0.35} ${cy - r}a${r} ${r} 0 1 0 ${r * 0.65} ${r * 1.6}a${r * 0.8} ${r * 0.8} 0 0 1 -${r * 0.65} -${r * 1.6}z" fill="#ffdf8a"/>`;
// A clear night: the moon and two little stars.
const NIGHT_STARS = '<g fill="#ffe7a3"><path d="M31 9.5l.9 2 2 .9-2 .9-.9 2-.9-2-2-.9 2-.9z"/><circle cx="29" cy="27" r="1.3"/></g>';
// Partly cloudy: a smaller cloud low on the right, so the sun (or moon) shows above it.
const SMALL_CLOUD = ' translate(5 6.5) scale(.86)';
// On the lilac day chips a cloud's top is white, so it stands out from the chip.
const skyIcon = (code, night = false, chip = false) => {
  const kind = skyOf(code).icon;
  const top = (c) => (chip ? '#ffffff' : c);
  const inner = kind === 'sun' ? (night ? MOON(18, 20, 10) + NIGHT_STARS : SUN(20, 20, 8))
    : kind === 'part' ? (night ? MOON(14, 13, 8) : SUN(13.5, 13.5, 7)) + CLOUD(top('#f3eefc'), '#dcd1f3', 0, SMALL_CLOUD)
    : kind === 'cloud' ? CLOUD(top('#efe9fa'), '#d6caf1')
    : kind === 'fog' ? CLOUD(top('#efe9fa'), '#d6caf1', -1.5) + '<path d="M8 32h22M12 36.5h18" stroke="#dcd1f3" stroke-width="2.4" stroke-linecap="round"/>'
    : kind === 'rain' ? CLOUD(top('#ece8fa'), '#d2caef', -2) + '<path d="M13 31l-2 5M20 31l-2 5M27 31l-2 5" stroke="#8cc4ee" stroke-width="2.4" stroke-linecap="round"/>'
    : kind === 'snow' ? CLOUD(top('#f1eefb'), '#d9d3f2', -2) + '<g fill="#b9d8f2"><circle cx="13" cy="32.5" r="2"/><circle cx="20" cy="35.5" r="2"/><circle cx="27" cy="32.5" r="2"/></g>'
    : CLOUD('#ddd3f0', '#c2b5e2', -2) + '<path d="M21 27l-4 6h4l-2 5.5 6-8h-4l2-3.5z" fill="#ffd36e"/>';
  return `<svg viewBox="0 0 40 40" aria-hidden="true">${inner}</svg>`;
};
const deg = (v) => (Number.isFinite(v) ? `${Math.round(v)}°` : '');
// One gentle line for the day: the most useful thing to know, or nothing.
const nudgeFor = (d) => {
  if (!d) return null;
  const kind = skyOf(d.code).icon;
  if (kind === 'storm') return { kind: 'storm', text: 'stormy', said: 'Storms' };
  if (kind === 'snow') return { kind: 'cold', text: 'snowy', said: 'Snow, rug up' };
  if ((d.rain ?? 0) >= 50 || kind === 'rain') return { kind: 'rain', text: 'rainy', said: 'Take an umbrella' };
  if ((d.uv ?? 0) >= 6) return { kind: 'sun', text: 'strong sun', said: 'Sunscreen' };
  if ((d.max ?? 0) >= 34) return { kind: 'hot', text: 'sip sip', said: 'Hot, drink water' };
  if ((d.min ?? 99) <= 5) return { kind: 'cold', text: 'chilly early', said: 'Rug up early' };
  return null;
};
// The detailed hints: when the rain comes, when the sun's strongest, how hot it feels, wind, and how
// cool the evening gets, worked out from the hour-by-hour forecast. Times are local to the forecast.
// A time of day from hours (13.5 is 1:30pm), to the nearest 10 minutes.
const hourWord = (t) => {
  const m10 = Math.round((t * 60) / 10) * 10, h = Math.floor(m10 / 60) % 24, m = m10 % 60;
  if (!m && h === 0) return 'midnight';
  if (!m && h === 12) return 'midday';
  return `${h % 12 || 12}${m ? `:${String(m).padStart(2, '0')}` : ''}${h < 12 ? 'am' : 'pm'}`;
};
// The same, short for a tip (the picture says what it's about): 8:30, 3, 12.
const hourShort = (t) => hourWord(t).replace(/am|pm/, '').replace(/midday|midnight/, '12');
const hintsFor = (d, today, hourNow) => {
  if (!d) return [];
  if (d.uvPeak === undefined) { const old = nudgeFor(d); return old ? [old] : []; }
  // Each tip: its kind (for the picture and colour), a few words, and the whole of it said out loud.
  const out = [], kind = skyOf(d.code).icon;
  const ahead = (to) => !today || to === null || to === undefined || to > hourNow;
  const r0 = Math.round(d.rainFrom ?? -1), r1 = Math.round(d.rainTo ?? -1), rp = Math.round(d.rainPeak ?? 0);
  if (rp >= 40 && r1 > 0 && ahead(r1)) {
    const k = kind === 'storm' ? 'storm' : 'rain', what = k === 'storm' ? 'Storms' : 'Umbrella';
    if (r1 - r0 >= 12) out.push({ kind: k, text: 'all day', said: `${what} all day` });
    else if (today && r0 <= hourNow) out.push({ kind: k, text: `till ${hourShort(r1)}`, said: `${what} till ${hourWord(r1)}` });
    else out.push({ kind: k, text: `from ${hourShort(r0)}`, said: `${what} from ${hourWord(r0)}` });
  }
  // Sun protection the way the Bureau of Meteorology times it: whenever UV is 3 or more.
  const u0 = d.uvFrom ?? -1, u1 = d.uvTo ?? -1, up = Math.round(d.uvPeak ?? 0), uh = d.uvHour;
  if (up >= 3 && u1 > 0 && ahead(u1)) {
    out.push({ kind: 'sun', text: `${hourShort(u0)}–${hourShort(u1)}`, said: `Sunscreen ${hourWord(u0)} to ${hourWord(u1)}` });
  }
  const f = Math.round(d.feels ?? -99), fh = d.hotHour;
  if (f >= 34 && Number.isFinite(fh) && ahead(fh + 1)) out.push({ kind: 'hot', text: 'sip sip', said: 'Hot, drink water' });
  const g = Math.round(d.gust ?? 0);
  if (g >= 60 && Number.isFinite(d.gustHour) && ahead(d.gustHour + 1)) out.push({ kind: 'wind', text: `gusts at ${hourShort(d.gustHour)}`, said: `Windy at ${hourWord(d.gustHour)}` });
  const eve = Math.round(d.eve ?? 99);
  if (eve <= 12 && (d.max ?? eve) - eve >= 8 && ahead(22)) out.push({ kind: 'cold', text: 'snuggly tonight', said: 'Layer up tonight' });
  if ((d.min ?? 99) <= 5 && !today) out.push({ kind: 'cold', text: 'chilly early', said: 'Rug up early' });
  // Only the one that matters most: rain, then sun, then heat, wind and cold.
  return out.slice(0, 1);
};
// The tips' little pictures, drawn like the cards' other little pictures: flat shapes, no outlines.
// A cloud is the same shape twice: a lilac underside, and a white top lifted a little.
const TIP_CLOUD = 'M5.6 14.2a3.4 3.4 0 0 1 .2-6.8 4.4 4.4 0 0 1 8.5.9 3 3 0 0 1 .2 5.9z';
const TIP_PUFF = (d, belly) => `<path d="${d}" fill="${belly}"/><path d="${d}" transform="translate(0 -1.2)" fill="#fff"/>`;
const TIP_ICONS = {
  // A pink sunscreen bottle: a deeper pink cap, a cream label with a little sun on it.
  sun: '<rect x="7.2" y="1.4" width="5.6" height="4.4" rx="1.3" fill="#d97ea2"/><rect x="4.6" y="5" width="10.8" height="13.6" rx="3.4" fill="#f6b3cb"/><rect x="6.4" y="8.6" width="7.2" height="6.8" rx="1.8" fill="#fff6f1"/><circle cx="10" cy="12" r="1.9" fill="#ffc94d"/>',
  // A pink umbrella with a scalloped edge, a lighter middle panel and a hooked handle.
  rain: '<path d="M10 10.6v5.6a1.8 1.8 0 0 1-3.6 0" fill="none" stroke="#d97ea2" stroke-width="1.6" stroke-linecap="round"/>'
    + '<path d="M2.2 11a7.8 7.8 0 0 1 15.6 0q-1.95-1.5-3.9 0-1.95-1.5-3.9 0-1.95-1.5-3.9 0-1.95-1.5-3.9 0z" fill="#f6b3cb"/>'
    + '<path d="M10 3.2c-1.9 1.9-2.6 4.6-2.1 7.8q1.05-1.1 2.1-.6 1.05-.5 2.1.6c.5-3.2-.2-5.9-2.1-7.8z" fill="#f9c9da"/>'
    + '<circle cx="10" cy="2.6" r="1.1" fill="#d97ea2"/>',
  // A white cloud with a yellow lightning bolt.
  storm: `<path d="M10.8 12.6 8 17h2.6l-1.2 2.8 3.9-4.8h-2.6l1.5-2.4z" fill="#ffc94d"/>${TIP_PUFF(TIP_CLOUD, '#c9b7f7')}`,
  // A blue water drop with a little shine.
  hot: '<path d="M10 2.2c3.6 4.4 5.6 7.2 5.6 10a5.6 5.6 0 0 1-11.2 0c0-2.8 2-5.6 5.6-10z" fill="#8cc4ee"/><path d="M7.2 12.2a2.8 2.8 0 0 0 2.2 2.9" fill="none" stroke="#e3f2fc" stroke-width="1.6" stroke-linecap="round"/>',
  // A white cloud puffing out a lilac gust.
  wind: '<path d="M14.6 7h3M15.4 10.4h3.2M14.6 13.8h2.4" fill="none" stroke="#b9a3f5" stroke-width="1.6" stroke-linecap="round"/>'
    + TIP_PUFF('M3.6 14.6a3.2 3.2 0 0 1 .1-6.4 4.2 4.2 0 0 1 8.2.6 2.9 2.9 0 0 1 .2 5.8z', '#c9b7f7'),
  // A pink mitten with a little heart and a fluffy cream cuff.
  cold: '<path d="M7.2 15.6v-3.2c-2 .4-3.9-.6-4-2.2-.1-1.5 1.6-2.4 4-1.3V7.6a3.8 3.8 0 0 1 7.6 0v8z" fill="#f6b3cb"/>'
    + '<path d="M11 11.6c-.7-.9-2.1-.4-1.9.6.2.8 1.9 1.8 1.9 1.8s1.7-1 1.9-1.8c.2-1-1.2-1.5-1.9-.6z" fill="#ff8fb1"/>'
    + '<rect x="6.2" y="15" width="9.6" height="3.8" rx="1.9" fill="#fff6f1"/><g fill="#f6b3cb"><circle cx="8.6" cy="16.9" r=".6"/><circle cx="11" cy="16.9" r=".6"/><circle cx="13.4" cy="16.9" r=".6"/></g>',
};
// What your capybara puts on for each tip, when you tap it.
const TIP_WEAR = { rain: { Jonny: 'umbrella', Ellis: 'umbrella' }, storm: { Jonny: 'umbrella', Ellis: 'umbrella' }, sun: { Jonny: 'sunglasses', Ellis: 'hearts' },
  hot: { Jonny: 'cap', Ellis: 'sunhat' }, wind: { Jonny: 'scarf', Ellis: 'scarf' }, cold: { Jonny: 'beanie', Ellis: 'bobble' } };
const tipItem = (kind) => { const key = TIP_WEAR[kind]?.[me]; return key ? (WARDROBES[me] || []).find((i) => i.key === key) : null; };
const tipPill = (tip, mine) => {
  if (!tip) return '';
  const inner = `<svg viewBox="0 0 20 20" aria-hidden="true">${TIP_ICONS[tip.kind] || ''}</svg><span aria-hidden="true">${esc(tip.text)}</span>`;
  const item = mine && paired() ? tipItem(tip.kind) : null;
  if (!item) return `<span class="tag k-${tip.kind}"><span class="sr">${esc(tip.said)}</span>${inner}</span>`;
  const on = outfitOf(me)[item.slot] === item.key;
  return `<button type="button" class="tag k-${tip.kind}" data-tip-wear="${item.key}" aria-pressed="${on}" aria-label="${esc(tip.said)}, tap to put on the ${esc((WEAR_NAMES[item.key] || item.key).toLowerCase())}">${inner}</button>`;
};
// The hour now where a forecast is from: this phone's own, or worked out from the other place's offset.
const hourAt = (w, mine) => (mine || !Number.isFinite(w.off) ? new Date().getHours() : new Date(Date.now() + w.off * 1000).getUTCHours());
let skyOpen = saved.get('skyOpen') === '1', skiesShown = '', skyGrow = false, skyShrinking = false;
let myForecast = (() => { try { return JSON.parse(saved.get('forecast') || 'null'); } catch { return null; } })();
let forecasts = { Jonny: null, Ellis: null }, nearBy = null, locationOff = false, sharedSky = '', sharedAt = 0;
// A tiny capybara face for each of you, on a circle in your colour: whose weather it is, and whose
// trip or flight on the cards under the trains.
const capyFace = (name) => {
  const c = capyNamed(name);
  return `<svg class="face" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="10" fill="${c ? c.tag : '#ddd'}"/>`
    + '<circle cx="5.4" cy="6.2" r="2.1" fill="#8f6142"/><circle cx="14.6" cy="6.2" r="2.1" fill="#8f6142"/>'
    + '<rect x="3.8" y="5.4" width="12.4" height="11" rx="5" fill="#b98a5e"/><ellipse cx="10" cy="13.3" rx="4.2" ry="2.9" fill="#a0724c"/>'
    + '<circle cx="7.1" cy="9.7" r="1" fill="#3e2818"/><circle cx="12.9" cy="9.7" r="1" fill="#3e2818"/><ellipse cx="10" cy="12.5" rx="1.4" ry=".8" fill="#3e2818"/>'
    + '<circle cx="5.6" cy="12.2" r="1.2" fill="#ff9fb8" opacity=".7"/><circle cx="14.4" cy="12.2" r="1.2" fill="#ff9fb8" opacity=".7"/></svg>';
};
const fresh = (w) => w && Date.now() - w.at < 36 * 3600e3;
const skyCard = (name, w, mine, both, alone) => {
  // Side by side, each card says whose it is; on its own, the colour dots sit by the temperature.
  // Apart in another time zone: the time where they are, so you know if it's late for them.
  const elsewhere = !mine && Number.isFinite(w?.off) && Math.abs(w.off + new Date().getTimezoneOffset() * 60) >= 3600;
  const head = alone ? '' : `<p class="who">${capyFace(name)}${mine ? 'You' : name}${elsewhere ? `<span class="their">${placeTime(w, Date.now(), true)}</span>` : ''}</p>`;
  const dots = alone ? `<span class="dots">${both ? capyFace('Jonny') + capyFace('Ellis') : capyFace(me || name)}</span>` : '';
  if (!fresh(w)) {
    const why = !mine ? `No weather from ${name} yet`
      : locationOff ? 'Location is off. Pick your town instead?'
      : 'Waiting for your weather';
    const ask = !mine || place() ? '' : locationOff ? '<button type="button" class="ask" data-ask-town>Pick my town</button>'
      : '<button type="button" class="ask" data-ask-place>Show my weather</button>';
    return `<article class="card sky">${head}<p class="quiet">${dots}${why}</p>${ask}</article>`;
  }
  // A forecast from yesterday: its "tomorrow" is today now. Its reading of the temperature still
  // counts for a couple of hours, midnight or not.
  let today = w.today, tomorrow = w.tomorrow;
  const now = w.now, hours = Math.floor((Date.now() - w.at) / 3600e3);
  // Days counted where the forecast is from (it may be another time zone): from yesterday, its
  // "tomorrow" is today; any older and it has nothing for today.
  const off = Number.isFinite(w.off) ? w.off * 1000 : -new Date().getTimezoneOffset() * 60e3;
  const days = Math.floor((Date.now() + off) / 864e5) - Math.floor((w.at + off) / 864e5);
  if (days === 1) { today = tomorrow; tomorrow = null; } else if (days > 1) today = null;
  if (!today) return `<article class="card sky">${head}<p class="quiet">No weather from ${mine ? 'you' : name} lately</p></article>`;
  // At most one hint for each day, as a tag on that day's line; today's drops off once it's passed.
  const hourNow = hourAt(w, mine);
  // Tomorrow's only when it's something new (not sunscreen two days running), and only today's
  // dresses you (what's put on is for today).
  const todayTip = hintsFor(today, true, hourNow)[0], tomorrowTip = tomorrow ? hintsFor(tomorrow, false, hourNow)[0] : null;
  const todayTag = tipPill(todayTip, mine), tomorrowTag = tomorrowTip && tomorrowTip.kind !== todayTip?.kind ? tipPill(tomorrowTip, false) : '';
  // The big number is only ever the temperature now, from a reading in the last two hours; without
  // one, the picture stands alone and the day's high and low say the rest.
  const live = now && Number.isFinite(now.temp) && hours < 2;
  // From seven in the evening the day is mostly gone, so its line says how cold the night gets.
  const evening = hourNow >= 19;
  const low = today.night ?? tomorrow?.min ?? today.min;
  const dayLine = evening ? `Tonight · low ${deg(low)}` : `${skyOf(today.code).word} · ${deg(today.max)} / ${deg(today.min)}`;
  // Folded, just today. Opened up, under the line: the next hours, the next days, and sunset. The
  // top stays just as it was, so nothing jumps.
  const fold = `<button type="button" class="skyfold" data-sky-fold aria-expanded="${skyOpen}" aria-label="${skyOpen ? 'Less weather' : 'More weather'}"><span class="turn ${skyOpen ? 'up' : 'down'}" aria-hidden="true">›</span></button>`;
  return `<article class="card sky${skyOpen ? ' open' : ''}">${head}${fold}
      <div class="now">${live ? skyIcon(now.code ?? today.code, now.day === 0) : skyIcon(today.code, evening || hourNow < 6)}${live ? `<span class="nowbox"><span class="temp">${deg(now.temp)}</span><span class="is">${nowWord(now)}</span>${feelsLike(now)}</span>` : ''}${dots}</div>
      <p class="range">${dayLine}${todayTag}</p>
      ${skyOpen ? `<div class="more${skyGrow ? ' grow' : ''}"><div>${hourRow(w, alone)}${dayRow(w, tomorrow)}${sunLine(w, tomorrowTag)}</div></div>` : ''}
      ${hours >= 2 ? `<p class="ago">${hours} hours ago</p>` : ''}
    </article>`;
};
// The sky right now, in a word, so it isn't mistaken for the day's (a sunny moment on a cloudy day).
const nowWord = (now) => {
  const sky = skyOf(now.code), word = sky.icon === 'sun' && now.day === 0 ? 'Clear' : sky.word;
  return `${word} now`;
};
// How it feels, only when that's quite different from the thermometer (a humid day, a cold wind).
const feelsLike = (now) => (Number.isFinite(now.feels) && Math.abs(now.feels - now.temp) >= 3 ? `<span class="is">feels ${deg(now.feels)}</span>` : '');
// Times where the forecast is from (the other one may be somewhere else).
const placeOff = (w) => (Number.isFinite(w.off) ? w.off : -new Date().getTimezoneOffset() * 60) * 1000;
const placeTime = (w, ms, minutes = false) => {
  const d = new Date(ms + placeOff(w)), h = d.getUTCHours(), m = d.getUTCMinutes();
  return `${h % 12 || 12}${minutes ? `:${String(m).padStart(2, '0')}` : ''}${h < 12 ? 'am' : 'pm'}`;
};
// The next hours, every three: now and then on through the day (five across, or three when it's half a card).
const hourRow = (w, alone) => {
  const list = (w.hours || []).filter((x) => Number.isFinite(x.at) && Number.isFinite(x.temp));
  if (!list.length) return '';
  const slots = [];
  for (let k = 0; k < (alone ? 5 : 3); k++) {
    const want = Date.now() + k * 3 * 3600e3;
    const best = list.reduce((b, x) => (Math.abs(x.at - want) < Math.abs(b.at - want) ? x : b));
    if (Math.abs(best.at - want) > 90 * 60e3 || slots.includes(best)) break;
    slots.push(best);
  }
  if (slots.length < 2) return '';
  // A chance of rain worth knowing (30% or more) sits under that hour, in blue.
  const wet = (x) => Number.isFinite(x.rain) && x.rain >= 30;
  const anyWet = slots.some(wet);
  return `<ol class="hours" style="--cols:${alone ? 5 : 3}">${slots.map((x, k) => `<li><span>${k ? placeTime(w, x.at) : 'Now'}</span>${skyIcon(x.code, x.day === 0)}<b>${deg(x.temp)}</b>${anyWet ? `<small class="wet">${wet(x) ? `${Math.round(x.rain / 10) * 10}%` : ''}</small>` : ''}</li>`).join('')}</ol>`;
};
// The sun setting into the water: the same yellow sun with its dot rays, over pink and lilac stripes.
const SUNSET = '<svg viewBox="0 0 20 20" aria-hidden="true"><g fill="#ffd36e"><circle cx="3.1" cy="9.7" r="1"/><circle cx="5.8" cy="6.2" r="1"/><circle cx="10.0" cy="4.9" r="1"/><circle cx="14.2" cy="6.2" r="1"/><circle cx="16.9" cy="9.7" r="1"/></g><path d="M4.6 12.6a5.4 5.4 0 0 1 10.8 0z" fill="#ffc94d"/><rect x="2.2" y="12.9" width="15.6" height="2.1" rx="1.05" fill="#f6b3cb"/><rect x="5.4" y="16.2" width="9.2" height="1.9" rx=".95" fill="#c9b7f7"/></svg>';
// The next days, built like the hours: tomorrow, then the coming weekend (once it's past tomorrow,
// so a Friday has just Sunday after it).
// Little chips rather than columns, so they never look like more hours.
const dayAhead = (w, k) => new Date(Date.now() + placeOff(w) + k * 864e5).toISOString().slice(0, 10);
const WEEKDAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const dayName = (date) => WEEKDAY[new Date(`${date}T12:00:00Z`).getUTCDay()];
const dayRow = (w, tomorrow) => {
  const days = tomorrow ? [{ label: dayName(dayAhead(w, 1)), ...tomorrow }] : [];
  (w.weekend || []).filter((d) => d.date > dayAhead(w, 1) && d.date <= dayAhead(w, 6)).slice(0, 2)
    .forEach((d) => days.push({ label: d.wd === 6 ? 'Sat' : 'Sun', ...d }));
  if (!days.length) return '';
  return `<ul class="days">${days.map((d) => `<li><span>${d.label}</span>${skyIcon(d.code, false, true)}<b>${deg(d.max)}</b>${Number.isFinite(d.min) ? `<small>${deg(d.min)}</small>` : ''}</li>`).join('')}</ul>`;
};
// When the sun sets (if it's still to come), and tomorrow's tip when it's something new.
const sunLine = (w, tomorrowTag) => {
  const bits = [];
  const set = (w.sunset || []).find((ms) => ms > Date.now());
  if (set && set - Date.now() < 20 * 3600e3) bits.push(`<span>${SUNSET}Sunset ${placeTime(w, set, true)}</span>`);
  if (tomorrowTag) bits.push(`<span>${dayName(dayAhead(w, 1))}${tomorrowTag}</span>`);
  return bits.length ? `<p class="extra">${bits.join('')}</p>` : '';
};
// How far apart you are. Close by, from where each phone was last opened (to about 1 km; the server
// only ever sends the distance), with when that was if it's been a while. Otherwise, from the two rough
// areas the forecasts carry (about 50 km), which is only worth saying when you're far apart.
const kmBetween = (a, b) => {
  const r = Math.PI / 180, h = Math.sin(((b.lat - a.lat) * r) / 2) ** 2
    + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lon - a.lon) * r) / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(h)));
};
const roundKm = (km, step) => Math.max(step, Math.round(km / step) * step).toLocaleString('en-AU');
const apartLine = (a, b, other) => {
  const near = nearBy && Number.isFinite(nearBy.km) && Date.now() - nearBy.at < 12 * 3600e3 ? nearBy : null;
  let words;
  if (near) {
    const km = near.km;
    words = km < 1 ? 'Under 1 km apart'
      : `About ${km < 10 ? Math.round(km) : roundKm(km, km < 100 ? 5 : km < 1000 ? 10 : 100)} km apart`;
    if (Date.now() - near.at > 3600e3) words += ` · ${placeTime({}, near.at, true)}`;
  } else if (a && b) {
    const km = kmBetween(a, b);
    words = `About ${roundKm(km, km < 1000 ? 50 : 100)} km apart`;
  } else if (nearBy && nearBy.mine && !nearBy.theirs) {
    words = `Waiting for ${other}'s phone`;
  } else if (!locationOff && myForecast) {
    // This phone hasn't said where it is yet: a tap shares it now. (With no weather yet, the weather's
    // own button finds where you are and shares it too.)
    words = '<button type="button" class="nearask" data-ask-near>Show how far apart we are</button>';
  } else return '';
  return `<p class="apart">${capyFace(me)}<span>${words}</span>${capyFace(other)}</p>`;
};
const renderSkies = () => {
  if (!skiesBox) return;
  const other = me === 'Jonny' ? 'Ellis' : me === 'Ellis' ? 'Jonny' : null;
  const own = myForecast || (me && forecasts[me]), theirs = other && paired() ? forecasts[other] : null;
  // Apart means both forecasts are recent and their rough areas are more than a step from each other.
  const a = own && own.area, b = fresh(theirs) && theirs.area;
  const apart = Boolean(fresh(own) && a && b && (Math.abs(a.lat - b.lat) > 0.5 || Math.abs(a.lon - b.lon) > 0.5));
  const html = !apart && !fresh(own) && fresh(theirs) ? skyCard(other, theirs, false, true, true)
    : skyCard(me || 'You', own, true, !apart && paired(), !apart) + (apart ? skyCard(other, theirs, false, false, false) : '');
  const line = other && paired() ? apartLine(apart ? a : null, apart ? b : null, other) : '';
  // Only redrawn when something on it has changed, so a tap on it is never lost to a redraw.
  if (html + line !== skiesShown) { skiesBox.innerHTML = html + line; skiesShown = html + line; }
  skiesBox.classList.toggle('one', !apart);
};
skiesBox?.addEventListener('click', async (e) => {
  // The arrow, or anywhere on the card that isn't a button of its own, folds it or opens it up.
  const card = e.target.closest('.sky');
  if (card?.querySelector('[data-sky-fold]') && (e.target.closest('[data-sky-fold]') || !e.target.closest('button'))) {
    if (skyShrinking) return;
    if (!skyOpen) {
      // Opening: the new part slides down and fades in, once (not again on the next redraw).
      skyOpen = true; saved.set('skyOpen', '1'); skyGrow = true; renderSkies(); skyGrow = false; return;
    }
    // Folding: it slides back up first, then the card is drawn folded.
    skyShrinking = true;
    skiesBox.querySelectorAll('.sky .more').forEach((m) => m.classList.add('shrink'));
    setTimeout(() => { skyShrinking = false; skyOpen = false; saved.set('skyOpen', '0'); renderSkies(); }, 200);
    return;
  }
  const tip = e.target.closest('[data-tip-wear]');
  if (tip) { const item = (WARDROBES[me] || []).find((i) => i.key === tip.dataset.tipWear); if (item) { toggleOutfit(item); renderSkies(); } return; }
  if (e.target.closest('[data-ask-town]')) { openTown(); return; }
  const ask = e.target.closest('[data-ask-near]');
  if (ask) {
    ask.disabled = true; ask.textContent = 'Looking…';
    await shareHere();
    lastLook = 0; inboxFullAt = 0; await checkInbox();
    skiesShown = ''; renderSkies();
    return;
  }
  if (!e.target.closest('[data-ask-place]')) return;
  e.target.closest('button').disabled = true;
  await findPlace();
  await checkWeather();
  renderSkies();
});
// Shares this phone's forecast, when it's changed or every half hour.
const shareSky = () => {
  if (!paired() || !myForecast) return;
  const { at, ...what } = myForecast, key = JSON.stringify(what);
  if (key === sharedSky && Date.now() - sharedAt < 30 * 60e3) return;
  sharedSky = key; sharedAt = Date.now();
  api('weather', { weather: myForecast }).catch(() => { sharedSky = ''; });
};
const takeForecast = (data) => {
  const hourly = data.hourly || {};
  // The first hour a thing holds and the hour after its last, within one day's 24 hours.
  const span = (list, ok) => { const hit = list.map((v, h) => (ok(v) ? h : -1)).filter((h) => h >= 0); return hit.length ? [hit[0], hit[hit.length - 1] + 1] : [null, null]; };
  // When a level is crossed, going up and coming down, worked out between the hourly readings.
  const crossings = (list, level) => {
    const at = list.map((v, h) => (Number.isFinite(v) && v >= level ? h : -1)).filter((h) => h >= 0);
    if (!at.length) return [null, null];
    const a = at[0], b = at[at.length - 1];
    const up = a > 0 && Number.isFinite(list[a - 1]) ? a - 1 + (level - list[a - 1]) / (list[a] - list[a - 1]) : a;
    const down = b < list.length - 1 && Number.isFinite(list[b + 1]) ? b + (list[b] - level) / (list[b] - list[b + 1]) : b + 1;
    return [up, down];
  };
  const peakOf = (list) => list.reduce((best, v, h) => (Number.isFinite(v) && (best.v === null || v > best.v) ? { v, h } : best), { v: null, h: null });
  const day = (i) => {
    const part = (k) => (hourly[k] || []).slice(i * 24, i * 24 + 24);
    const uv = peakOf(part('uv_index')), rain = peakOf(part('precipitation_probability'));
    // Rain chances and gusts are for the hour before each reading, so they're moved back an hour.
    const [uvFrom, uvTo] = crossings(part('uv_index'), 3), [rainAt, rainEnd] = span(part('precipitation_probability'), (v) => v >= 40);
    const rainFrom = rainAt === null ? null : Math.max(0, rainAt - 1), rainTo = rainEnd === null ? null : rainEnd - 1;
    const feels = peakOf(part('apparent_temperature')), gust = peakOf(part('wind_gusts_10m'));
    return {
      code: data.daily.weather_code[i], max: data.daily.temperature_2m_max[i], min: data.daily.temperature_2m_min[i],
      rain: data.daily.precipitation_probability_max[i] ?? 0, uv: data.daily.uv_index_max[i] ?? 0,
      uvFrom, uvTo, uvPeak: uv.v ?? 0, uvHour: uv.h, rainFrom, rainTo, rainPeak: rain.v ?? 0,
      feels: feels.v, hotHour: feels.h, gust: gust.v, gustHour: gust.h === null ? null : Math.max(0, gust.h - 0.5), eve: part('temperature_2m')[21] ?? null,
      night: (() => { const n = (hourly.temperature_2m || []).slice(i * 24 + 19, i * 24 + 31).filter(Number.isFinite); return n.length ? Math.min(...n) : null; })(),
    };
  };
  // For the card opened up: the next day or so hour by hour, when the sun sets, and the weekend.
  // The forecast's times are local to it ("2026-12-11T15:00"), so they're turned into moments.
  const off = Number(data.utc_offset_seconds) || 0, momentOf = (local) => Date.parse(`${local}:00Z`) - off * 1000;
  const hours = [];
  (hourly.time || []).forEach((tm, i) => {
    const at = momentOf(tm);
    if (at >= Date.now() - 3600e3 && hours.length < 26) hours.push({ at, temp: hourly.temperature_2m?.[i] ?? null, code: hourly.weather_code?.[i] ?? null, day: hourly.is_day?.[i] ?? 1, rain: hourly.precipitation_probability?.[i] ?? null });
  });
  const sunset = (data.daily.sunset || []).slice(0, 2).map(momentOf).filter(Number.isFinite);
  const weekend = [];
  (data.daily.time || []).forEach((date, i) => {
    const wd = new Date(`${date}T12:00:00Z`).getUTCDay();
    if (i && (wd === 6 || wd === 0) && weekend.length < 3) weekend.push({ date, wd, code: data.daily.weather_code[i], max: data.daily.temperature_2m_max[i], min: data.daily.temperature_2m_min[i] });
  });
  const p = place();
  myForecast = { now: { temp: data.current.temperature_2m, feels: data.current.apparent_temperature, code: data.current.weather_code, day: data.current.is_day }, today: day(0), tomorrow: day(1), off: data.utc_offset_seconds,
    hours, sunset, weekend,
    area: p ? { lat: Math.round(p.lat * 2) / 2, lon: Math.round(p.lon * 2) / 2 } : null, at: Date.now() };
  saved.set('forecast', JSON.stringify(myForecast));
  renderSkies();
  shareSky();
};

// ---------- Picking a town by hand ----------
// For a phone with location turned off: Open-Meteo's free place search (no account), and the town
// picked stands in for where the phone is.
const townDialog = document.getElementById('town');
const townInput = document.getElementById('town-name');
const townList = document.getElementById('town-list');
const townNote = document.getElementById('town-note');
let townFound = [], townAsk = 0;
const openTown = () => {
  townInput.value = ''; townList.innerHTML = ''; townNote.textContent = ''; townFound = [];
  openPanel(townDialog);
  townInput.focus();
};
const findTown = async () => {
  const name = townInput.value.trim(), ask = ++townAsk;
  if (name.length < 2) { townList.innerHTML = ''; townNote.textContent = ''; return; }
  try {
    // Australian places first (a suburb shares its name with towns all over the world), then the rest
    // of the world, for when one of you is away.
    const look = (more) => fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=5&language=en&format=json${more}`)
      .then((res) => res.json()).then((data) => data.results || []);
    const [home, away] = await Promise.all([look('&countryCode=AU'), look('').catch(() => [])]);
    if (ask !== townAsk) return;
    const seen = new Set();
    townFound = [...home, ...away]
      .filter((r) => Number.isFinite(r.latitude) && Number.isFinite(r.longitude) && !seen.has(r.id) && seen.add(r.id))
      .slice(0, 6);
    townNote.textContent = townFound.length ? '' : 'Nowhere by that name';
    // Two places with the same name in the same state (there are two Newtowns in Victoria) also say
    // which council area they're in, so they can be told apart.
    const where = (r) => `${r.name}|${r.admin1}|${r.country}`;
    const twins = (r) => townFound.filter((x) => where(x) === where(r)).length > 1;
    townList.innerHTML = townFound.map((r, i) => `<button type="button" data-town="${i}"><b>${esc(r.name)}</b><span>${esc([twins(r) && r.admin2, r.admin1, r.country].filter(Boolean).join(', '))}</span></button>`).join('');
  } catch {
    if (ask === townAsk) townNote.textContent = 'Couldn’t look just now';
  }
};
let townWait = 0;
townInput.addEventListener('input', () => { clearTimeout(townWait); townWait = setTimeout(findTown, 300); });
document.getElementById('town-form').addEventListener('submit', (e) => { e.preventDefault(); clearTimeout(townWait); findTown(); });
townList.addEventListener('click', async (e) => {
  const r = townFound[Number(e.target.closest('[data-town]')?.dataset.town)];
  if (!r) return;
  saved.set('place', JSON.stringify({ lat: Math.round(r.latitude * 10) / 10, lon: Math.round(r.longitude * 10) / 10, at: Date.now(), town: r.name }));
  townDialog.close();
  await checkWeather();
  renderSkies();
});
document.getElementById('town-later').addEventListener('click', () => townDialog.close());
townDialog.addEventListener('click', (e) => { if (e.target === townDialog) townDialog.close(); });
