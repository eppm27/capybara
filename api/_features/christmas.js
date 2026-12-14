// Christmas Day's present: whoever taps it first unwraps it, for both of them.
import { env, otherOf, redis, reply } from '../_lib/core.js';
import { notify } from '../_lib/push.js';

const sydney = new Intl.DateTimeFormat('en-CA', { timeZone: 'Australia/Sydney', year: 'numeric', month: '2-digit', day: '2-digit' });
// The year and day at home. SPRING_DAY=12-25 pretends it's that day, for trying it on this computer.
const today = () => {
  const [y, m, d] = sydney.format(new Date()).split('-');
  return { year: y, day: /^\d\d-\d\d$/.test(env.SPRING_DAY || '') ? env.SPRING_DAY : `${m}-${d}` };
};
// Kept past Boxing Day, then it's gone till next year.
const PRESENT_SECONDS = 60 * 60 * 24 * 3;

export const actions = {
  unwrap: async ({ who, req, res }) => {
    const { year, day } = today();
    if (day !== '12-25') return reply(res, 409, { error: 'not yet' });
    const key = `xmas:${year}`, present = { by: who, at: Date.now() };
    // Only the first tap counts; a second one just hears who got there first.
    const [first, kept] = await redis(['SET', key, JSON.stringify(present), 'EX', PRESENT_SECONDS, 'NX'], ['GET', key]);
    if (first !== 'OK') return reply(res, 200, { ok: true, present: kept ? JSON.parse(kept) : null });
    await notify(otherOf(who), { kind: 'present', from: who, at: present.at }, 'present', req.headers.host);
    return reply(res, 200, { ok: true, present });
  },
};

export const inbox = {
  reads: () => [['GET', `xmas:${today().year}`]],
  shape: ([present]) => ({ present: present ? JSON.parse(present) : null }),
};
