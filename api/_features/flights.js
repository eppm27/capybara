// Flights: one of you is on, looked up by number and day, which both phones see.
import { env, PEOPLE, otherOf, redis, reply, clip, num } from '../_lib/core.js';
import { notify } from '../_lib/push.js';

// A flight one of you is on, looked up by its number and day (AeroDataBox, through RapidAPI). Both
// phones see it, with a little plane in the spring, and the other one hears when it's added, takes
// off, runs late and lands. It's only looked up again when it's due (often near takeoff and landing,
// rarely in between), by the scheduler that keeps the trips fresh or by a phone that's open, and the
// lookups stop for the month before the free allowance runs out.
const FLIGHT_HOST = 'aerodatabox.p.rapidapi.com';
const FLIGHT_MONTH_MOST = 180, FLIGHT_ADD_MOST = 195;
const FLIGHT_KEEP_AFTER_MS = 3 * 3600e3;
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
export const refreshFlight = async (who, host, force = false) => {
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

export const actions = {
  // A flight you're on, by its number and the day it leaves (where it leaves from), added to the ones
  // you have. Sent with no number, the one with that id is taken off (or all of them, with no id).
  // The other one hears about it.
  flight: async ({ body, who, req, res }) => {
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
  },
};

// One that's due a look gets it now (the scheduler usually has already).
export const inbox = {
  reads: () => [],
  shape: async (_, who, req) => {
    const flights = {};
    for (const name of PEOPLE) {
      try { flights[name] = (await refreshFlight(name, req.headers.host)).map(shownFlight); } catch (e) { console.error('flight', e.message); flights[name] = []; }
    }
    return { flights };
  },
};
