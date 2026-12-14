// "Thinking of you": holding the other one's capybara sends them a heart. Two hearts that cross (each
// sent within a few seconds of the other's) and the capybaras hold paws.
import { otherOf, redis, reply, KEEP_SECONDS } from '../_lib/core.js';
import { notify } from '../_lib/push.js';
import { tally } from './newyear.js';

// One "thinking of you" every few seconds at most, however many times a capybara is held.
const COOL_SECONDS = 3;
// How close together two hearts must be to cross, and how long before the next time can count.
const PAWS_MS = 8000;
const PAWS_COOL_SECONDS = 15;

export const actions = {
  send: async ({ body, who, req, res }) => {
    const [fresh] = await redis(['SET', `cool:${who}`, 1, 'EX', COOL_SECONDS, 'NX']);
    if (fresh !== 'OK') return reply(res, 200, { ok: true, quiet: true });
    const to = otherOf(who), at = Date.now();
    const [, theirs] = await redis(['SET', `last:${to}`, JSON.stringify({ from: who, at }), 'EX', KEEP_SECONDS], ['GET', `last:${who}`], ...tally(`hearts:${who}`));
    // Theirs came only just now: the two crossed. (Once, however many more fly in the next few seconds.)
    let paws = false;
    try { const h = theirs ? JSON.parse(theirs) : null; paws = Boolean(h) && h.from === to && at - h.at < PAWS_MS; } catch {}
    if (paws) {
      const [first] = await redis(['SET', 'paws:cool', 1, 'EX', PAWS_COOL_SECONDS, 'NX']);
      paws = first === 'OK';
      if (paws) await redis(...tally('paws'));
    }
    const delivered = await notify(to, { kind: 'love', from: who, at }, 'love', req.headers.host);
    return reply(res, 200, { ok: true, delivered, at, paws });
  },
};

// An unread heart waits to be seen when the app next opens.
export const inbox = {
  reads: (who) => [['GET', `last:${who}`]],
  shape: ([last]) => ({ last: last ? JSON.parse(last) : null }),
};
