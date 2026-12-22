// What every part of the server shares: the two of them, the store (Upstash Redis), each phone's pass,
// and how an answer is sent.
import crypto from 'node:crypto';

export const PEOPLE = ['Jonny', 'Ellis'];
export const otherOf = (who) => (who === 'Jonny' ? 'Ellis' : 'Jonny');

export const env = process.env;
const REDIS_URL = env.KV_REST_API_URL || env.UPSTASH_REDIS_REST_URL;
const REDIS_TOKEN = env.KV_REST_API_TOKEN || env.UPSTASH_REDIS_REST_TOKEN;
const PIN = String(env.SPRING_PIN || '').trim();
export const configured = () => REDIS_URL && REDIS_TOKEN && env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY && /^\d{4}$/.test(PIN);

// The keys the phones see in their inbox. Writing to any of them moves the spring's version on (the
// VERSION key), so a phone that already has the latest is told so in one small look instead of being
// sent everything again.
export const VERSION = 'spring:ver';
const SEEN = /^(bouquet|pressed|flowers|seed|gacha|last|spin|mood|notes|boatread|outfit|onway|weather|flight|recipes|keeps|xmas|wish|stops|play|plans|letters|album|garden):/;
const WRITES = new Set(['SET', 'DEL', 'HSET', 'HSETNX', 'HDEL', 'HINCRBY', 'SADD', 'SREM', 'ZADD', 'ZREM', 'ZREMRANGEBYSCORE',
  'EXPIRE', 'INCR', 'LPUSH', 'RPUSH', 'LTRIM', 'LREM', 'GETDEL']);
const changesInbox = ([op, key]) => WRITES.has(String(op).toUpperCase()) && SEEN.test(String(key));

// Runs Redis commands in one round trip through Upstash's REST API, and returns their results in order.
export const redis = async (...commands) => {
  const bump = commands.some(changesInbox);
  const res = await fetch(`${REDIS_URL}/pipeline`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${REDIS_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(bump ? [...commands, ['INCR', VERSION]] : commands),
  });
  if (!res.ok) throw new Error(`storage answered ${res.status}`);
  const out = (await res.json()).map((r) => {
    if (r.error) throw new Error(r.error);
    return r.result;
  });
  return bump ? out.slice(0, -1) : out;
};

// The phone keeps a request id while a send is uncertain. Store the receipt
// in the same Redis operation as its effects, even if two retries overlap.
export const receiptKey = (kind, who, id) => 'receipt:' + kind + ':' + who + ':' +
  (typeof id === 'string' && /^[A-Za-z0-9_-]{8,64}$/.test(id) ? id : crypto.randomUUID());
const ONCE = `-- spring:once
local old = redis.call('GET', KEYS[1])
if old then return {0, old} end
local options = cjson.decode(ARGV[2])
if options.exists and redis.call('HEXISTS', unpack(options.exists)) == 0 then return {-1, 'gone'} end
if options.limit and redis.call('HLEN', options.limit[1]) >= options.limit[2] then return {-1, 'full'} end
if options.photos and redis.call('HLEN', options.photos[1]) >= options.photos[2] then return {-1, 'albumFull'} end
for i, command in ipairs(cjson.decode(ARGV[3])) do
  table.insert(command, 2, KEYS[i + 1])
  redis.call(unpack(command))
end
redis.call('SET', KEYS[1], ARGV[1])
return {1, ARGV[1]}`;
export const writeOnce = async (key, value, writes, options = {}) => {
  const commands = [...writes, ['INCR', VERSION]];
  const keys = [key, ...commands.map((cmd) => cmd[1])];
  const args = commands.map(([op, , ...rest]) => [op, ...rest.map(String)]);
  const [[status, result]] = await redis(['EVAL', ONCE, keys.length, ...keys,
    value, JSON.stringify(options), JSON.stringify(args)]);
  return { added: status === 1, result, error: status === -1 ? result : null };
};

export const sha = (s) => crypto.createHash('sha256').update(String(s)).digest();
export const pinOk = (pin) => typeof pin === 'string' && pin.length <= 20 && crypto.timingSafeEqual(sha(pin.trim()), sha(PIN));
// Each phone that joins gets a long pass of its own; only its fingerprint is stored.
export const deviceKey = (token) => `device:${sha(token).toString('hex')}`;
// A phone's pass stays good only while two things are unchanged: the code (so changing the code in
// Vercel signs every phone out, which is what to do about a lost phone) and the sign-out count (from
// an earlier "Sign out every phone" button; passes made before then stay signed out).
export const pinTag = () => sha(`pin:${PIN}`).toString('hex').slice(0, 12);
export const deviceRecord = (who, epoch) => JSON.stringify({ who, e: Number(epoch) || 0, p: pinTag() });

// An open spring checks in every 20 seconds (more often while both are there); a phone counts as here
// for a little longer than that.
export const HERE_SECONDS = 50;
// For notifications, only a check-in in the last half minute counts: a phone can put the app away
// without managing to say so, and nothing should go missing for long after that.
export const HERE_FOR_PUSH_MS = 30e3;
// A note written with no signal is sent later with the time it was written; it must be recent.
export const QUEUED_MAX_AGE = 1000 * 60 * 60 * 48;
// How long an unread "thinking of you" waits to be seen when the app next opens.
export const KEEP_SECONDS = 60 * 60 * 24 * 30;

export const reply = (res, status, body) => res.status(status).json(body);
// A number within limits (to one decimal place), or null.
export const num = (v, lo, hi) => (typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi ? Math.round(v * 10) / 10 : null);
export const clip = (v, n) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, n) : null);
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
