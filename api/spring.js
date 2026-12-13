// The spring's little server, shared by Jonny's and Ellis's phones. It lets a phone join once with the
// 4-digit code, remembers where to send each of them a notification, passes on "thinking of you",
// spins the lucky mandarin that decides between the two, keeps each one's mood and outfit, carries
// paper boat notes, and knows when both have the spring open at once.
//
// It needs these set in Vercel (Project → Settings → Environment Variables):
//   SPRING_PIN                           the 4-digit code each phone is asked for once
//   VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY  the pair of keys notifications are signed with
//   KV_REST_API_URL, KV_REST_API_TOKEN   added by connecting an Upstash Redis database to the project
import crypto from 'node:crypto';
import webpush from 'web-push';

const PEOPLE = ['Jonny', 'Ellis'];
const otherOf = (who) => (who === 'Jonny' ? 'Ellis' : 'Jonny');

// Four digits are quick to guess unless guessing is slow: a place gets this many wrong tries an hour,
// and everyone together gets this many, after which joining waits. Phones that have joined carry on.
const TRIES_PER_PLACE = 5;
const TRIES_IN_ALL = 20;
// One "thinking of you" every few seconds at most, however many times a capybara is held.
const COOL_SECONDS = 3;
// One spin of the lucky mandarin at a time, while the last one is still turning.
const SPIN_COOL_SECONDS = 3;
// A mood lasts half a day unless it's changed or cleared.
const MOOD_SECONDS = 60 * 60 * 12;
const MOODS = ['sleepy', 'happy', 'missing', 'hungry', 'gym', 'pooping'];
// Pooping is over in a few minutes, and it's the one mood that's also sent as a notification, at most
// once every 10 minutes, and not if it was picked with no signal and only arrives long after.
const POOP_SECONDS = 60 * 15;
const POOP_COOL_SECONDS = 60 * 10;
// The capsule machine: what's in it (the phone has the recipes; the server only needs to know the
// names), what the two have picked to cook, and every one they've made together. Dinner is for the night:
// a pick, and what was made, last until 4am where the phone is (the phone says when that is). Every pick
// tells the other phone, so its notification always has the latest one.
const RECIPES = {
  hotpot: 'Easy hotpot', kimchistew: 'Kimchi stew', misoramen: 'Miso ramen', udon: 'Udon in dashi',
  dumplings: 'Pan-fried dumplings', dumplingsoup: 'Dumpling soup', takoyaki: 'Takoyaki', onseneggs: 'Onsen eggs on rice',
  soyeggs: 'Soy-marinated eggs', handrolls: 'Hand rolls', curry: 'Japanese curry', katsucurry: 'Katsu curry',
  friedrice: 'Egg fried rice', kimchirice: 'Kimchi fried rice', misopumpkin: 'Miso butter pumpkin', pumpkinsoup: 'Pumpkin soup',
};
const DINNER_MAX_MS = 26 * 60 * 60 * 1000;
const DINNER_SECONDS = 60 * 60 * 12;
// What each one can wear from their own wardrobe: one thing on the head, one on the face, one at the
// neck, and one outfit (pyjamas or wedding clothes).
const WARDROBES = {
  Jonny: {
    head: ['beanie', 'cap', 'bucket', 'chef', 'bandana', 'headphones', 'souwester', 'umbrella', 'earmuffs', 'trapper', 'santa', 'tophat', 'cowboy', 'mortarboard'],
    face: ['sunglasses', 'specs', 'goggles', 'moustache', 'snorkel'],
    neck: ['bowtie', 'scarf', 'cape', 'lei', 'swimring'],
    body: ['pjs', 'tux'],
  },
  Ellis: {
    head: ['bow', 'flower', 'clips', 'sunhat', 'beret', 'crown', 'catears', 'earmuffs', 'bunny', 'umbrella', 'bobble', 'antlers', 'headscarf', 'tiara'],
    face: ['hearts', 'specs', 'goggles', 'gum', 'stars'],
    neck: ['pearls', 'scarf', 'lei', 'swimring', 'ribbon'],
    body: ['pjs', 'gown'],
  },
};
// An open spring checks in every 20 seconds (more often while both are there); a phone counts as here
// for a little longer than that.
const HERE_SECONDS = 50;
// For notifications, only a check-in in the last half minute counts: a phone can put the app away
// without managing to say so, and nothing should go missing for long after that.
const HERE_FOR_PUSH_MS = 30e3;
// A note written with no signal is sent later with the time it was written; it must be recent.
const QUEUED_MAX_AGE = 1000 * 60 * 60 * 48;
// Paper boat notes wait, unread, until the other one taps their boat; only so many at once.
const NOTE_MAX_CHARS = 280;
const NOTES_WAITING_MAX = 20;
const NOTE_KEEP_SECONDS = 60 * 60 * 24 * 30;
// Each phone shares the forecast where it is, so the other can see it, with only a very rough area
// (to the nearest half degree, about 50 km) to tell whether you're both in the same place. It's kept
// for a day and a half, past which it's too old to be worth showing.
const WEATHER_SECONDS = 60 * 60 * 36;
const num = (v, lo, hi) => (typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi ? Math.round(v * 10) / 10 : null);
// Each day: the summary, and when things happen (hours, local to where the forecast is).
const forecastDay = (d) => (d && typeof d === 'object'
  ? {
    code: num(d.code, 0, 99), max: num(d.max, -60, 60), min: num(d.min, -60, 60), rain: num(d.rain, 0, 100), uv: num(d.uv, 0, 20),
    uvFrom: num(d.uvFrom, 0, 24), uvTo: num(d.uvTo, 0, 24), uvPeak: num(d.uvPeak, 0, 20), uvHour: num(d.uvHour, 0, 23),
    rainFrom: num(d.rainFrom, 0, 24), rainTo: num(d.rainTo, 0, 24), rainPeak: num(d.rainPeak, 0, 100),
    feels: num(d.feels, -60, 60), hotHour: num(d.hotHour, 0, 23), gust: num(d.gust, 0, 300), gustHour: num(d.gustHour, 0, 23),
    eve: num(d.eve, -60, 60), night: num(d.night, -60, 60),
  }
  : null);
// How long an unread "thinking of you" waits to be seen when the app next opens.
const KEEP_SECONDS = 60 * 60 * 24 * 30;
// Notifications only go to the browsers' own push services, never to any other address.
const PUSH_HOSTS = ['fcm.googleapis.com', 'push.services.mozilla.com', 'push.apple.com', 'notify.windows.com'];
const pushHostOk = (host) => PUSH_HOSTS.some((h) => host === h || host.endsWith(`.${h}`));

const env = process.env;
const REDIS_URL = env.KV_REST_API_URL || env.UPSTASH_REDIS_REST_URL;
const REDIS_TOKEN = env.KV_REST_API_TOKEN || env.UPSTASH_REDIS_REST_TOKEN;
const PIN = String(env.SPRING_PIN || '').trim();
const configured = () => REDIS_URL && REDIS_TOKEN && env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY && /^\d{4}$/.test(PIN);

// Runs Redis commands in one round trip through Upstash's REST API, and returns their results in order.
const redis = async (...commands) => {
  const res = await fetch(`${REDIS_URL}/pipeline`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${REDIS_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(commands),
  });
  if (!res.ok) throw new Error(`storage answered ${res.status}`);
  return (await res.json()).map((r) => {
    if (r.error) throw new Error(r.error);
    return r.result;
  });
};

