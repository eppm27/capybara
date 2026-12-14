// "Thinking of you": holding the other one's capybara sends them a heart.
import { otherOf, redis, reply, KEEP_SECONDS } from '../_lib/core.js';
import { notify } from '../_lib/push.js';
import { tally } from './newyear.js';

// One "thinking of you" every few seconds at most, however many times a capybara is held.
const COOL_SECONDS = 3;

export const actions = {
  send: async ({ body, who, req, res }) => {
    const [fresh] = await redis(['SET', `cool:${who}`, 1, 'EX', COOL_SECONDS, 'NX']);
    if (fresh !== 'OK') return reply(res, 200, { ok: true, quiet: true });
    const to = otherOf(who), at = Date.now();
    await redis(['SET', `last:${to}`, JSON.stringify({ from: who, at }), 'EX', KEEP_SECONDS], ...tally(`hearts:${who}`));
    const delivered = await notify(to, { kind: 'love', from: who, at }, 'love', req.headers.host);
    return reply(res, 200, { ok: true, delivered });
  },
};

// An unread heart waits to be seen when the app next opens.
export const inbox = {
  reads: (who) => [['GET', `last:${who}`]],
  shape: ([last]) => ({ last: last ? JSON.parse(last) : null }),
};
