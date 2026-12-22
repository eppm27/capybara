import crypto from 'node:crypto';
import { redis, reply, clip, otherOf, receiptKey, writeOnce } from '../_lib/core.js';
import { notify } from '../_lib/push.js';

const KEY = 'plans:both';
const upcoming = (flat) => flat.filter((_, i) => i % 2).map((v) => JSON.parse(v))
  .filter((p) => p.at > Date.now() - 3600e3).sort((a, b) => a.at - b.at);
const list = async () => upcoming((await redis(['HGETALL', KEY]))[0]);
export const actions = {
  plan: async ({ body, who, req, res }) => {
    const { id, at, remove } = body;
    const title = clip(body.title, 80);
    const key = receiptKey('plan', who, body.requestId);
    const [flat, recorded] = await redis(['HGETALL', KEY], ['GET', key]);
    const current = upcoming(flat);
    if (recorded) return reply(res, 200, { ok: true, plans: current });
    const old = current.find((p) => p.id === id);
    if ((id != null || remove) && !old) return reply(res, 404, { error: 'gone' });
    let saved;
    if (remove) saved = await writeOnce(key, id, [['HDEL', KEY, id]]);
    else {
      if (!title || !Number.isSafeInteger(at) || at <= Date.now() || at > Date.now() + 3660 * 864e5)
        return reply(res, 400, { error: 'plan' });
      if (!old && current.length >= 50) return reply(res, 409, { error: 'full' });
      const plan = { id: old?.id || crypto.randomUUID(), title, at, by: who, place: clip(body.place, 120) };
      const expired = flat.filter((key, i) => !(i % 2) && !current.some((p) => p.id === key));
      saved = await writeOnce(key, plan.id, [['HSET', KEY, plan.id, JSON.stringify(plan)],
        ...(expired.length ? [['HDEL', KEY, ...expired]] : [])], old ? { exists: [KEY, id] } : {});
    }
    if (saved.error) return reply(res, 404, { error: saved.error });
    if (saved.added) await notify(otherOf(who), { kind: 'plan', from: who }, 'plan', req.headers.host).catch(() => {});
    return reply(res, 200, { ok: true, plans: await list() });
  },
};
export const inbox = {
  reads: () => [['HGETALL', KEY]],
  shape: ([flat]) => ({ plans: upcoming(flat) }),
};