const sha = (s) => crypto.createHash('sha256').update(String(s)).digest();
const pinOk = (pin) => typeof pin === 'string' && pin.length <= 20 && crypto.timingSafeEqual(sha(pin.trim()), sha(PIN));
// Each phone that joins gets a long pass of its own; only its fingerprint is stored.
const deviceKey = (token) => `device:${sha(token).toString('hex')}`;
// A phone's pass stays good only while two things are unchanged: the code (so changing the code in
// Vercel signs every phone out, which is what to do about a lost phone) and the sign-out count (from
// an earlier "Sign out every phone" button; passes made before then stay signed out).
const pinTag = () => sha(`pin:${PIN}`).toString('hex').slice(0, 12);
const deviceRecord = (who, epoch) => JSON.stringify({ who, e: Number(epoch) || 0, p: pinTag() });

const subscriptionFrom = (s) => {
  if (!s || typeof s.endpoint !== 'string' || s.endpoint.length > 1000 || !s.keys) return null;
  const { p256dh, auth } = s.keys;
  if (typeof p256dh !== 'string' || typeof auth !== 'string' || p256dh.length > 200 || auth.length > 100) return null;
  let url;
  try { url = new URL(s.endpoint); } catch { return null; }
  if (url.protocol !== 'https:' || !pushHostOk(url.hostname)) return null;
  return { endpoint: s.endpoint, keys: { p256dh, auth } };
};

const reply = (res, status, body) => res.status(status).json(body);

// ---------- Trains and buses between your places, from Transport for NSW's trip planner ----------
// The key is the free one from opendata.transport.nsw.gov.au, kept in Vercel as TFNSW_API_KEY. Only
// these stations can be asked about; each one's stop id is looked up by name once and kept.
const TFNSW = env.TFNSW_URL || 'https://api.transport.nsw.gov.au/v1/tp';
const STATIONS = {
  townhall: 'Town Hall Station', central: 'Central Station', redfern: 'Redfern Station',
  burwood: 'Burwood Station', rhodes: 'Rhodes Station', sefton: 'Sefton Station',
};
const TRIPS_SECONDS = 60;
// "On my way": the trip one of you is taking, shown to the other until a little after it gets in.
const ONWAY_AFTER_MS = 20 * 60e3;
const stationName = (k) => STATIONS[k].replace(/ Station$/, '');
const onwayFrom = (t) => {
  if (!t || typeof t !== 'object' || !STATIONS[t.from] || !STATIONS[t.to] || t.from === t.to) return null;
  const leaves = Number(t.leaves), arrives = Number(t.arrives), now = Date.now();
  if (!Number.isFinite(leaves) || !Number.isFinite(arrives) || arrives <= leaves || arrives - leaves > 3 * 3600e3) return null;
  if (leaves < now - 2 * 3600e3 || leaves > now + 3 * 3600e3 || arrives < now - ONWAY_AFTER_MS) return null;
  const lines = (Array.isArray(t.lines) ? t.lines : []).slice(0, 4).map((l) => ({
    line: typeof l?.line === 'string' ? l.line.slice(0, 12) : '',
    mode: ['train', 'metro', 'bus'].includes(l?.mode) ? l.mode : 'train',
  }));
  return { from: t.from, to: t.to, leaves: Math.round(leaves), arrives: Math.round(arrives), lines };
};
// ---------- Flights ----------
// A flight one of you is on, looked up by its number and day (AeroDataBox, through RapidAPI). Both
// phones see it, with a little plane in the spring, and the other one hears when it's added, takes
// off, runs late and lands. It's only looked up again when it's due (often near takeoff and landing,
// rarely in between), by the scheduler that keeps the trips fresh or by a phone that's open, and the
// lookups stop for the month before the free allowance runs out.
const FLIGHT_HOST = 'aerodatabox.p.rapidapi.com';
const FLIGHT_MONTH_MOST = 180, FLIGHT_ADD_MOST = 195;
const FLIGHT_KEEP_AFTER_MS = 3 * 3600e3;
const clip = (v, n) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, n) : null);
const flightNumberOf = (v) => {
  const n = String(v || '').toUpperCase().replace(/[\s-]+/g, '');
  return /^[A-Z0-9]{2}\d{1,4}[A-Z]?$/.test(n) ? n : null;
};
// "2026-12-12 06:40Z" and the like.
const momentOf = (t) => { const v = Date.parse(String(t?.utc || '').trim().replace(' ', 'T')); return Number.isFinite(v) ? v : null; };
const bestMoment = (m) => momentOf(m?.runwayTime) ?? momentOf(m?.revisedTime) ?? momentOf(m?.predictedTime) ?? momentOf(m?.scheduledTime);
const placeOf = (a) => ({ iata: clip(a?.iata, 4), city: clip(a?.municipalityName || a?.shortName || a?.name || a?.fullName, 30), tz: clip(a?.timeZone, 40) });
const FLIGHT_PHASES = {
  Unknown: 'soon', Expected: 'soon', Delayed: 'soon', CheckIn: 'soon', Boarding: 'boarding', GateClosed: 'boarding',
  Departed: 'flying', EnRoute: 'flying', Approaching: 'flying', Arrived: 'landed',
  Canceled: 'cancelled', CanceledUncertain: 'cancelled', Diverted: 'diverted',
};
const degreesOf = (v) => (typeof v === 'number' ? v : typeof v?.deg === 'number' ? v.deg : null);
const flightFrom = (l, now = Date.now()) => {
  const d = l?.departure || {}, a = l?.arrival || {};
  const depAt = bestMoment(d), arrAt = bestMoment(a);
  if (!depAt || !arrAt || arrAt <= depAt) return null;
  let phase = FLIGHT_PHASES[l.status] || 'soon';
  // When the status lags: off the runway is flying, and down on the other runway is landed.
  const off = momentOf(d.runwayTime), down = momentOf(a.runwayTime);
  if ((phase === 'soon' || phase === 'boarding') && off && off < now) phase = 'flying';
  if (phase === 'flying' && down && down < now) phase = 'landed';
  const lat = num(l.location?.lat, -90, 90), lon = num(l.location?.lon, -180, 180);
  return {
    number: clip(String(l.number || ''), 10), airline: clip(l.airline?.name, 40),
    from: placeOf(d.airport), to: placeOf(a.airport),
    dep: { sched: momentOf(d.scheduledTime) ?? depAt, at: depAt, terminal: clip(d.terminal, 6), gate: clip(d.gate, 6) },
    arr: { sched: momentOf(a.scheduledTime) ?? arrAt, at: arrAt, terminal: clip(a.terminal, 6), gate: clip(a.gate, 6), belt: clip(a.baggageBelt, 6) },
    status: clip(l.status, 20), phase,
    loc: lat !== null && lon !== null ? { lat, lon, track: num(degreesOf(l.location?.trueTrack), 0, 360) } : null,
  };
};
const monthKey = () => `flightcalls:${new Date().toISOString().slice(0, 7)}`;
// One lookup: every leg flying under that number that day (most flights have just the one). Only the
// ones leaving that day, where they leave from: left as it is, the day before's flight comes back too
// when it lands that day, and a nightly flight looks like two legs at the same time.
const lookUpFlights = async (number, date) => {
  const [calls] = await redis(['INCR', monthKey()], ['EXPIRE', monthKey(), 60 * 60 * 24 * 40]);
  const url = `https://${FLIGHT_HOST}/flights/Number/${encodeURIComponent(number)}/${date}?withLocation=true&withAircraftImage=false&dateLocalRole=Departure`;
  const res = await fetch(url, {
    headers: { 'X-RapidAPI-Key': String(env.AERODATABOX_KEY).trim(), 'X-RapidAPI-Host': FLIGHT_HOST },
    signal: AbortSignal.timeout(10000),
  });
  if (res.status === 204 || res.status === 404) return { legs: [], calls };
  if (!res.ok) throw Object.assign(new Error(`flights ${res.status}`), { status: res.status });
  const list = await res.json().catch(() => []);
  // The same leg can come back twice (once more under a partner airline's listing): one of each.
  const legs = [], seen = new Set();
  for (const l of (Array.isArray(list) ? list : []).map((x) => flightFrom(x)).filter(Boolean)) {
    if (!seen.has(legKey(l))) { seen.add(legKey(l)); legs.push(l); }
  }
  return { legs, calls };
};
// When to look again: halfway to takeoff (from every ten minutes to every six hours), every
// three quarters of an hour or so while it's flying, and every ten minutes once it's nearly in.
const flightGap = (f, now) => {
  if (['landed', 'cancelled', 'diverted'].includes(f.phase)) return Infinity;
  if (f.phase === 'flying') return f.arr.at - now > 50 * 60e3 ? Math.min(45 * 60e3, (f.arr.at - now) / 2) : 10 * 60e3;
  return Math.max(10 * 60e3, Math.min(6 * 3600e3, (f.dep.at - now) / 2));
};
const flightKeep = (f) => Math.max(600, Math.ceil((Math.max(f.arr.at, f.arr.sched) + FLIGHT_KEEP_AFTER_MS - Date.now()) / 1000));
const sameLeg = (a, b) => a.from.iata === b.from.iata && a.to.iata === b.to.iata;
// Which leg, when one number flies several that day (Sydney to Singapore, then on to London): where
// it leaves from, where it goes, and when it was due to leave.
const legKey = (l) => `${l.from.iata || l.from.city}>${l.to.iata || l.to.city}>${l.dep.sched}`;
const LEG_PICK_SECONDS = 15 * 60;
// What the other one hears about: takeoff, running half an hour late (and later again), landing,
// and a cancelled or diverted flight. Each once.
const flightNews = (old, f) => {
  const told = { ...(old.told || {}) }, news = [];
  const late = Math.round((f.arr.at - f.arr.sched) / 60e3);
  if (f.phase === 'cancelled' && !told.cancelled) { told.cancelled = true; news.push('cancelled'); }
  else if (f.phase === 'diverted' && !told.diverted) { told.diverted = true; news.push('diverted'); }
  else if (f.phase === 'landed' && !told.landed) { told.landed = true; news.push('landed'); }
  else if (f.phase === 'flying' && !told.off) { told.off = true; news.push('off'); }
  if (['soon', 'boarding', 'flying'].includes(f.phase) && late >= 30 && late - (told.late || 0) >= 30) {
    told.late = late;
    // Taking off late says so itself, in one notification.
    if (!news.includes('off')) news.push('late');
  }
  return { told, news };
};
const flightNote = (who, f, event) => ({
  kind: 'flight', from: who, event, number: f.number, to: f.to.city || f.to.iata, at: event === 'added' ? f.dep.at : f.arr.at,
  late: Math.max(0, Math.round((f.arr.at - f.arr.sched) / 60e3)),
});
// Each of you can have a few flights lined up (there and back, or a connection), soonest first.
const FLIGHTS_MOST = 3;
const flightId = (f) => `${f.number}:${legKey(f)}`;
const finished = (f) => ['landed', 'cancelled', 'diverted'].includes(f.phase);
const flightGone = (f, now) => now > Math.max(f.arr.at, f.arr.sched) + FLIGHT_KEEP_AFTER_MS;
// Kept as a list (one saved before there could be several is a list of one), without the ones long over.
const flightsOf = (raw, now = Date.now()) => {
  let v = null;
  try { v = raw ? JSON.parse(raw) : null; } catch {}
  return (Array.isArray(v) ? v : v ? [v] : []).filter((f) => f && f.dep && f.arr && !flightGone(f, now)).sort((a, b) => a.dep.sched - b.dep.sched);
};
const saveFlights = (who, list) => (list.length
  ? ['SET', `flight:${who}`, JSON.stringify(list), 'EX', Math.max(...list.map(flightKeep))]
  : ['DEL', `flight:${who}`]);
