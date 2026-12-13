// Moods: each one's capybara face, which the other phone shows.
import { otherOf, redis, reply } from '../_lib/core.js';
import { notify } from '../_lib/push.js';

// A mood lasts half a day unless it's changed or cleared.
const MOOD_SECONDS = 60 * 60 * 12;
const MOODS = ['sleepy', 'happy', 'missing', 'hungry', 'gym', 'pooping'];
// Pooping is over in a few minutes, and it's the one mood that's also sent as a notification, at most
// once every 10 minutes, and not if it was picked with no signal and only arrives long after.
const POOP_SECONDS = 60 * 15;
const POOP_COOL_SECONDS = 60 * 10;

export const actions = {
  // Your capybara's mood, which the other phone shows; an empty mood clears it.
  // Pooping keeps the mood it covers (`under`), which comes back once it's over or taken off.
  mood: async ({ body, who, req, res }) => {
    const at = Date.now();
    if (body.mood && !MOODS.includes(body.mood)) return reply(res, 400, { error: 'mood' });
    const [kept] = await redis(['GET', `mood:${who}`]);
    let was = null;
    try { was = kept ? JSON.parse(kept) : null; } catch {}
    const left = (m) => (m ? MOOD_SECONDS - Math.floor((at - m.at) / 1000) : 0);
    const under = was && (was.mood === 'pooping' ? was.under : was);
    const back = under && under.mood !== 'pooping' && left(under) > 0 ? { mood: under.mood, at: under.at } : null;
    if (!body.mood) {
      // Taking pooping off brings back what was under it; taking anything else off clears it.
      if (was && was.mood === 'pooping' && back) {
        await redis(['SET', `mood:${who}`, JSON.stringify(back), 'EX', left(back)]);
        return reply(res, 200, { ok: true, mood: back.mood, at: back.at });
      }
      await redis(['DEL', `mood:${who}`]);
      return reply(res, 200, { ok: true, mood: null, at });
    }
    const poop = body.mood === 'pooping';
    const saved = poop && back ? { mood: body.mood, at, under: back } : { mood: body.mood, at };
    await redis(['SET', `mood:${who}`, JSON.stringify(saved), 'EX', poop ? Math.max(POOP_SECONDS, left(back)) : MOOD_SECONDS]);
    const fresh = !Number(body.at) || at - Number(body.at) < 5 * 60e3;
    if (poop && fresh) {
      const [first] = await redis(['SET', `poopcool:${who}`, '1', 'NX', 'EX', POOP_COOL_SECONDS]);
      if (first === 'OK') await notify(otherOf(who), { kind: 'mood', mood: 'pooping', from: who, at }, 'mood', req.headers.host);
    }
    return reply(res, 200, { ok: true, mood: body.mood, at });
  },
};

export const inbox = {
  reads: () => [['GET', 'mood:Jonny'], ['GET', 'mood:Ellis']],
  shape: ([jonny, ellis]) => ({ moods: { Jonny: jonny ? JSON.parse(jonny) : null, Ellis: ellis ? JSON.parse(ellis) : null } }),
};
