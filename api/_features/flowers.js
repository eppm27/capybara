// Flowers: a bouquet picked from the day's meadow, wrapped and sent. It waits in a jar on the rocks
// on the day it arrives (longer if it's watered), the flowers in it are pressed into the book of the
// one it was for, and one stem can be sent back.
import crypto from 'node:crypto';
import { otherOf, redis, reply, clip, QUEUED_MAX_AGE } from '../_lib/core.js';
import { notify } from '../_lib/push.js';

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
// A bouquet is kept a few days at most: it's only in the jar on the day it came, and a day more for
// each day it's watered.
const KEEP_SECONDS = 60 * 60 * 24 * 4;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

const secretOf = (stems) => {
  const n = {};
  for (const s of stems) n[s.k] = (n[s.k] || 0) + 1;
  const hit = SECRETS.find(([, needs]) => Object.entries(needs).every(([k, c]) => (n[k] || 0) >= c));
  return hit ? hit[0] : null;
};
const read = (raw) => { try { return raw ? JSON.parse(raw) : null; } catch { return null; } };
// A bouquet goes to the other phone: the jar, the book, a notification.
const deliver = async (to, bouquet, req, backKind = null) => {
  const kinds = [...new Set(bouquet.stems.map((s) => s.k))];
  const cmds = [['SET', `bouquet:${to}`, JSON.stringify(bouquet), 'EX', KEEP_SECONDS], ['SADD', `pressed:${to}`, ...kinds]];
  if (bouquet.secret) cmds.push(['SADD', 'flowers:secrets', bouquet.secret]);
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
    const [old] = await redis(['GET', `bouquet:${to}`]);
    if (read(old)?.id === id) return reply(res, 200, { ok: true, id });
    const at = Number.isFinite(body.at) && body.at <= Date.now() && Date.now() - body.at < QUEUED_MAX_AGE ? Math.round(body.at) : Date.now();
    const tag = clip(typeof body.tag === 'string' ? body.tag.replace(/\s+/g, ' ') : null, TAG_MAX);
    const bouquet = { id, from: who, at, stems: clean, paper: body.paper, ribbon: body.ribbon, tag, secret: secretOf(clean), days: 0 };
    await deliver(to, bouquet, req);
    return reply(res, 200, { ok: true, id, secret: bouquet.secret });
  },

  // Watering the flowers in your jar keeps them another day; once a day, by your phone's calendar.
  water: async ({ body, who, res }) => {
    if (typeof body.day !== 'string' || !DAY.test(body.day)) return reply(res, 400, { error: 'water' });
    const [raw] = await redis(['GET', `bouquet:${who}`]);
    const b = read(raw);
    if (!b) return reply(res, 404, { error: 'gone' });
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
    // Still in their jar: given less than a day ago, or a day more for each day it was watered (the
    // phones count to midnight; this errs a little long, which only keeps a stem from being alone).
    const inJar = theirs && theirs.stems.length < JAR_MAX && Date.now() - theirs.at < ((theirs.days || 0) + 1) * 26 * 60 * 60 * 1000;
    const back = inJar
      ? { ...theirs, stems: [...theirs.stems, { k: stem.k, back: 1 }] }
      : { id: crypto.randomBytes(12).toString('base64url'), from: who, at: Date.now(), stems: [{ k: stem.k }],
        paper: null, ribbon: b.ribbon, tag: null, secret: null, days: 0, back: true };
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
// you has found, and the day a rare one grows for you.
export const inbox = {
  reads: (who) => [['GET', 'bouquet:Jonny'], ['GET', 'bouquet:Ellis'], ['SMEMBERS', `pressed:${who}`], ['SMEMBERS', 'flowers:secrets'], ['GET', `seed:${who}`]],
  shape: ([jonny, ellis, pressed, secrets, seed]) => ({
    bouquets: { Jonny: read(jonny), Ellis: read(ellis) },
    pressed: pressed || [],
    secrets: secrets || [],
    seedDay: seed || null,
  }),
};
