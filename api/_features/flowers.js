// Flowers: a bouquet picked from the day's meadow, wrapped and sent. It waits in a jar on the rocks
// on the day it arrives (longer if it's watered), the flowers in it are pressed into the book of the
// one it was for, and one stem can be sent back.
import crypto from 'node:crypto';
import { otherOf, redis, reply, clip, QUEUED_MAX_AGE } from '../_lib/core.js';
import { notify } from '../_lib/push.js';
import { keepsake } from './keeps.js';

// Every flower that grows (js/features/flowers.js draws them), the wrapping, and the hidden mixes
// that have names of their own (the same list as on the phones).
const KINDS = ['daisy', 'tulip', 'rose', 'babys', 'carnation', 'forgetmenot', 'sunflower', 'frangipani', 'cosmos', 'lavender',
  'hibiscus', 'zinnia', 'chrysanthemum', 'dahlia', 'aster', 'marigold', 'camellia', 'wattle', 'pansy', 'snowdrop',
  'jacaranda', 'cherry', 'peony', 'sweetpea', 'waratah', 'clover'];
const PAPERS = ['kraft', 'blush', 'lilac', 'mint', 'cream'];
const RIBBONS = ['pink', 'lavender', 'red', 'cream'];
const SECRETS = [
  ['Sunday morning', { sunflower: 1, daisy: 1, babys: 1 }],
  ['Big romance', { rose: 2, tulip: 1 }],
  ['Island holiday', { frangipani: 2, cosmos: 1 }],
  ['Lavender fields', { lavender: 3 }],
  ['Daydream', { cosmos: 1, lavender: 1, babys: 1 }],
];
const STEMS_MAX = 9;
// A jar holds a few more: stems sent back are tucked in with the flowers already there.
const JAR_MAX = 12;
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
// A single stem sent back has no paper: it's always in a jar.
const inAJar = (b) => b.kept === 'jar' || !b.paper;

const deliver = async (to, bouquet, req, backKind = null) => {
  const kinds = [...new Set(bouquet.stems.map((s) => s.k))];
  const cmds = [['SET', `bouquet:${to}`, JSON.stringify(bouquet), 'EX', KEEP_SECONDS], ['SADD', `pressed:${to}`, ...kinds]];
  if (bouquet.secret) cmds.push(['SADD', 'flowers:secrets', bouquet.secret]);
  // Into the keepsakes, as it came: a stem sent back on its own, or the bouquet.
  const { stems, paper, ribbon, tag, secret } = bouquet;
  cmds.push(...keepsake({ kind: 'flowers', from: otherOf(to), to, stems: backKind ? [{ k: backKind }] : stems, paper: backKind ? null : paper, ribbon, tag: backKind ? null : tag, secret: backKind ? null : secret }));
  await redis(...cmds);
  await notify(to, backKind ? { kind: 'flowerback', id: bouquet.id, from: otherOf(to), at: Date.now(), k: backKind }
    : { kind: 'flowers', id: bouquet.id, from: bouquet.from, at: bouquet.at, secret: bouquet.secret, tag: bouquet.tag }, 'flowers', req.headers.host);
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

  // One stem out of your jar, sent back. If their jar still has flowers in it (ones you gave them), it's
  // tucked in with those; otherwise it stands in their jar on its own.
  oneback: async ({ body, who, req, res }) => {
    const to = otherOf(who);
    const [raw, theirsRaw] = await redis(['GET', `bouquet:${who}`], ['GET', `bouquet:${to}`]);
    const b = read(raw), theirs = read(theirsRaw);
    const i = b ? b.stems.findIndex((s) => s.k === body.k) : -1;
    if (!b || b.back || b.sentBack || i < 0 || b.stems.length < 2) return reply(res, 400, { error: 'oneback' });
    const [stem] = b.stems.splice(i, 1);
    b.sentBack = stem.k;
    await redis(['SET', `bouquet:${who}`, JSON.stringify(b), 'EX', KEEP_SECONDS]);
    // Still in their jar: the phone says (it counts to midnight in its own time), as long as the jar
    // here is no older than it could be.
    const inJar = body.tuck === true && theirs && theirs.stems.length < JAR_MAX && Date.now() - theirs.at < ((theirs.days || 0) + 2) * 26 * 60 * 60 * 1000;
    const back = inJar
      ? { ...theirs, stems: [...theirs.stems, { k: stem.k, back: 1 }] }
      : { id: crypto.randomBytes(12).toString('base64url'), from: who, at: Date.now(), stems: [{ k: stem.k }],
        paper: null, ribbon: b.ribbon, tag: null, secret: null, days: 0, back: true, kept: 'jar' };
    await deliver(to, back, req, stem.k);
    return reply(res, 200, { ok: true, bouquet: b, tucked: !!inJar });
  },

  // The bee left a seed: something rare grows in your meadow on the day given (tomorrow, for you).
  seed: async ({ body, who, res }) => {
    if (typeof body.day !== 'string' || !DAY.test(body.day)) return reply(res, 400, { error: 'seed' });
    await redis(['SET', `seed:${who}`, body.day, 'EX', 60 * 60 * 24 * 3]);
    return reply(res, 200, { ok: true, day: body.day });
  },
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
