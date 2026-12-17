// The weather where each phone is, shared so the other one can see it, and how far apart you are.
import { redis, reply, num } from '../_lib/core.js';

// Each phone shares the forecast where it is, so the other can see it, with only a very rough area
// (to the nearest half degree, about 50 km) to tell whether you're both in the same place. It's kept
// for a day and a half, past which it's too old to be worth showing.
const WEATHER_SECONDS = 60 * 60 * 36;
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

// Where each phone was when it was last opened, to about 1 km, only so the card can say how far apart
// you are when you're close. The phones are only ever told the distance, never where the other one is.
// Kept for twelve hours; after that it's too old to say anything.
const NEAR_SECONDS = 60 * 60 * 12;
const spot = (v, lim) => (typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= lim ? Math.round(v * 100) / 100 : null);
const kmBetween = (a, b) => {
  const r = Math.PI / 180, h = Math.sin(((b.lat - a.lat) * r) / 2) ** 2
    + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lon - a.lon) * r) / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(h)));
};

export const actions = {
  // The forecast where this phone is: now, today and tomorrow, the next hours, sunset and the weekend.
  // Only the weather is kept, not the place.
  weather: async ({ body, who, req, res }) => {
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
  },
  // Where this phone is now, to about 1 km (it's rounded here too, whatever's sent).
  near: async ({ body, who, res }) => {
    const lat = spot(body.lat, 90), lon = spot(body.lon, 180);
    if (lat === null || lon === null) return reply(res, 400, { error: 'near' });
    await redis(['SET', `weather:near:${who}`, JSON.stringify({ lat, lon, at: Date.now() }), 'EX', NEAR_SECONDS]);
    return reply(res, 200, { ok: true });
  },
};

export const inbox = {
  reads: () => [['GET', 'weather:Jonny'], ['GET', 'weather:Ellis'], ['GET', 'weather:near:Jonny'], ['GET', 'weather:near:Ellis']],
  // How far apart you are goes out as just the distance, and when the older of the two was found.
  // Until both have one, just whose is still to come.
  shape: ([jonny, ellis, nearJonny, nearEllis], who) => {
    const a = nearJonny ? JSON.parse(nearJonny) : null, b = nearEllis ? JSON.parse(nearEllis) : null;
    const mine = who === 'Jonny' ? a : b, theirs = who === 'Jonny' ? b : a;
    return {
      weathers: { Jonny: jonny ? JSON.parse(jonny) : null, Ellis: ellis ? JSON.parse(ellis) : null },
      near: a && b ? { km: Math.round(kmBetween(a, b) * 10) / 10, at: Math.min(a.at, b.at) } : { mine: Boolean(mine), theirs: Boolean(theirs) },
    };
  },
};