// The next one up is looked at as usual; the ones after it wait until the day before they leave,
// so a list of three costs hardly more than one.
const lookAgain = (f, now, lead) => now + (lead ? flightGap(f, now) : Math.max(flightGap(f, now), f.dep.sched - 864e5 - now));
// Looks each flight up again if it's due (or `force` is asked for), keeps them, and tells the other
// one what's happened. A lookup already running for them, or the month's lookups used up, waits.
const refreshFlight = async (who, host, force = false) => {
  const [raw] = await redis(['GET', `flight:${who}`]);
  if (!raw) return [];
  const now = Date.now(), list = flightsOf(raw, now);
  const lead = list.find((f) => !finished(f));
  // The next one up is due on its usual timing, even if it was waiting behind another until now.
  const due = (f) => !finished(f) && (force || now >= (f.next || 0) || (f === lead && now >= (f.checked || 0) + flightGap(f, f.checked || now)));
  if (!env.AERODATABOX_KEY || !list.some(due)) return list;
  const [lock, calls] = await redis(['SET', `flightlock:${who}`, 1, 'EX', 30, 'NX'], ['GET', monthKey()]);
  if (lock !== 'OK') return list;
  if (Number(calls) >= FLIGHT_MONTH_MOST) {
    const later = list.map((f) => (due(f) ? { ...f, next: now + 3600e3 } : f));
    await redis(saveFlights(who, later), ['DEL', `flightlock:${who}`]);
    return later;
  }
  const out = [], said = [];
  for (const f of list) {
    if (!due(f)) { out.push(f); continue; }
    let legs = [];
    try { ({ legs } = await lookUpFlights(f.number.replace(/\s+/g, ''), f.date)); } catch (e) { console.error('flight', e.message); }
    const leg = legs.find((l) => sameLeg(l, f));
    const fresh = leg ? { ...f, ...leg, number: f.number } : f;
    const { told, news } = flightNews(f, fresh);
    out.push({ ...fresh, told, checked: now, next: leg ? lookAgain(fresh, now, f === lead) : now + 20 * 60e3 });
    for (const event of news) said.push([out[out.length - 1], event]);
  }
  out.sort((a, b) => a.dep.sched - b.dep.sched);
  await redis(saveFlights(who, out), ['DEL', `flightlock:${who}`]);
  for (const [f, event] of said) await notify(otherOf(who), flightNote(who, f, event), 'flight', host);
  if (!said.length) await redis(['INCR', `news:${otherOf(who)}`]);
  return out;
};
const shownFlight = ({ told, ...f }) => ({ ...f, id: flightId(f) });

