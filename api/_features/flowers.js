// Flowers: a bouquet picked from the day's meadow, wrapped and sent. It waits in a jar on the rocks
// on the day it arrives (longer if it's watered), the flowers in it are pressed into the book of the
// one it was for.
import crypto from 'node:crypto';
import { PEOPLE, otherOf, redis, reply, clip, QUEUED_MAX_AGE } from '../_lib/core.js';
import { notify } from '../_lib/push.js';
import { keepsake } from './keeps.js';
import { tally } from './newyear.js';

// Every flower that grows (js/features/flowers.js draws them), the wrapping, and the hidden mixes
// that have names of their own (the same list as on the phones).
const KINDS = ['daisy', 'tulip', 'rose', 'babys', 'carnation', 'forgetmenot', 'sunflower', 'frangipani', 'cosmos', 'lavender',
  'hibiscus', 'zinnia', 'chrysanthemum', 'dahlia', 'aster', 'marigold', 'camellia', 'wattle', 'pansy', 'snowdrop',
  'jacaranda', 'cherry', 'peony', 'sweetpea', 'waratah', 'clover',
  'jasmine', 'orchid', 'lotus', 'hydrangea', 'poppy', 'anemone', 'hellebore', 'paperwhite', 'daffodil', 'bluebell', 'moonflower', 'flannel'];
const PAPERS = ['kraft', 'blush', 'lilac', 'mint', 'cream'];
const RIBBONS = ['pink', 'lavender', 'red', 'cream'];
const SECRETS = [
  ['Sunday morning', { sunflower: 1, daisy: 1, babys: 1 }],
  ['Big romance', { rose: 2, tulip: 1 }],
  ['Island holiday', { frangipani: 2, cosmos: 1 }],
  ['Lavender fields', { lavender: 3 }],
  ['Daydream', { cosmos: 1, lavender: 1, babys: 1 }],
  ['Just us', { orchid: 1, jasmine: 2 }],
  ['By the spring', { lotus: 1, hydrangea: 1 }],
  ['Moonlit walk', { moonflower: 1, jasmine: 1 }],
];
const STEMS_MAX = 9;
const TAG_MAX = 60;
// A bouquet is kept a few days at most: it's only in the jar on the day it came (and the next, if it
// came in the evening), and a day more for each day it's watered.
const KEEP_SECONDS = 60 * 60 * 24 * 6;
// The day's meadow is the same on both phones, and so is what's been picked from it: each flower picked
// is kept (by its spot, which names the day) for a few days, then forgotten.
const SPOT = /^\d{4}-\d{2}-\d{2}-\d{1,2}$/;
const FIELD_MS = 3 * 24 * 60 * 60 * 1000;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

// The secret bouquet a mix makes. One that makes more than one counts as one not found yet, if there is
// one, so a big bouquet doesn't hide a new find behind an old one.
const secretOf = (stems, found = []) => {
  const n = {};
  for (const s of stems) n[s.k] = (n[s.k] || 0) + 1;
  const hits = SECRETS.filter(([, needs]) => Object.entries(needs).every(([k, c]) => (n[k] || 0) >= c)).map(([name]) => name);
  return hits.find((name) => !found.includes(name)) || hits[0] || null;
};
const read = (raw) => { try { return raw ? JSON.parse(raw) : null; } catch { return null; } };
// A bouquet goes to the other phone: the jar, the book, a notification.
// One with no paper (a stem sent back, from before) is always in a jar.
const inAJar = (b) => b.kept === 'jar' || !b.paper;

