// Keep one of each briefly, so a quick cuddle after a snack still arrives.
// Wake the open app's quick check without buzzing a phone in a pocket.
import { redis, reply, otherOf } from '../_lib/core.js';

export const actions = {
  play: async ({ who, body, res }) => {
    const { kind } = body;
    if (!['cuddle', 'feed'].includes(kind)) return reply(res, 400, { error: 'play' });
    const [fresh] = await redis(['SET', 'playcool:' + who + ':' + kind, 1, 'NX', 'EX', 2]);
    if (fresh) {
      const to = otherOf(who);
      await redis(['SET', 'play:' + to + ':' + kind, JSON.stringify({ kind, from: who, at: Date.now() }), 'EX', 60],
        ['INCR', 'news:' + to]);
    }
    return reply(res, 200, { ok: true });
  },
};
export const inbox = {
  reads: (who) => [['GET', 'play:' + who + ':feed'], ['GET', 'play:' + who + ':cuddle']],
  shape: (values) => ({ plays: values.filter(Boolean).map((v) => JSON.parse(v)).sort((a, b) => a.at - b.at) }),
};