// Every pair of a city station and a home station, both ways, all asked for together.
const CITY_SIDE = ['townhall', 'central', 'redfern', 'burwood'], HOME_SIDE = ['rhodes', 'sefton'];
const ROUTES = CITY_SIDE.flatMap((c) => HOME_SIDE.flatMap((h) => [[c, h], [h, c]]));
// Trains, the Metro and buses; no coaches, ferries, light rail, school buses or On Demand buses.
const RAIL = { 1: 'train', 2: 'metro', 5: 'bus' };
const NOT_RAIL = { excludedMeans: 'checkbox', exclMOT_4: '1', exclMOT_7: '1', exclMOT_9: '1', exclMOT_10: '1', exclMOT_11: '1' };
// Walking, between stops or within a station. Anything else in a journey is a ride.
const WALK = new Set([99, 100]);
const isRide = (l) => l.transportation?.product && !WALK.has(Number(l.transportation.product.class));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
// One ask of the trip planner. Asked too often (more than five a second), it says 429: that's tried
// again once, a second later. A failure keeps its status, so the phone can say what went wrong.
const tfnsw = async (route, params, again = true) => {
  const url = `${TFNSW}/${route}?${new URLSearchParams({ outputFormat: 'rapidJSON', coordOutputFormat: 'EPSG:4326', ...params })}`;
  let res;
  try {
    res = await fetch(url, { headers: { Authorization: `apikey ${String(env.TFNSW_API_KEY).trim()}` }, signal: AbortSignal.timeout(8000) });
  } catch (e) {
    throw Object.assign(new Error(`transport unreachable: ${e.name}`), { why: e.name === 'TimeoutError' ? 'slow' : 'down' });
  }
  if (res.status === 429 && again) { await wait(1100); return tfnsw(route, params, false); }
  if (!res.ok) throw Object.assign(new Error(`transport answered ${res.status}`), { why: [401, 403].includes(res.status) ? 'key' : res.status === 429 ? 'busy' : String(res.status) });
  try { return await res.json(); } catch { throw Object.assign(new Error('transport sent something unreadable'), { why: 'odd' }); }
};
const stopId = async (station) => {
  const [kept] = await redis(['GET', `stop:${station}`]);
  if (kept) return kept;
  const found = await tfnsw('stop_finder', { type_sf: 'stop', name_sf: STATIONS[station], TfNSWSF: 'true' });
  const stops = (found.locations || []).filter((l) => l.type === 'stop' && l.id);
  const best = stops.find((l) => l.isBest) || stops.sort((a, b) => (b.matchQuality || 0) - (a.matchQuality || 0))[0];
  if (!best) throw Object.assign(new Error(`no stop for ${station}`), { why: 'stops' });
  await redis(['SET', `stop:${station}`, String(best.id), 'EX', 60 * 60 * 24 * 30]);
  return String(best.id);
};
// The trip planner takes the date and time in Sydney.
const sydneyNow = (at = Date.now()) => {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-AU', {
    timeZone: 'Australia/Sydney', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(new Date(at)).map((x) => [x.type, x.value]));
  return { itdDate: `${parts.year}${parts.month}${parts.day}`, itdTime: `${parts.hour}${parts.minute}` };
};
const MODES = { 1: 'train', 2: 'metro', 4: 'light rail', 5: 'bus', 7: 'coach', 9: 'ferry', 11: 'bus' };
const when = (v) => { const t = Date.parse(v || ''); return Number.isFinite(t) ? t : null; };
const platformOf = (stop) => {
  const m = /(?:Platform|Stand)\s*([A-Z0-9]+)/i.exec(`${stop?.disassembledName || ''} ${stop?.name || ''}`);
  return m ? m[1] : null;
};
// Twelve trips kept for each route, like a timetable to scroll down. The planner gives about six at
// a time (asking it for more gives fewer), so it's asked again from just after the last of those.
const TRIPS_PER_ROUTE = 12;
const planned = async (origin, destination, at) => {
  const plan = await tfnsw('trip', {
    depArrMacro: 'dep', ...sydneyNow(at), type_origin: 'any', name_origin: origin, type_destination: 'any', name_destination: destination,
    calcNumberOfTrips: '6', TfNSWTR: 'true', version: '10.2.1.42', ...NOT_RAIL,
  });
  return (plan.journeys || []).map(journeyOf).filter(Boolean);
};
// A trip is no use if another leaves later and still gets there sooner (or as soon), with no more
// changes: you'd just wait for that one. A cancelled trip doesn't count as the better one.
const best = (list) => {
  const seen = new Set();
  const all = list.filter((j) => j.leaves > Date.now() - 60e3).filter((j) => {
    const k = `${j.leaves}:${j.arrives}:${j.rides.map((r) => r.line).join('>')}`;
    return !seen.has(k) && seen.add(k);
  });
  const beaten = (a) => all.some((b) => b !== a && !b.cancelled && b.leaves >= a.leaves && b.arrives <= a.arrives
    && b.rides.length <= a.rides.length && (b.leaves > a.leaves || b.arrives < a.arrives));
  return all.filter((j) => !beaten(j)).sort((a, b) => a.leaves - b.leaves);
};
// Trips that have just left stay a while (as they were last seen), so the list can be scrolled back
// to one you're already on.
const PAST_KEEP_MS = 45 * 60e3, PAST_MOST = 4;
const due = (j) => j.leaves - (j.late || 0) * 60e3;
const withPast = (old, fresh) => {
  const now = Date.now();
  const past = (old || []).filter((j) => j.leaves <= now - 60e3 && j.leaves > now - PAST_KEEP_MS
    // (A train that's now running late is still in the fresh list: matched by when it was due.)
    && !fresh.some((f) => Math.abs(due(f) - due(j)) < 90e3 && f.rides[0]?.line === j.rides[0]?.line));
  return [...past.slice(-PAST_MOST), ...fresh];
};
const tripsBetween = async (origin, destination) => {
  let trips = best(await planned(origin, destination, Date.now()));
  // The second ask is only a bonus: if it fails, the first six are still worth keeping.
  if (trips.length && trips.length < TRIPS_PER_ROUTE) {
    try { trips = best([...trips, ...await planned(origin, destination, trips.at(-1).leaves + 60e3)]); }
    catch (e) { console.error('trips, later ones', e.message); }
  }
  return trips.slice(0, TRIPS_PER_ROUTE);
};
// A platform's parent is its station; a station's parent is its suburb, so that one isn't used.
const plainName = (stop) => String((stop?.type === 'platform' && (stop?.parent?.disassembledName || stop?.parent?.name)) || stop?.name || '')
  .split(',')[0].replace(/ Station$/, '').trim().slice(0, 40);
const towards = (l) => String(l.transportation?.destination?.name || '').split(',')[0].replace(/ Station$/, '').trim().slice(0, 40) || null;
// A cancelled service: the planner's live status says so (it isn't fully documented, so several spots are checked).
const cancelled = (l) => [l.realtimeStatus, l.properties?.realtimeStatus, l.origin?.realtimeStatus, l.isCancelled, l.origin?.isCancelled]
  .flat().some((v) => v === true || (typeof v === 'string' && /cancel/i.test(v)));
// Service alerts worth showing: only the important ones, as short plain text.
const plain = (v) => String(v || '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const alertsOf = (legs) => [...new Set(legs.flatMap((l) => l.infos || [])
  .filter((i) => /^(high|veryHigh)$/i.test(String(i.priority || '')))
  .map((i) => plain(i.subtitle || i.title || i.content)).filter(Boolean)
  .map((t) => (t.length > 140 ? `${t.slice(0, 137)}…` : t)))].slice(0, 2);
// Each journey, made small: when it leaves and arrives (live times where there are some), and each
// ride in it, without the walking between them. A journey with any other kind of ride is left out,
// so a ride that isn't shown (an On Demand bus, say) never looks like a walk.
const journeyOf = (j) => {
  const rides = (j.legs || []).filter(isRide);
  // The walking between one ride and the next, in minutes, kept with the ride it leads to.
  const walks = new Map();
  let walked = 0, seen = 0;
  for (const l of j.legs || []) {
    if (isRide(l)) { if (seen && walked) walks.set(l, Math.max(1, Math.round(walked / 60))); walked = 0; seen++; }
    else walked += Number(l.duration) || 0;
  }
  if (!rides.length || rides.some((l) => !RAIL[l.transportation.product.class])) return null;
  const first = rides[0], last = rides[rides.length - 1];
  const leaves = when(first.origin?.departureTimeEstimated) ?? when(first.origin?.departureTimePlanned);
  const planned = when(first.origin?.departureTimePlanned);
  const arrives = when(last.destination?.arrivalTimeEstimated) ?? when(last.destination?.arrivalTimePlanned);
  if (!leaves || !arrives) return null;
  return {
    leaves, arrives, late: planned && leaves - planned >= 60e3 ? Math.round((leaves - planned) / 60e3) : 0,
    // Estimated times are just the timetable's when there's no live tracking, so only this flag counts.
    live: rides.some((l) => l.isRealtimeControlled === true),
    cancelled: rides.some(cancelled),
    alerts: alertsOf(rides),
    rides: rides.map((l) => ({
      mode: MODES[l.transportation.product.class],
      line: String(l.transportation.disassembledName || l.transportation.number || '').slice(0, 12),
      towards: towards(l),
      platform: platformOf(l.origin),
      arrPlatform: platformOf(l.destination),
      from: plainName(l.origin),
      to: plainName(l.destination),
      leaves: when(l.origin?.departureTimeEstimated) ?? when(l.origin?.departureTimePlanned),
      arrives: when(l.destination?.arrivalTimeEstimated) ?? when(l.destination?.arrivalTimePlanned),
      walk: walks.get(l) || 0,
    })),
  };
};

