// Dinner: the capsule machine's pick, and what the two have made together.
import { otherOf, redis, reply } from '../_lib/core.js';
import { notify } from '../_lib/push.js';
import { keepsake } from './keeps.js';
import { tally } from './newyear.js';
import { CUSTOM, customOf } from './recipes.js';

// The capsule machine: what's in it (the phone has the recipes; the server only needs to know the
// names, and keeps the ones you've added, see recipes.js), what the two have picked to cook, and every one they've made together. Dinner is for the night:
// a pick, and what was made, last until 4am where the phone is (the phone says when that is). Every pick
// tells the other phone, so its notification always has the latest one.
const RECIPES = {
  hotpot: 'Easy hotpot', kimchistew: 'Kimchi stew', misoramen: 'Miso ramen', udon: 'Udon in dashi', beefpho: 'Beef pho', coldnoodles: 'Korean cold noodles', chickenrice: 'Hainanese chicken rice',
  dumplings: 'Pan-fried dumplings', dumplingsoup: 'Dumpling soup', onseneggs: 'Onsen eggs on rice',
  soyeggs: 'Soy-marinated eggs', handrolls: 'Hand rolls', curry: 'Japanese curry', katsucurry: 'Katsu curry',
  friedrice: 'Egg fried rice', kimchirice: 'Kimchi fried rice', misopumpkin: 'Miso butter pumpkin', pumpkinsoup: 'Pumpkin soup',
  quesadilla: 'Kangaroo quesadillas', chickenpizza: 'Chicken-crust pepperoni pizza',
};
const DINNER_MAX_MS = 26 * 60 * 60 * 1000;
const DINNER_SECONDS = 60 * 60 * 12;
const GACHA_QUIET_SECONDS = 3 * 60;

// The pick (if any), what was made tonight (if anything), and how many times each recipe has been
// made, as the phones read them.
// The shopping list for tonight's pick: which of the things it needs (by their place in the list)
// either of you has got. It goes with the pick.
const GOT = 'gacha:got';
const NEED_MOST = 60;
const gotOf = (list) => [...new Set((list || []).map(Number).filter((i) => Number.isInteger(i) && i >= 0 && i < NEED_MOST))].sort((a, b) => a - b);
const gachaOf = (pick, flat, done, custom, got) => {
  const made = {};
  for (let i = 1; i < (flat || []).length; i += 2) {
    try { made[flat[i - 1]] = JSON.parse(flat[i]); } catch {}
  }
  return { pick: pick ? JSON.parse(pick) : null, done: done ? JSON.parse(done) : null, made, custom: customOf(custom), got: pick ? gotOf(got) : [] };
};
const READS = () => [['GET', 'gacha:pick'], ['HGETALL', 'gacha:made'], ['GET', 'gacha:done'], ['HGETALL', CUSTOM], ['SMEMBERS', GOT]];
// A recipe's name, from the machine's own or the ones you've added (null if there's no such recipe).
const nameOf = async (recipe) => {
  if (Object.hasOwn(RECIPES, recipe)) return RECIPES[recipe];
  if (!/^c[0-9a-f]{10}$/.test(recipe)) return null;
  const [raw] = await redis(['HGET', CUSTOM, recipe]);
  try { return raw ? JSON.parse(raw).name : null; } catch { return null; }
};

export const actions = {
  // The capsule machine: a recipe picked to cook together, taken back, or made.
  gacha: async ({ body, who, req, res }) => {
    const recipe = body.recipe == null ? null : body.recipe;
    const name = typeof recipe === 'string' ? await nameOf(recipe) : null;
    if (recipe !== null && !name) return reply(res, 400, { error: 'recipe' });
    // Until 4am where the phone is; a phone that doesn't say gets half a day.
    const left = Number.isFinite(body.until) ? body.until - Date.now() : null;
    if (left !== null && (left <= 0 || left > DINNER_MAX_MS)) return reply(res, 400, { error: 'until' });
    const at = Date.now(), until = left !== null ? Math.round(body.until) : at + DINNER_SECONDS * 1000;
    const keep = Math.ceil((until - at) / 1000);
    if (body.made) {
      if (!recipe) return reply(res, 400, { error: 'recipe' });
      const [was] = await redis(['HGET', 'gacha:made', recipe]);
      const before = was ? JSON.parse(was) : { n: 0 };
      await redis(
        ['HSET', 'gacha:made', recipe, JSON.stringify({ n: (before.n || 0) + 1, at })],
        ['SET', 'gacha:done', JSON.stringify({ recipe, by: who, at, until }), 'EX', keep],
        ['DEL', 'gacha:pick'], ['DEL', GOT],
        ...keepsake({ kind: 'dish', recipe, name, by: who, at }),
        ...tally('dishes'),
      );
    } else if (!recipe) {
      await redis(['DEL', 'gacha:pick'], ['DEL', GOT]);
    } else {
      // The same one picked again keeps what's been got for it; a different one starts a new list.
      const [was] = await redis(['GET', 'gacha:pick']);
      let same = false;
      try { same = Boolean(was) && JSON.parse(was).recipe === recipe; } catch {}
      await redis(['SET', 'gacha:pick', JSON.stringify({ recipe, by: who, at, until }), 'EX', keep], ['DEL', 'gacha:done'],
        same ? ['EXPIRE', GOT, keep] : ['DEL', GOT]);
      // One buzz for a pick: changing your mind straight after (another spin, a different capsule)
      // only shows in the app, which always has the latest.
      const [first] = await redis(['SET', `cool:gacha:${who}`, 1, 'EX', GACHA_QUIET_SECONDS, 'NX']);
      if (first === 'OK') await notify(otherOf(who), { kind: 'gacha', from: who, recipe, name, at }, 'gacha', req.headers.host);
      else await redis(['INCR', `news:${otherOf(who)}`]);
    }
    const [pick, made, done, custom, got] = await redis(...READS());
    return reply(res, 200, { ok: true, gacha: gachaOf(pick, made, done, custom, got) });
  },

  // Something on tonight's list got (or not after all), ticked on both phones. No notification: the
  // other phone sees it next time it looks, straight away if it's open.
  tick: async ({ body, who, res }) => {
    if (!Number.isInteger(body.i) || body.i < 0 || body.i >= NEED_MOST || typeof body.got !== 'boolean' || typeof body.recipe !== 'string') return reply(res, 400, { error: 'tick' });
    const [raw] = await redis(['GET', 'gacha:pick']);
    let pick = null;
    try { pick = raw ? JSON.parse(raw) : null; } catch {}
    if (!pick || pick.recipe !== body.recipe) return reply(res, 409, { error: 'gone' });
    const keep = Math.max(60, Math.ceil(((pick.until || 0) - Date.now()) / 1000));
    const [, , , got] = await redis(body.got ? ['SADD', GOT, body.i] : ['SREM', GOT, body.i], ['EXPIRE', GOT, keep], ['INCR', `news:${otherOf(who)}`], ['SMEMBERS', GOT]);
    return reply(res, 200, { ok: true, got: gotOf(got) });
  },
};

export const inbox = {
  reads: READS,
  shape: ([pick, made, done, custom, got]) => ({ gacha: gachaOf(pick, made, done, custom, got) }),
};
