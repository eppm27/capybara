// Trains and buses between your places, from Transport for NSW's trip planner, and "On my way": the
// trip one of you is on, which the other one sees.
import { env, otherOf, redis, reply, wait } from '../_lib/core.js';
import { notify } from '../_lib/push.js';

// The key is the free one from opendata.transport.nsw.gov.au, kept in Vercel as TFNSW_API_KEY.
const TFNSW = env.TFNSW_URL || 'https://api.transport.nsw.gov.au/v1/tp';
// Your stops: the ones the trains card picks between, the same on both phones. Either of you can add
// one (found by name in the trip planner, so it's kept with its stop id) or take one off. The first
// six have no id kept with them: theirs is looked up by name once and kept.
const STOPS_KEY = 'stops:list', STOPS_MOST = 8, STOPS_LEAST = 2;
const DEFAULT_STOPS = [['townhall', 'Town Hall'], ['central', 'Central'], ['redfern', 'Redfern'], ['burwood', 'Burwood'], ['rhodes', 'Rhodes'], ['sefton', 'Sefton']]
  .map(([key, name]) => ({ key, name }));
const stopsOf = (raw) => {
  try { const list = JSON.parse(raw); if (Array.isArray(list) && list.length >= STOPS_LEAST) return list; } catch {}
  return DEFAULT_STOPS;
};
const readStops = async () => stopsOf((await redis(['GET', STOPS_KEY]))[0]);
// What the phones see of them (the stop ids stay here).
const shownStops = (stops) => stops.map(({ key, name }) => ({ key, name }));
const routeOf = (route, stops) => {
  const [from, to] = typeof route === 'string' ? route.split(':') : [];
  return from && to && from !== to && stops.some((s) => s.key === from) && stops.some((s) => s.key === to) ? `${from}:${to}` : null;
};
const TRIPS_SECONDS = 60;
// "On my way": the trip one of you is taking, shown to the other until a little after it gets in.
const ONWAY_AFTER_MS = 20 * 60e3;
const onwayFrom = (t, stops) => {
  const stop = (k) => stops.find((s) => s.key === k);
  if (!t || typeof t !== 'object' || !stop(t.from) || !stop(t.to) || t.from === t.to) return null;
  const leaves = Number(t.leaves), arrives = Number(t.arrives), now = Date.now();
  if (!Number.isFinite(leaves) || !Number.isFinite(arrives) || arrives <= leaves || arrives - leaves > 3 * 3600e3) return null;
  if (leaves < now - 2 * 3600e3 || leaves > now + 3 * 3600e3 || arrives < now - ONWAY_AFTER_MS) return null;
  const lines = (Array.isArray(t.lines) ? t.lines : []).slice(0, 4).map((l) => ({
    line: typeof l?.line === 'string' ? l.line.slice(0, 12) : '',
    mode: ['train', 'metro', 'bus'].includes(l?.mode) ? l.mode : 'train',
  }));
  // The names go with it, so it still reads right if one of the stops is taken off on the way.
  return { from: t.from, to: t.to, fromName: stop(t.from).name, toName: stop(t.to).name, leaves: Math.round(leaves), arrives: Math.round(arrives), lines };
};