// Sends one notification to every phone of one of them, and forgets phones that have gone.
// With the spring open on their phone, there's no notification: it plays out in the spring instead,
// which checks for news every few seconds while both are there (`news` counts each thing sent to them).
// An iPhone must show something for every notification sent, or it stops taking them, so none is sent.
// The pick (if any), what was made tonight (if anything), and how many times each recipe has been
// made, as the phones read them.
const gachaOf = (pick, flat, done) => {
  const made = {};
  for (let i = 1; i < (flat || []).length; i += 2) {
    try { made[flat[i - 1]] = JSON.parse(flat[i]); } catch {}
  }
  return { pick: pick ? JSON.parse(pick) : null, done: done ? JSON.parse(done) : null, made };
};

const notify = async (to, payload, topic, host) => {
  const [, here] = await redis(['INCR', `news:${to}`], ['GET', `here:${to}`]);
  if (here && Date.now() - Number(here) < HERE_FOR_PUSH_MS) return 0;
  const [flat] = await redis(['HGETALL', `subs:${to}`]);
  const subs = [], old = [];
  // A phone set up before the code was last changed is signed out, so it's sent nothing (a lost phone
  // stops getting notifications as soon as the code changes) and forgotten. Each phone says again
  // where to send them whenever it opens the spring, under the code it joined with.
  for (let i = 1; i < (flat || []).length; i += 2) {
    const s = JSON.parse(flat[i]);
    if (s.p && s.p !== pinTag()) old.push(s.endpoint); else subs.push({ endpoint: s.endpoint, keys: s.keys });
  }
  if (old.length) await redis(['HDEL', `subs:${to}`, ...old]);
  webpush.setVapidDetails(env.VAPID_SUBJECT || `https://${host}`, env.VAPID_PUBLIC_KEY, env.VAPID_PRIVATE_KEY);
  const results = await Promise.allSettled(
    subs.map((s) => webpush.sendNotification(s, JSON.stringify(payload), { TTL: 60 * 60 * 24, urgency: 'high', topic })),
  );
  // A phone that has uninstalled the app, or turned notifications off, is forgotten.
  const gone = subs.filter((s, i) => results[i].status === 'rejected' && [404, 410].includes(results[i].reason?.statusCode));
  if (gone.length) await redis(['HDEL', `subs:${to}`, ...gone.map((s) => s.endpoint)]);
  for (const r of results) {
    if (r.status === 'rejected' && ![404, 410].includes(r.reason?.statusCode)) console.error('push failed', r.reason?.statusCode, r.reason?.body);
  }
  return results.filter((r) => r.status === 'fulfilled').length;
};

// Asks for every pair of stations and saves them all as one, for the phones to read straight away.
// A scheduler calls this every couple of minutes; it does nothing if the trips were refreshed in the
// last minute or a refresh is already running, so calling it more often costs nothing.
const TRIPS_KEEP = 60 * 60 * 12;
const refreshTrips = async () => {
  const [kept] = await redis(['GET', 'trips:all']);
  const before = kept ? JSON.parse(kept) : { routes: {}, at: 0 };
  if (Date.now() - before.at < TRIPS_SECONDS * 1000) return before;
  const [locked] = await redis(['SET', 'trips:busy', '1', 'NX', 'EX', 50]);
  if (locked !== 'OK') return before;
  const routes = { ...before.routes }, got = { ...before.got };
  let why = null, fresh = 0;
  // Nothing new is started after 15 seconds, counted from here, so even a last ask that's turned away
  // and tried again (up to 8 seconds, a second's wait, then 8 more) ends inside the server's 30.
  const begun = Date.now(), late = () => Date.now() - begun > 15e3;
  try {
    // The stations are looked up one after another (only the first time; they're kept after).
    const ids = {};
    for (const k of Object.keys(STATIONS)) {
      if (late()) throw Object.assign(new Error('out of time finding stops'), { why: 'slow' });
      const known = (await redis(['GET', `stop:${k}`]))[0];
      ids[k] = known || await stopId(k);
      if (!known) await wait(250);
    }
    // Two routes at a time (each one asked twice), so as to stay inside the trip planner's limit of five
    // asks a second. On a slow day the routes not reached keep what they had, and the next refresh starts with them.
    const order = [...ROUTES].sort((a, b) => (before.got?.[`${a[0]}:${a[1]}`] || 0) - (before.got?.[`${b[0]}:${b[1]}`] || 0));
    const AT_ONCE = 2;
    for (let i = 0; i < order.length; i += AT_ONCE) {
      if (late()) { why = why || 'slow'; break; }
      const started = Date.now();
      await Promise.all(order.slice(i, i + AT_ONCE).map(async ([from, to]) => {
        try { routes[`${from}:${to}`] = withPast(before.routes?.[`${from}:${to}`], await tripsBetween(ids[from], ids[to])); got[`${from}:${to}`] = Date.now(); fresh++; }
        catch (e) { console.error('trips', from, to, e.message); why = why || e.why || 'odd'; }
      }));
      if (i + AT_ONCE < order.length) await wait(Math.max(0, 1000 - (Date.now() - started)));
    }
  } catch (e) {
    console.error('trips', e.message);
    why = e.why || 'odd';
  } finally {
    await redis(['DEL', 'trips:busy']);
  }
  // Nothing came back: keep what was there, so it isn't asked again at once and the phones still see it.
  if (!fresh) return { ...before, why };
  const after = { routes, got, at: Date.now() };
  await redis(['SET', 'trips:all', JSON.stringify(after), 'EX', TRIPS_KEEP]);
  return after;
};

