// The lucky mandarin: the server picks, so both phones see the same answer.
import crypto from 'node:crypto';
import { PEOPLE, otherOf, redis, reply, KEEP_SECONDS } from '../_lib/core.js';
import { notify } from '../_lib/push.js';
import { tally } from './newyear.js';

// One spin of the lucky mandarin at a time, while the last one is still turning.
const SPIN_COOL_SECONDS = 3;

export const actions = {
  // The lucky mandarin: the server picks, so both phones see the same answer, and the other one
  // hears about every spin.
  spin: async ({ body, who, req, res }) => {
    const [fresh] = await redis(['SET', 'cool:spin', 1, 'EX', SPIN_COOL_SECONDS, 'NX']);
    if (fresh !== 'OK') return reply(res, 429, { error: 'spinning' });
    // Only the server picks, so nobody can choose their own answer. A spin made offline stays on
    // that phone.
    const spin = { by: who, winner: PEOPLE[crypto.randomInt(PEOPLE.length)], at: Date.now() };
    await redis(['SET', 'spin:last', JSON.stringify(spin), 'EX', KEEP_SECONDS], ...tally(`spins:${who}`, `won:${spin.winner}`));
    await notify(otherOf(who), { kind: 'spin', ...spin }, 'spin', req.headers.host);
    return reply(res, 200, { ok: true, ...spin });
  },
};

export const inbox = {
  reads: () => [['GET', 'spin:last']],
  shape: ([spin]) => ({ spin: spin ? JSON.parse(spin) : null }),
};
