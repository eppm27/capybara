// Notifications: where each phone can be reached, and sending one to every phone of one of them.
import webpush from 'web-push';
import { env, redis, pinTag, HERE_FOR_PUSH_MS } from './core.js';

// Notifications only go to the browsers' own push services, never to any other address.
const PUSH_HOSTS = ['fcm.googleapis.com', 'push.services.mozilla.com', 'push.apple.com', 'notify.windows.com'];
const pushHostOk = (host) => PUSH_HOSTS.some((h) => host === h || host.endsWith(`.${h}`));

export const subscriptionFrom = (s) => {
  if (!s || typeof s.endpoint !== 'string' || s.endpoint.length > 1000 || !s.keys) return null;
  const { p256dh, auth } = s.keys;
  if (typeof p256dh !== 'string' || typeof auth !== 'string' || p256dh.length > 200 || auth.length > 100) return null;
  let url;
  try { url = new URL(s.endpoint); } catch { return null; }
  if (url.protocol !== 'https:' || !pushHostOk(url.hostname)) return null;
  return { endpoint: s.endpoint, keys: { p256dh, auth } };
};

// Sends one notification to every phone of one of them, and forgets phones that have gone.
// With the spring open on their phone, there's no notification: it plays out in the spring instead,
// which checks for news every few seconds while both are there (`news` counts each thing sent to them).
// An iPhone must show something for every notification sent, or it stops taking them, so none is sent.
export const notify = async (to, payload, topic, host) => {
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
