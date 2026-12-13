// Trains and buses between your places, from Transport for NSW's trip planner, and "On my way": the
// trip one of you is on, which the other one sees.
import { env, otherOf, redis, reply, wait } from '../_lib/core.js';
import { notify } from '../_lib/push.js';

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

// Every pair of a city station and a home station, both ways, all asked for together.
const CITY_SIDE = ['townhall', 'central', 'redfern', 'burwood'], HOME_SIDE = ['rhodes', 'sefton'];
const ROUTES = CITY_SIDE.flatMap((c) => HOME_SIDE.flatMap((h) => [[c, h], [h, c]]));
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

export const actions = {
  // The next few trains or buses from one of your stations to another.
  trips: async ({ body, who, req, res }) => {
    if (!env.TFNSW_API_KEY) return reply(res, 503, { error: 'no-key' });
    // Whatever was saved last, straight away; the phone asks for a refresh itself if it's old.
    const [kept] = await redis(['GET', 'trips:all']);
    const saved = kept ? JSON.parse(kept) : await refreshTrips();
    return tripsReply(res, saved);
  },

  refresh: async ({ body, who, req, res }) => {
    if (!env.TFNSW_API_KEY) return reply(res, 503, { error: 'no-key' });
    return tripsReply(res, await refreshTrips());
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
    const way = onwayFrom(body.trip);
    if (!way) return reply(res, 400, { error: 'onway' });
    const onway = { ...way, at: Date.now() };
    const keep = Math.max(60, Math.ceil((onway.arrives + ONWAY_AFTER_MS - Date.now()) / 1000));
    await redis(['SET', `onway:${who}`, JSON.stringify(onway), 'EX', keep]);
    const line = onway.lines.map((l) => l.line || (l.mode === 'bus' ? 'Bus' : '')).filter(Boolean).join(' → ');
    await notify(to, { kind: 'onway', from: who, to: stationName(onway.to), line, arrives: onway.arrives }, 'onway', req.headers.host);
    return reply(res, 200, { ok: true, onway });
  },
};

export const inbox = {
  reads: () => [['GET', 'onway:Jonny'], ['GET', 'onway:Ellis']],
  shape: ([jonny, ellis]) => ({ onways: { Jonny: jonny ? JSON.parse(jonny) : null, Ellis: ellis ? JSON.parse(ellis) : null } }),
};