const deliver = async (to, bouquet, req) => {
  const kinds = [...new Set(bouquet.stems.map((s) => s.k))];
  const cmds = [['SET', `bouquet:${to}`, JSON.stringify(bouquet), 'EX', KEEP_SECONDS], ['SADD', `pressed:${to}`, ...kinds]];
  if (bouquet.secret) cmds.push(['SADD', 'flowers:secrets', bouquet.secret]);
  // Into the keepsakes, as it came.
  const { stems, paper, ribbon, tag, secret } = bouquet;
  cmds.push(...keepsake({ kind: 'flowers', from: otherOf(to), to, stems, paper, ribbon, tag, secret }), ...tally(`flowers:${otherOf(to)}`));
  await redis(...cmds);
  await notify(to, { kind: 'flowers', from: bouquet.from, at: bouquet.at }, 'flowers', req.headers.host);
};

export const actions = {
  // A bouquet for the other one. A newer one takes the place of the one in their jar.
  bouquet: async ({ body, who, req, res }) => {
    const stems = Array.isArray(body.stems) ? body.stems : [];
    if (!stems.length || stems.length > STEMS_MAX) return reply(res, 400, { error: 'flowers' });
    const clean = [];
    for (const s of stems) {
      if (!s || !KINDS.includes(s.k)) return reply(res, 400, { error: 'flowers' });
      clean.push(s.b ? { k: s.k, b: 1 } : { k: s.k });
    }
    if (!PAPERS.includes(body.paper) || !RIBBONS.includes(body.ribbon)) return reply(res, 400, { error: 'flowers' });
    // The phone names each bouquet, so one sent again after a lost connection only lands once.
    const id = typeof body.id === 'string' && /^[A-Za-z0-9_-]{8,40}$/.test(body.id) ? body.id : crypto.randomBytes(12).toString('base64url');
    const to = otherOf(who);
    const [old, found] = await redis(['GET', `bouquet:${to}`], ['SMEMBERS', 'flowers:secrets']);
    if (read(old)?.id === id) return reply(res, 200, { ok: true, id });
    const at = Number.isFinite(body.at) && body.at <= Date.now() && Date.now() - body.at < QUEUED_MAX_AGE ? Math.round(body.at) : Date.now();
    const tag = clip(typeof body.tag === 'string' ? body.tag.replace(/\s+/g, ' ') : null, TAG_MAX);
    const bouquet = { id, from: who, at, stems: clean, paper: body.paper, ribbon: body.ribbon, tag, secret: secretOf(clean, found || []), days: 0 };
    // Where in today's meadow they were picked, so they're gone from both phones' meadows.
    const spots = (Array.isArray(body.spots) ? body.spots : []).filter((x) => typeof x === 'string' && SPOT.test(x)).slice(0, STEMS_MAX);
    if (spots.length) {
      const now = Date.now();
      await redis(['ZADD', 'flowers:field', ...spots.flatMap((x) => [now, x])], ['ZREMRANGEBYSCORE', 'flowers:field', '-inf', now - FIELD_MS]);
    }
    await deliver(to, bouquet, req);
    return reply(res, 200, { ok: true, id, secret: bouquet.secret });
  },

  // Flowers that come to you are yours to keep how you like: in a jar (where they can be watered), or
  // wrapped just as they came. Wrapped ones can go into a jar later; once in a jar, they're unwrapped.
  keep: async ({ body, who, res }) => {
    if (!['jar', 'wrapped'].includes(body.how)) return reply(res, 400, { error: 'keep' });
    const [raw] = await redis(['GET', `bouquet:${who}`]);
    const b = read(raw);
    if (!b || b.id !== body.id) return reply(res, 404, { error: 'gone' });
    if (!inAJar(b) && b.kept !== body.how) {
      b.kept = body.how;
      await redis(['SET', `bouquet:${who}`, JSON.stringify(b), 'EX', KEEP_SECONDS]);
    }
    return reply(res, 200, { ok: true, kept: b.kept });
  },

  // Watering the flowers in your jar keeps them another day; once a day, by your phone's calendar.
  water: async ({ body, who, res }) => {
    if (typeof body.day !== 'string' || !DAY.test(body.day)) return reply(res, 400, { error: 'water' });
    const [raw] = await redis(['GET', `bouquet:${who}`]);
    const b = read(raw);
    if (!b) return reply(res, 404, { error: 'gone' });
    if (!inAJar(b)) return reply(res, 400, { error: 'wrapped' });
    if (b.watered !== body.day) {
      b.watered = body.day;
      b.days = Math.min(3, (b.days || 0) + 1);
      await redis(['SET', `bouquet:${who}`, JSON.stringify(b), 'EX', KEEP_SECONDS]);
    }
    return reply(res, 200, { ok: true, days: b.days, watered: b.watered });
  },

  // The bee left a seed: something rare grows in your meadow on the day given (tomorrow, for you).
  seed: async ({ body, who, res }) => {
    if (typeof body.day !== 'string' || !DAY.test(body.day)) return reply(res, 400, { error: 'seed' });
    await redis(['SET', `seed:${who}`, body.day, 'EX', 60 * 60 * 24 * 3]);
    return reply(res, 200, { ok: true, day: body.day });
  },
};