// The routes kept fresh are the ones either of you has looked at in the last few days (the newest
// ten), rather than every pair of stops: with eight stops that would be fifty-six.
const WANT_KEY = 'trips:want', WANT_DAYS = 3, WANT_MOST = 10;
const wanted = (raw, stops) => {
  const list = [];
  for (let i = 0; i + 1 < (raw || []).length; i += 2) {
    const route = routeOf(raw[i], stops), at = Number(raw[i + 1]);
    if (route && at > Date.now() - WANT_DAYS * 864e5) list.push([route, at]);
  }
  const routes = list.sort((a, b) => b[1] - a[1]).slice(0, WANT_MOST).map(([r]) => r);
  return routes.length ? routes : [routeOf('central:rhodes', stops), routeOf('rhodes:central', stops)].filter(Boolean);
};
// Trains, the Metro and buses; no coaches, ferries, light rail, school buses or On Demand buses.
const RAIL = { 1: 'train', 2: 'metro', 5: 'bus' };
const NOT_RAIL = { excludedMeans: 'checkbox', exclMOT_4: '1', exclMOT_7: '1', exclMOT_9: '1', exclMOT_10: '1', exclMOT_11: '1' };
// Walking, between stops or within a station. Anything else in a journey is a ride.
const WALK = new Set([99, 100]);
const isRide = (l) => l.transportation?.product && !WALK.has(Number(l.transportation.product.class));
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
const stopId = async (stop) => {
  if (stop.id) return stop.id;
  const [kept] = await redis(['GET', `stop:${stop.key}`]);
  if (kept) return kept;
  const found = await tfnsw('stop_finder', { type_sf: 'stop', name_sf: `${stop.name} Station`, TfNSWSF: 'true' });
  const stops = (found.locations || []).filter((l) => l.type === 'stop' && l.id);
  const best = stops.find((l) => l.isBest) || stops.sort((a, b) => (b.matchQuality || 0) - (a.matchQuality || 0))[0];
  if (!best) throw Object.assign(new Error(`no stop for ${stop.key}`), { why: 'stops' });
  await redis(['SET', `stop:${stop.key}`, String(best.id), 'EX', 60 * 60 * 24 * 30]);
  return String(best.id);
};
// A stop found by name, for adding: stations and Metro stops first (the one the planner thinks you
// mean before all), then bus stops. Only ones with trains, the Metro or buses.
const modesOf = (l) => (Array.isArray(l.modes) ? l.modes : Array.isArray(l.productClasses) ? l.productClasses : []).map(Number);
const findStops = async (q) => {
  const found = await tfnsw('stop_finder', { type_sf: 'stop', name_sf: q, TfNSWSF: 'true' });
  const seen = new Set();
  return (found.locations || [])
    .filter((l) => l.type === 'stop' && l.id && modesOf(l).some((m) => RAIL[m]) && !seen.has(String(l.id)) && seen.add(String(l.id)))
    .map((l) => {
      const modes = modesOf(l), kind = modes.includes(1) ? 'train' : modes.includes(2) ? 'metro' : 'bus';
      const name = String(l.disassembledName || l.name || '').split(',')[0].replace(/ (Station|Light Rail)$/, '').trim().slice(0, 30);
      return { id: String(l.id).slice(0, 40), name, where: String(l.parent?.name || '').slice(0, 40), kind, best: Boolean(l.isBest), q: Number(l.matchQuality) || 0 };
    })
    .filter((s) => s.name)
    .sort((a, b) => b.best - a.best || (b.kind !== 'bus') - (a.kind !== 'bus') || b.q - a.q)
    .slice(0, 6)
    .map(({ best, q, ...s }) => s);
};
// The trip planner takes the date and time in Sydney.
export const sydneyNow = (at = Date.now()) => {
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

// Asks for every pair of stations and saves them all as one, for the phones to read straight away.
// A scheduler calls this every couple of minutes; it does nothing if the trips were refreshed in the
// last minute or a refresh is already running, so calling it more often costs nothing.
const TRIPS_KEEP = 60 * 60 * 12;
export const refreshTrips = async () => {
  const [kept, want, stopsRaw] = await redis(['GET', 'trips:all'], ['HGETALL', WANT_KEY], ['GET', STOPS_KEY]);
  const before = kept ? JSON.parse(kept) : { routes: {}, at: 0 };
  const stops = stopsOf(stopsRaw), ROUTES = wanted(want, stops).map((r) => r.split(':'));
  if (Date.now() - before.at < TRIPS_SECONDS * 1000) return before;
  const [locked] = await redis(['SET', 'trips:busy', '1', 'NX', 'EX', 50]);
  if (locked !== 'OK') return before;
  // Only the routes still wanted are kept.
  const routes = {}, got = {};
  for (const [from, to] of ROUTES) {
    const k = `${from}:${to}`;
    if (before.routes?.[k]) { routes[k] = before.routes[k]; got[k] = before.got?.[k] || before.at; }
  }
  let why = null, fresh = 0;
  // Nothing new is started after 15 seconds, counted from here, so even a last ask that's turned away
  // and tried again (up to 8 seconds, a second's wait, then 8 more) ends inside the server's 30.
  const begun = Date.now(), late = () => Date.now() - begun > 15e3;
  try {
    // The stations are looked up one after another (only the first time; they're kept after).
    const ids = {};
    for (const s of stops.filter((x) => ROUTES.some((r) => r.includes(x.key)))) {
      if (late()) throw Object.assign(new Error('out of time finding stops'), { why: 'slow' });
      const known = s.id || (await redis(['GET', `stop:${s.key}`]))[0];
      ids[s.key] = known || await stopId(s);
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
  // A route fetched on its own while this was running (see tripsFor) is kept too.
  const [now] = await redis(['GET', 'trips:all']);
  const meanwhile = now ? JSON.parse(now) : null;
  for (const [k, list] of Object.entries(meanwhile?.routes || {})) {
    if (!routes[k] && ROUTES.some(([a, b]) => `${a}:${b}` === k)) { routes[k] = list; got[k] = meanwhile.got?.[k] || meanwhile.at; }
  }
  const after = { routes, got, at: Date.now() };
  await redis(['SET', 'trips:all', JSON.stringify(after), 'EX', TRIPS_KEEP]);
  return after;
};
// A route nobody's looked at lately is fetched on its own the first time it's picked, so it shows in
// a moment rather than at the next refresh.
const tripsFor = async (route, saved, stops) => {
  if (saved.routes?.[route]) return saved;
  const [first] = await redis(['SET', `trips:one:${route}`, '1', 'NX', 'EX', 20]);
  if (first !== 'OK') return saved;
  try {
    const [from, to] = route.split(':').map((k) => stops.find((s) => s.key === k));
    const ids = [await stopId(from), await stopId(to)];
    const list = await tripsBetween(ids[0], ids[1]);
    const [now] = await redis(['GET', 'trips:all']);
    const latest = now ? JSON.parse(now) : { routes: {}, got: {}, at: Date.now() };
    const after = { ...latest, routes: { ...latest.routes, [route]: list }, got: { ...latest.got, [route]: Date.now() } };
    await redis(['SET', 'trips:all', JSON.stringify(after), 'EX', TRIPS_KEEP]);
    return after;
  } catch (e) {
    console.error('trips, one route', route, e.message);
    return { ...saved, why: saved.why || e.why || 'odd' };
  } finally {
    await redis(['DEL', `trips:one:${route}`]);
  }
};

// The trips for the phone, with when each route was last fetched. Nothing yet, and nothing wrong,
// means another refresh is still under way.
const tripsReply = (res, saved) => {
  if (!Object.keys(saved.routes || {}).length) return reply(res, 502, { error: 'transport', why: saved.why || 'updating' });
  return reply(res, 200, { routes: saved.routes, got: saved.got || {}, at: saved.at });
};
// The route the phone is showing, noted as wanted (so it's kept fresh from now on).
const markWanted = async (body) => {
  const stops = await readStops();
  const route = routeOf(body.route, stops);
  if (route) await redis(['HSET', WANT_KEY, route, Date.now()], ['EXPIRE', WANT_KEY, 30 * 864e2]);
  return { route, stops };
};
const STOP_ID = /^[A-Za-z0-9:._-]{1,40}$/;

export const actions = {
  // The next few trains or buses from one of your stations to another.
  trips: async ({ body, who, req, res }) => {
    if (!env.TFNSW_API_KEY) return reply(res, 503, { error: 'no-key' });
    const { route, stops } = await markWanted(body);
    // Whatever was saved last, straight away; the phone asks for a refresh itself if it's old.
    const [kept] = await redis(['GET', 'trips:all']);
    let saved = kept ? JSON.parse(kept) : await refreshTrips();
    if (route) saved = await tripsFor(route, saved, stops);
    return tripsReply(res, saved);
  },

  refresh: async ({ body, who, req, res }) => {
    if (!env.TFNSW_API_KEY) return reply(res, 503, { error: 'no-key' });
    const { route, stops } = await markWanted(body);
    let saved = await refreshTrips();
    if (route) saved = await tripsFor(route, saved, stops);
    return tripsReply(res, saved);
  },

  // Looking for a stop to add, by name.
  findStop: async ({ body, res }) => {
    if (!env.TFNSW_API_KEY) return reply(res, 503, { error: 'no-key' });
    const q = typeof body.q === 'string' ? body.q.trim() : '';
    if (q.length < 2 || q.length > 60) return reply(res, 400, { error: 'q' });
    try { return reply(res, 200, { found: await findStops(q) }); }
    catch (e) { console.error('find stop', e.message); return reply(res, 502, { error: 'transport', why: e.why || 'odd' }); }
  },

  // Adding one of the stops found. Eight at most; the same stop isn't added twice.
  addStop: async ({ body, res }) => {
    const id = typeof body.id === 'string' ? body.id : '', name = typeof body.name === 'string' ? body.name.trim().slice(0, 30) : '';
    if (!STOP_ID.test(id) || !name) return reply(res, 400, { error: 'stop' });
    const stops = await readStops();
    const key = `s${id.replace(/[^A-Za-z0-9]/g, '').slice(0, 24)}`;
    if (stops.some((s) => s.key === key || s.id === id || s.name.toLowerCase() === name.toLowerCase())) return reply(res, 200, { ok: true, stops: shownStops(stops) });
    if (stops.length >= STOPS_MOST) return reply(res, 409, { error: 'full', stops: shownStops(stops) });
    const after = [...stops, { key, name, id }];
    await redis(['SET', STOPS_KEY, JSON.stringify(after)]);
    return reply(res, 200, { ok: true, key, stops: shownStops(after) });
  },

  // Taking one off. Two are always left, to go from one to the other.
  dropStop: async ({ body, res }) => {
    const stops = await readStops();
    if (!stops.some((s) => s.key === body.key)) return reply(res, 200, { ok: true, stops: shownStops(stops) });
    if (stops.length <= STOPS_LEAST) return reply(res, 409, { error: 'few', stops: shownStops(stops) });
    const after = stops.filter((s) => s.key !== body.key);
    await redis(['SET', STOPS_KEY, JSON.stringify(after)]);
    return reply(res, 200, { ok: true, stops: shownStops(after) });
  },

  // On my way: the trip you're taking, which the other one sees (with a notification), until a
  // little after it gets in. Sent again with no trip, it's taken back.
  onway: async ({ body, who, req, res }) => {
    const to = otherOf(who);
    if (body.trip == null) {
      // The other phone, if it's open, hears there's news and looks again.
      await redis(['DEL', `onway:${who}`], ['INCR', `news:${to}`]);
      return reply(res, 200, { ok: true, onway: null });
    }
    const way = onwayFrom(body.trip, await readStops());
    if (!way) return reply(res, 400, { error: 'onway' });
    const onway = { ...way, at: Date.now() };
    const keep = Math.max(60, Math.ceil((onway.arrives + ONWAY_AFTER_MS - Date.now()) / 1000));
    await redis(['SET', `onway:${who}`, JSON.stringify(onway), 'EX', keep]);
    const line = onway.lines.map((l) => l.line || (l.mode === 'bus' ? 'Bus' : '')).filter(Boolean).join(' → ');
    await notify(to, { kind: 'onway', from: who, to: onway.toName, line, arrives: onway.arrives }, 'onway', req.headers.host);
    return reply(res, 200, { ok: true, onway });
  },
};

export const inbox = {
  reads: () => [['GET', 'onway:Jonny'], ['GET', 'onway:Ellis'], ['GET', STOPS_KEY]],
  shape: ([jonny, ellis, stops]) => ({
    onways: { Jonny: jonny ? JSON.parse(jonny) : null, Ellis: ellis ? JSON.parse(ellis) : null },
    stops: shownStops(stopsOf(stops)),
  }),
};
