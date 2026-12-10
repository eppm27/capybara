// The spring's little server, shared by Jonny's and Ellis's phones. It checks the secret code,
// remembers where to send each of them a notification, and passes on "thinking of you".
//
// It needs these set in Vercel (Project → Settings → Environment Variables):
//   SPRING_CODE                       the secret code both phones type in once (8 characters or more)
//   VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY  the pair of keys notifications are signed with
//   KV_REST_API_URL, KV_REST_API_TOKEN   added by connecting an Upstash Redis database to the project
import crypto from 'node:crypto';
import webpush from 'web-push';

const PEOPLE = ['Jonny', 'Ellis'];
const otherOf = (who) => (who === 'Jonny' ? 'Ellis' : 'Jonny');

// Wrong codes from one place, within an hour, before that place has to wait.
const MAX_TRIES = 8;
// One "thinking of you" every few seconds at most, however many times a capybara is held.
const COOL_SECONDS = 3;
// How long an unread "thinking of you" waits to be seen when the app next opens.
const KEEP_SECONDS = 60 * 60 * 24 * 30;
// Notifications only go to the browsers' own push services, never to any other address.
const PUSH_HOSTS = ['fcm.googleapis.com', 'push.services.mozilla.com', 'push.apple.com', 'notify.windows.com'];
const pushHostOk = (host) => PUSH_HOSTS.some((h) => host === h || host.endsWith(`.${h}`));

const env = process.env;
const REDIS_URL = env.KV_REST_API_URL || env.UPSTASH_REDIS_REST_URL;
const REDIS_TOKEN = env.KV_REST_API_TOKEN || env.UPSTASH_REDIS_REST_TOKEN;
const configured = () =>
  REDIS_URL && REDIS_TOKEN && env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY && (env.SPRING_CODE || '').trim().length >= 8;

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

// Typed on a phone, the code may pick up a capital letter or a stray space; neither counts.
const tidy = (code) => String(code).trim().toLowerCase().replace(/\s+/g, ' ');
const digest = (code) => crypto.createHash('sha256').update(tidy(code)).digest();
const codeOk = (code) => typeof code === 'string' && code.length <= 200 && crypto.timingSafeEqual(digest(code), digest(env.SPRING_CODE));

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

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return reply(res, 405, { error: 'post only' });
  if (!configured()) return reply(res, 503, { error: 'setup' });
  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const { action, code, who } = body;
  try {
    const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown').split(',')[0].trim();
    const triesKey = `tries:${ip}`;
    const [tries] = await redis(['GET', triesKey]);
    if (Number(tries) >= MAX_TRIES) return reply(res, 429, { error: 'wait' });
    if (!codeOk(code)) {
      // The first wrong try starts the hour; later ones only add to it.
      await redis(['SET', triesKey, 0, 'EX', 3600, 'NX'], ['INCR', triesKey]);
      return reply(res, 401, { error: 'code' });
    }
    if (action === 'check') return reply(res, 200, { ok: true, key: env.VAPID_PUBLIC_KEY });
    if (!PEOPLE.includes(who)) return reply(res, 400, { error: 'who' });

    if (action === 'subscribe') {
      const sub = subscriptionFrom(body.subscription);
      if (!sub) return reply(res, 400, { error: 'subscription' });
      // A phone belongs to one of them at a time: if it was set up as the other before, it moves over.
      await redis(['HSET', `subs:${who}`, sub.endpoint, JSON.stringify(sub)], ['HDEL', `subs:${otherOf(who)}`, sub.endpoint]);
      return reply(res, 200, { ok: true });
    }

    if (action === 'inbox') {
      const [last] = await redis(['GET', `last:${who}`]);
      return reply(res, 200, { ok: true, last: last ? JSON.parse(last) : null });
    }

    if (action === 'send') {
      const [fresh] = await redis(['SET', `cool:${who}`, 1, 'EX', COOL_SECONDS, 'NX']);
      if (fresh !== 'OK') return reply(res, 200, { ok: true, quiet: true });
      const to = otherOf(who), at = Date.now();
      const [, flat] = await redis(['SET', `last:${to}`, JSON.stringify({ from: who, at }), 'EX', KEEP_SECONDS], ['HGETALL', `subs:${to}`]);
      const subs = [];
      for (let i = 1; i < (flat || []).length; i += 2) subs.push(JSON.parse(flat[i]));
      webpush.setVapidDetails(env.VAPID_SUBJECT || `https://${req.headers.host}`, env.VAPID_PUBLIC_KEY, env.VAPID_PRIVATE_KEY);
      const payload = JSON.stringify({ kind: 'love', from: who, at });
      const results = await Promise.allSettled(
        subs.map((s) => webpush.sendNotification(s, payload, { TTL: 60 * 60 * 24, urgency: 'high', topic: 'love' })),
      );
      // A phone that has uninstalled the app, or turned notifications off, is forgotten.
      const gone = subs.filter((s, i) => results[i].status === 'rejected' && [404, 410].includes(results[i].reason?.statusCode));
      if (gone.length) await redis(['HDEL', `subs:${to}`, ...gone.map((s) => s.endpoint)]);
      for (const r of results) {
        if (r.status === 'rejected' && ![404, 410].includes(r.reason?.statusCode)) console.error('push failed', r.reason?.statusCode, r.reason?.body);
      }
      return reply(res, 200, { ok: true, delivered: results.filter((r) => r.status === 'fulfilled').length });
    }

    return reply(res, 400, { error: 'action' });
  } catch (err) {
    console.error(err);
    return reply(res, 500, { error: 'server' });
  }
}