// The trips for the phone, with when each route was last fetched. Nothing yet, and nothing wrong,
// means another refresh is still under way.
const tripsReply = (res, saved) => {
  if (!Object.keys(saved.routes || {}).length) return reply(res, 502, { error: 'transport', why: saved.why || 'updating' });
  return reply(res, 200, { routes: saved.routes, got: saved.got || {}, at: saved.at });
};

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  // The scheduler's link: /api/spring?refresh keeps the trips fresh, and says only how it went.
  if (req.method === 'GET' && req.query && 'refresh' in req.query) {
    // Flights first (each is only looked up when it's due, night or day), then the trips.
    if (configured() && env.AERODATABOX_KEY) {
      for (const who of PEOPLE) { try { await refreshFlight(who, req.headers.host); } catch (e) { console.error('flight', e.message); } }
    }
    if (!configured() || !env.TFNSW_API_KEY) return reply(res, 503, { error: 'setup' });
    // Overnight, from half past one to four, there's hardly anything running: the scheduler's calls
    // rest, and a phone that's open then asks for its own refresh.
    const hhmm = Number(sydneyNow().itdTime);
    if (hhmm >= 130 && hhmm < 400) return reply(res, 200, { ok: true, resting: true });
    try {
      const saved = await refreshTrips();
      return reply(res, saved.why && !saved.at ? 502 : 200, { ok: !saved.why, routes: Object.keys(saved.routes || {}).length, at: saved.at, why: saved.why || undefined });
    } catch (e) {
      console.error('refresh', e.message);
      return reply(res, 500, { error: 'refresh' });
    }
  }
  if (req.method !== 'POST') return reply(res, 405, { error: 'post only' });
  if (!configured()) return reply(res, 503, { error: 'setup' });
  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const { action } = body;
  try {
    if (action === 'join') {
      if (!PEOPLE.includes(body.who)) return reply(res, 400, { error: 'who' });
      const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown').split(',')[0].trim();
      const here = `pinfails:${ip}`, all = 'pinfails:all';
      const [placeTries, allTries] = await redis(['GET', here], ['GET', all]);
      if (Number(placeTries) >= TRIES_PER_PLACE || Number(allTries) >= TRIES_IN_ALL) return reply(res, 429, { error: 'wait' });
      if (!pinOk(body.pin)) {
        // The first wrong try starts the hour; later ones only add to it.
        await redis(['SET', here, 0, 'EX', 3600, 'NX'], ['INCR', here], ['SET', all, 0, 'EX', 3600, 'NX'], ['INCR', all]);
        return reply(res, 401, { error: 'pin' });
      }
      const token = crypto.randomBytes(32).toString('base64url');
      const [epoch] = await redis(['GET', 'devices:epoch']);
      await redis(['SET', deviceKey(token), deviceRecord(body.who, epoch)]);
      return reply(res, 200, { ok: true, token, who: body.who, key: env.VAPID_PUBLIC_KEY });
    }

    // Everything else comes from a phone that has joined, and the server knows which of the two it is.
    if (typeof body.token !== 'string' || body.token.length > 100) return reply(res, 401, { error: 'device' });
    const [stored, epochNow] = await redis(['GET', deviceKey(body.token)], ['GET', 'devices:epoch']);
    let record = null;
    try { record = stored && stored.startsWith('{') ? JSON.parse(stored) : null; } catch {}
    // A phone that joined before passes were tied to the code and the count: it's brought up to date
    // once, unless every phone has been signed out since.
    if (!record && PEOPLE.includes(stored) && !Number(epochNow)) {
      record = JSON.parse(deviceRecord(stored, epochNow));
      await redis(['SET', deviceKey(body.token), JSON.stringify(record)]);
    }
    const who = record && record.p === pinTag() && record.e === (Number(epochNow) || 0) ? record.who : null;
    if (!PEOPLE.includes(who)) {
      if (stored) await redis(['DEL', deviceKey(body.token)]);
      return reply(res, 401, { error: 'device' });
    }

    if (action === 'subscribe') {
      const sub = subscriptionFrom(body.subscription);
      if (!sub) return reply(res, 400, { error: 'subscription' });
      // A phone belongs to one of them at a time: if it was set up as the other before, it moves over.
      await redis(['HSET', `subs:${who}`, sub.endpoint, JSON.stringify({ ...sub, p: pinTag() })], ['HDEL', `subs:${otherOf(who)}`, sub.endpoint]);
      return reply(res, 200, { ok: true });
    }

    // Called when the app opens and every half minute while it's on screen: it also marks this one as
    // here, and says whether the other one is too.
    if (action === 'inbox') {
      const [, last, spin, jonny, ellis, otherHere, waiting, jonnyWears, ellisWears, news, jonnySky, ellisSky, jonnyWay, ellisWay] = await redis(
        ['SET', `here:${who}`, Date.now(), 'EX', HERE_SECONDS],
        ['GET', `last:${who}`], ['GET', 'spin:last'], ['GET', 'mood:Jonny'], ['GET', 'mood:Ellis'],
        ['GET', `here:${otherOf(who)}`], ['HGETALL', `notes:${who}`], ['GET', 'outfit:Jonny'], ['GET', 'outfit:Ellis'],
        ['GET', `news:${who}`], ['GET', 'weather:Jonny'], ['GET', 'weather:Ellis'],
        ['GET', 'onway:Jonny'], ['GET', 'onway:Ellis'],
      );
      const [pick, made, done] = await redis(['GET', 'gacha:pick'], ['HGETALL', 'gacha:made'], ['GET', 'gacha:done']);
      // Flights: one that's due a look gets it now (the scheduler usually has already).
      const flights = {};
      for (const name of PEOPLE) {
        try { flights[name] = (await refreshFlight(name, req.headers.host)).map(shownFlight); } catch (e) { console.error('flight', e.message); flights[name] = []; }
      }
      // Boats wait a month each to be read; older ones have sunk.
      const notes = [], sunk = [];
      for (let i = 1; i < (waiting || []).length; i += 2) {
        const note = JSON.parse(waiting[i]);
        if (Date.now() - note.at > NOTE_KEEP_SECONDS * 1000) sunk.push(waiting[i - 1]); else notes.push(note);
      }
      if (sunk.length) await redis(['HDEL', `notes:${who}`, ...sunk]);
      notes.sort((a, b) => a.at - b.at);
      return reply(res, 200, {
        ok: true, who, key: env.VAPID_PUBLIC_KEY,
        last: last ? JSON.parse(last) : null,
        spin: spin ? JSON.parse(spin) : null,
        moods: { Jonny: jonny ? JSON.parse(jonny) : null, Ellis: ellis ? JSON.parse(ellis) : null },
        together: Boolean(otherHere),
        news: Number(news) || 0,
        weathers: { Jonny: jonnySky ? JSON.parse(jonnySky) : null, Ellis: ellisSky ? JSON.parse(ellisSky) : null },
        onways: { Jonny: jonnyWay ? JSON.parse(jonnyWay) : null, Ellis: ellisWay ? JSON.parse(ellisWay) : null },
        flights,
        gacha: gachaOf(pick, made, done),
        notes,
        outfits: { Jonny: jonnyWears ? JSON.parse(jonnyWears) : {}, Ellis: ellisWears ? JSON.parse(ellisWears) : {} },
      });
    }

    // A quick check-in every few seconds while both have the spring open: still here, and has anything
    // been sent since? (The phone then asks for the inbox, which says what.)
    if (action === 'ping') {
      const [, news, otherHere] = await redis(
        ['SET', `here:${who}`, Date.now(), 'EX', HERE_SECONDS], ['GET', `news:${who}`], ['GET', `here:${otherOf(who)}`],
      );
      return reply(res, 200, { ok: true, news: Number(news) || 0, together: Boolean(otherHere) });
    }

    // The spring was closed or put away on this phone, so it no longer counts as here.
    if (action === 'leave') {
      await redis(['DEL', `here:${who}`]);
      return reply(res, 200, { ok: true });
    }

    // A paper boat note for the other one. It waits until they tap the boat and read it.
    if (action === 'note') {
      const text = typeof body.text === 'string' ? body.text.replace(/\r\n?/g, '\n').trim() : '';
      if (!text || [...text].length > NOTE_MAX_CHARS) return reply(res, 400, { error: 'note' });
      // The phone names each note, so one sent again after a lost connection only lands once.
      const id = typeof body.id === 'string' && /^[A-Za-z0-9_-]{8,40}$/.test(body.id) ? body.id : crypto.randomBytes(12).toString('base64url');
      const sentAt = Number.isFinite(body.at) && body.at <= Date.now() && Date.now() - body.at < QUEUED_MAX_AGE ? Math.round(body.at) : Date.now();
      const to = otherOf(who);
      // Boats older than a month have sunk, and make room.
      const [waiting] = await redis(['HGETALL', `notes:${to}`]);
      let count = 0;
      const sunk = [];
      for (let i = 1; i < (waiting || []).length; i += 2) {
        if (Date.now() - JSON.parse(waiting[i]).at > NOTE_KEEP_SECONDS * 1000) sunk.push(waiting[i - 1]); else count++;
      }
      if (sunk.length) await redis(['HDEL', `notes:${to}`, ...sunk]);
      if (count >= NOTES_WAITING_MAX) return reply(res, 429, { error: 'full' });
      const note = { id, from: who, text, at: sentAt };
      const [added] = await redis(['HSETNX', `notes:${to}`, id, JSON.stringify(note)], ['EXPIRE', `notes:${to}`, NOTE_KEEP_SECONDS]);
      // Only the boat itself is announced; the words stay folded inside until it's opened.
      if (added) await notify(to, { kind: 'note', id, from: who, at: note.at }, 'note', req.headers.host);
      return reply(res, 200, { ok: true, id, at: note.at });
    }

    // A boat was opened and read: it's taken off the water.
    if (action === 'read') {
      if (typeof body.id !== 'string' || body.id.length > 40) return reply(res, 400, { error: 'note' });
      await redis(['HDEL', `notes:${who}`, body.id]);
      return reply(res, 200, { ok: true });
    }

    // What your capybara is wearing, which the other phone shows too.
    if (action === 'outfit') {
      const wearing = {};
      for (const slot of ['head', 'face', 'neck', 'body']) {
        const item = body[slot] == null ? null : body[slot];
        if (item !== null && !WARDROBES[who][slot].includes(item)) return reply(res, 400, { error: 'outfit' });
        wearing[slot] = item;
      }
      // It lasts until midnight where the wearer is: the phone says when that is, and both phones take
      // it off then. (An older phone sends the day it was put on instead.)
      const left = Number.isFinite(body.until) ? body.until - Date.now() : null;
      if (left !== null && (left <= 0 || left > 26 * 60 * 60 * 1000)) return reply(res, 400, { error: 'outfit' });
      if (left !== null) wearing.until = Math.round(body.until);
      else wearing.day = typeof body.day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.day) ? body.day : null;
      const keep = left !== null ? Math.ceil(left / 1000) : 2 * 24 * 60 * 60;
      await redis(['SET', `outfit:${who}`, JSON.stringify(wearing), 'EX', keep]);
      return reply(res, 200, { ok: true, ...wearing });
    }

    // The forecast where this phone is: now, today and tomorrow, the next hours, sunset and the weekend.
    // Only the weather is kept, not the place.
    if (action === 'weather') {
      const w = body.weather && typeof body.weather === 'object' ? body.weather : {};
      const today = forecastDay(w.today), tomorrow = forecastDay(w.tomorrow);
      if (!today || today.code === null || today.max === null) return reply(res, 400, { error: 'weather' });
      const half = (v, lim) => { const n = num(v, -lim, lim); return n === null ? null : Math.round(n * 2) / 2; };
      const area = w.area && typeof w.area === 'object' ? { lat: half(w.area.lat, 90), lon: half(w.area.lon, 180) } : null;
      // For the card opened up: the next day or so hour by hour, sunset, and the weekend.
      const soon = (v) => num(v, Date.now() - 2 * 864e5, Date.now() + 9 * 864e5);
      const hours = (Array.isArray(w.hours) ? w.hours.slice(0, 26) : [])
        .map((h) => ({ at: soon(h?.at), temp: num(h?.temp, -60, 60), code: num(h?.code, 0, 99), day: num(h?.day, 0, 1), rain: num(h?.rain, 0, 100) }))
        .filter((h) => h.at !== null && h.temp !== null);
      const sunset = (Array.isArray(w.sunset) ? w.sunset.slice(0, 2) : []).map(soon).filter((v) => v !== null);
      const weekend = (Array.isArray(w.weekend) ? w.weekend.slice(0, 3) : [])
        .map((d) => ({ date: typeof d?.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d.date) ? d.date : null, wd: num(d?.wd, 0, 6), code: num(d?.code, 0, 99), max: num(d?.max, -60, 60), min: num(d?.min, -60, 60) }))
        .filter((d) => d.date && d.wd !== null && d.code !== null && d.max !== null);
      const sky = { now: { temp: num(w.now?.temp, -60, 60), feels: num(w.now?.feels, -60, 70), code: num(w.now?.code, 0, 99), day: num(w.now?.day, 0, 1) }, today, tomorrow, off: num(w.off, -50400, 50400),
        hours, sunset, weekend, area: area && area.lat !== null && area.lon !== null ? area : null, at: Date.now() };
      await redis(['SET', `weather:${who}`, JSON.stringify(sky), 'EX', WEATHER_SECONDS]);
      return reply(res, 200, { ok: true });
    }

    // The next few trains or buses from one of your stations to another.
    if (action === 'trips') {
      if (!env.TFNSW_API_KEY) return reply(res, 503, { error: 'no-key' });
      // Whatever was saved last, straight away; the phone asks for a refresh itself if it's old.
      const [kept] = await redis(['GET', 'trips:all']);
      const saved = kept ? JSON.parse(kept) : await refreshTrips();
      return tripsReply(res, saved);
    }
    if (action === 'refresh') {
      if (!env.TFNSW_API_KEY) return reply(res, 503, { error: 'no-key' });
      return tripsReply(res, await refreshTrips());
    }

    // On my way: the trip you're taking, which the other one sees (with a notification), until a
    // little after it gets in. Sent again with no trip, it's taken back.
    if (action === 'onway') {
      const to = otherOf(who);
      if (body.trip == null) {
        // The other phone, if it's open, hears there's news and looks again.
        await redis(['DEL', `onway:${who}`], ['INCR', `news:${to}`]);
        return reply(res, 200, { ok: true, onway: null });
      }
      const way = onwayFrom(body.trip);
      if (!way) return reply(res, 400, { error: 'onway' });
      const onway = { ...way, at: Date.now() };
      const keep = Math.max(60, Math.ceil((onway.arrives + ONWAY_AFTER_MS - Date.now()) / 1000));
      await redis(['SET', `onway:${who}`, JSON.stringify(onway), 'EX', keep]);
      const line = onway.lines.map((l) => l.line || (l.mode === 'bus' ? 'Bus' : '')).filter(Boolean).join(' → ');
      await notify(to, { kind: 'onway', from: who, to: stationName(onway.to), line, arrives: onway.arrives }, 'onway', req.headers.host);
      return reply(res, 200, { ok: true, onway });
    }

    // A flight you're on, by its number and the day it leaves (where it leaves from), added to the ones
    // you have. Sent with no number, the one with that id is taken off (or all of them, with no id).
    // The other one hears about it.
    if (action === 'flight') {
      const to = otherOf(who);
      const [had] = await redis(['GET', `flight:${who}`]);
      const mine = flightsOf(had);
      if (body.number == null) {
        const left = typeof body.id === 'string' ? mine.filter((f) => flightId(f) !== body.id) : [];
        await redis(saveFlights(who, left), ['INCR', `news:${to}`]);
        return reply(res, 200, { ok: true, flights: left.map(shownFlight) });
      }
      if (!env.AERODATABOX_KEY) return reply(res, 503, { error: 'no-key' });
      const number = flightNumberOf(body.number);
      const date = typeof body.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.date) ? body.date : null;
      const day = date ? Date.parse(`${date}T12:00:00Z`) : NaN;
      if (!number) return reply(res, 400, { error: 'number' });
      if (!date || !(Math.abs(day - Date.now()) < 330 * 864e5)) return reply(res, 400, { error: 'date' });
      // Room for another (looking up one already there only brings it up to date).
      if (mine.length >= FLIGHTS_MOST && !mine.some((f) => f.number.replace(/\s+/g, '') === number && f.date === date)) return reply(res, 409, { error: 'full' });
      // Picking a leg straight after being asked which: the legs just looked up are still here, so
      // the pick costs no second lookup.
      const pickKey = `flightpick:${who}`;
      let legs = null;
      if (typeof body.leg === 'string') {
        const [kept] = await redis(['GET', pickKey]);
        const was = kept ? JSON.parse(kept) : null;
        if (was && was.number === number && was.date === date) legs = was.legs;
      }
      if (!legs) {
        const [fresh, calls] = await redis(['SET', `cool:flight:${who}`, 1, 'EX', 4, 'NX'], ['GET', monthKey()]);
        if (fresh !== 'OK') return reply(res, 429, { error: 'wait' });
        if (Number(calls) >= FLIGHT_ADD_MOST) return reply(res, 429, { error: 'month' });
        try { ({ legs } = await lookUpFlights(number, date)); } catch (e) {
          console.error('flight', e.message);
          return reply(res, 502, { error: e.status === 401 || e.status === 403 ? 'key' : 'flights' });
        }
      }
      if (!legs.length) return reply(res, 404, { error: 'not-found' });
      legs.sort((a, b) => a.dep.sched - b.dep.sched);
      // Several legs under one number: never a guess. Unless one's been picked, the phone is sent
      // them all to choose from.
      const leg = legs.length === 1 ? legs[0] : legs.find((l) => legKey(l) === body.leg);
      if (!leg) {
        await redis(['SET', pickKey, JSON.stringify({ number, date, legs }), 'EX', LEG_PICK_SECONDS]);
        return reply(res, 409, {
          error: 'pick',
          legs: legs.map((l) => ({ key: legKey(l), from: l.from, to: l.to, dep: l.dep.at, arr: l.arr.at, phase: l.phase })),
        });
      }
      await redis(['DEL', pickKey]);
      const now = Date.now();
      const flight = { ...leg, number: leg.number || number, date, added: now, checked: now, next: now + flightGap(leg, now), told: {} };
      // Already in the air (or down) when added: that's not news to be told again.
      if (leg.phase === 'flying') flight.told.off = true;
      if (['landed', 'cancelled', 'diverted'].includes(leg.phase)) flight.told[leg.phase === 'landed' ? 'landed' : leg.phase] = true;
      const others = mine.filter((f) => flightId(f) !== flightId(flight));
      if (others.length >= FLIGHTS_MOST) return reply(res, 409, { error: 'full' });
      const list = [...others, flight].sort((a, b) => a.dep.sched - b.dep.sched);
      // Only the next one up is looked at often; one added behind it waits till the day before.
      if (list.find((f) => !finished(f)) !== flight) flight.next = lookAgain(flight, now, false);
      await redis(saveFlights(who, list));
      await notify(to, flightNote(who, flight, 'added'), 'flight', req.headers.host);
      return reply(res, 200, { ok: true, flight: shownFlight(flight), flights: list.map(shownFlight) });
    }

    // Your capybara's mood, which the other phone shows; an empty mood clears it.
    // Pooping keeps the mood it covers (`under`), which comes back once it's over or taken off.
    if (action === 'mood') {
      const at = Date.now();
      if (body.mood && !MOODS.includes(body.mood)) return reply(res, 400, { error: 'mood' });
      const [kept] = await redis(['GET', `mood:${who}`]);
      let was = null;
      try { was = kept ? JSON.parse(kept) : null; } catch {}
      const left = (m) => (m ? MOOD_SECONDS - Math.floor((at - m.at) / 1000) : 0);
      const under = was && (was.mood === 'pooping' ? was.under : was);
      const back = under && under.mood !== 'pooping' && left(under) > 0 ? { mood: under.mood, at: under.at } : null;
      if (!body.mood) {
        // Taking pooping off brings back what was under it; taking anything else off clears it.
        if (was && was.mood === 'pooping' && back) {
          await redis(['SET', `mood:${who}`, JSON.stringify(back), 'EX', left(back)]);
          return reply(res, 200, { ok: true, mood: back.mood, at: back.at });
        }
        await redis(['DEL', `mood:${who}`]);
        return reply(res, 200, { ok: true, mood: null, at });
      }
      const poop = body.mood === 'pooping';
      const saved = poop && back ? { mood: body.mood, at, under: back } : { mood: body.mood, at };
      await redis(['SET', `mood:${who}`, JSON.stringify(saved), 'EX', poop ? Math.max(POOP_SECONDS, left(back)) : MOOD_SECONDS]);
      const fresh = !Number(body.at) || at - Number(body.at) < 5 * 60e3;
      if (poop && fresh) {
        const [first] = await redis(['SET', `poopcool:${who}`, '1', 'NX', 'EX', POOP_COOL_SECONDS]);
        if (first === 'OK') await notify(otherOf(who), { kind: 'mood', mood: 'pooping', from: who, at }, 'mood', req.headers.host);
      }
      return reply(res, 200, { ok: true, mood: body.mood, at });
    }

    // The capsule machine: a recipe picked to cook together, taken back, or made.
    if (action === 'gacha') {
      const recipe = body.recipe == null ? null : body.recipe;
      if (recipe !== null && !Object.hasOwn(RECIPES, recipe)) return reply(res, 400, { error: 'recipe' });
      // Until 4am where the phone is; a phone that doesn't say gets half a day.
      const left = Number.isFinite(body.until) ? body.until - Date.now() : null;
      if (left !== null && (left <= 0 || left > DINNER_MAX_MS)) return reply(res, 400, { error: 'until' });
      const at = Date.now(), until = left !== null ? Math.round(body.until) : at + DINNER_SECONDS * 1000;
      const keep = Math.ceil((until - at) / 1000);
      if (body.made) {
        if (!recipe) return reply(res, 400, { error: 'recipe' });
        const [was] = await redis(['HGET', 'gacha:made', recipe]);
        const before = was ? JSON.parse(was) : { n: 0 };
        await redis(
          ['HSET', 'gacha:made', recipe, JSON.stringify({ n: (before.n || 0) + 1, at })],
          ['SET', 'gacha:done', JSON.stringify({ recipe, by: who, at, until }), 'EX', keep],
          ['DEL', 'gacha:pick'],
        );
      } else if (!recipe) {
        await redis(['DEL', 'gacha:pick']);
      } else {
        await redis(['SET', 'gacha:pick', JSON.stringify({ recipe, by: who, at, until }), 'EX', keep], ['DEL', 'gacha:done']);
        await notify(otherOf(who), { kind: 'gacha', from: who, recipe, name: RECIPES[recipe], at }, 'gacha', req.headers.host);
      }
      const [pick, made, done] = await redis(['GET', 'gacha:pick'], ['HGETALL', 'gacha:made'], ['GET', 'gacha:done']);
      return reply(res, 200, { ok: true, gacha: gachaOf(pick, made, done) });
    }

    // The lucky mandarin: the server picks, so both phones see the same answer, and the other one
    // hears about every spin.
    if (action === 'spin') {
      const [fresh] = await redis(['SET', 'cool:spin', 1, 'EX', SPIN_COOL_SECONDS, 'NX']);
      if (fresh !== 'OK') return reply(res, 429, { error: 'spinning' });
      // Only the server picks, so nobody can choose their own answer. A spin made offline stays on
      // that phone.
      const spin = { by: who, winner: PEOPLE[crypto.randomInt(PEOPLE.length)], at: Date.now() };
      await redis(['SET', 'spin:last', JSON.stringify(spin), 'EX', KEEP_SECONDS]);
      await notify(otherOf(who), { kind: 'spin', ...spin }, 'spin', req.headers.host);
      return reply(res, 200, { ok: true, ...spin });
    }

    if (action === 'send') {
      const [fresh] = await redis(['SET', `cool:${who}`, 1, 'EX', COOL_SECONDS, 'NX']);
      if (fresh !== 'OK') return reply(res, 200, { ok: true, quiet: true });
      const to = otherOf(who), at = Date.now();
      await redis(['SET', `last:${to}`, JSON.stringify({ from: who, at }), 'EX', KEEP_SECONDS]);
      const delivered = await notify(to, { kind: 'love', from: who, at }, 'love', req.headers.host);
      return reply(res, 200, { ok: true, delivered });
    }

    return reply(res, 400, { error: 'action' });
  } catch (err) {
    console.error(err);
    return reply(res, 500, { error: 'server' });
  }
}
