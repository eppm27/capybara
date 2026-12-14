// Each phone: joining once with the 4-digit code, where to send it notifications, and whether it has
// the spring open right now.
import crypto from 'node:crypto';
import { env, PEOPLE, otherOf, redis, reply, pinOk, deviceKey, deviceRecord, pinTag } from '../_lib/core.js';
import { subscriptionFrom } from '../_lib/push.js';

// Four digits are quick to guess unless guessing is slow: a place gets this many wrong tries an hour,
// and everyone together gets this many, after which joining waits for places that have got it wrong.
// A place that hasn't still gets one try, so someone else's guessing can't lock out a phone joining
// with the right code. Phones that have joined carry on.
const TRIES_PER_PLACE = 5;
const TRIES_IN_ALL = 20;

// Joining is the one thing a phone does before it has a pass.
export const join = async ({ body, req, res }) => {
  if (!PEOPLE.includes(body.who)) return reply(res, 400, { error: 'who' });
  const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown').split(',')[0].trim();
  const here = `pinfails:${ip}`, all = 'pinfails:all';
  const [placeTries, allTries] = await redis(['GET', here], ['GET', all]);
  const wrongHere = Number(placeTries) || 0;
  if (wrongHere >= TRIES_PER_PLACE || (Number(allTries) >= TRIES_IN_ALL && wrongHere > 0)) return reply(res, 429, { error: 'wait' });
  if (!pinOk(body.pin)) {
    // The first wrong try starts the hour; later ones only add to it.
    await redis(['SET', here, 0, 'EX', 3600, 'NX'], ['INCR', here], ['SET', all, 0, 'EX', 3600, 'NX'], ['INCR', all]);
    return reply(res, 401, { error: 'pin' });
  }
  const token = crypto.randomBytes(32).toString('base64url');
  const [epoch] = await redis(['GET', 'devices:epoch']);
  await redis(['SET', deviceKey(token), deviceRecord(body.who, epoch)]);
  return reply(res, 200, { ok: true, token, who: body.who, key: env.VAPID_PUBLIC_KEY });
};

export const actions = {
  subscribe: async ({ body, who, req, res }) => {
    const sub = subscriptionFrom(body.subscription);
    if (!sub) return reply(res, 400, { error: 'subscription' });
    // A phone belongs to one of them at a time: if it was set up as the other before, it moves over.
    await redis(['HSET', `subs:${who}`, sub.endpoint, JSON.stringify({ ...sub, p: pinTag() })], ['HDEL', `subs:${otherOf(who)}`, sub.endpoint]);
    return reply(res, 200, { ok: true });
  },

  // A quick check every few seconds while both have the spring open: has anything been sent since, and
  // is the other one still here? (The phone then asks for the inbox, which says what. The inbox, every
  // 20 seconds, is also what keeps this one counted as here.)
  ping: async ({ body, who, req, res }) => {
    const [news, otherHere] = await redis(['GET', `news:${who}`], ['GET', `here:${otherOf(who)}`]);
    return reply(res, 200, { ok: true, news: Number(news) || 0, together: Boolean(otherHere) });
  },

  // The spring was closed or put away on this phone, so it no longer counts as here.
  leave: async ({ body, who, req, res }) => {
    await redis(['DEL', `here:${who}`]);
    return reply(res, 200, { ok: true });
  },
};