// Thirsty flowers: from 6pm on a jar's last night (by Sydney time, as the phones count it), whoever has
// it is asked once to water it, if watering can still keep it another day. The scheduler's link calls
// this every couple of minutes; it only looks in the evening.
const LATE_HOUR = 18, THIRSTY_MS = 6 * 36e5, WATER_MAX = 3;
const SYDNEY = new Intl.DateTimeFormat('en-AU', { timeZone: 'Australia/Sydney', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
const sydney = (ms) => {
  const p = Object.fromEntries(SYDNEY.formatToParts(ms).map((x) => [x.type, Number(x.value)]));
  return { ...p, ahead: Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(ms / 1000) * 1000 };
};
// The Sydney midnight that ends the day `ms` falls on.
const midnightAfter = (ms) => {
  const p = sydney(ms), wall = Date.UTC(p.year, p.month - 1, p.day + 1);
  return wall - sydney(wall - p.ahead).ahead;
};
// When the flowers go: midnight on the day they came, the next one if they came in the evening, and a
// day more for each day they've been watered (as js/features/flowers.js counts it).
const bouquetUntil = (b) => midnightAfter(b.at) + ((b.days || 0) + (sydney(b.at).hour >= LATE_HOUR ? 1 : 0)) * 864e5;
export const remindThirsty = async (host) => {
  const now = Date.now();
  if (sydney(now).hour < LATE_HOUR) return 0;
  const raws = await redis(...PEOPLE.map((who) => ['GET', `bouquet:${who}`]));
  let sent = 0;
  for (const [i, who] of PEOPLE.entries()) {
    const b = read(raws[i]);
    if (!b || !Number.isFinite(b.at) || !inAJar(b) || (b.days || 0) >= WATER_MAX) continue;
    const until = bouquetUntil(b);
    if (now >= until || until - now > THIRSTY_MS) continue;
    const [first] = await redis(['SET', `thirsty:${who}:${b.id}:${until}`, '1', 'EX', 60 * 60 * 24, 'NX']);
    if (first !== 'OK') continue;
    await notify(who, { kind: 'thirsty', from: b.from, at: now }, 'thirsty', host);
    sent += 1;
  }
  return sent;
};

// Both jars (each phone shows both on the rocks), your pressed flowers, the secret bouquets either of
// you has found, the day a rare one grows for you, and what's been picked from the meadow lately.
export const inbox = {
  reads: (who) => [['GET', 'bouquet:Jonny'], ['GET', 'bouquet:Ellis'], ['SMEMBERS', `pressed:${who}`], ['SMEMBERS', 'flowers:secrets'], ['GET', `seed:${who}`],
    ['ZRANGE', 'flowers:field', 0, -1]],
  shape: ([jonny, ellis, pressed, secrets, seed, field]) => ({
    field: field || [],
    bouquets: { Jonny: read(jonny), Ellis: read(ellis) },
    pressed: pressed || [],
    secrets: secrets || [],
    seedDay: seed || null,
  }),
};
