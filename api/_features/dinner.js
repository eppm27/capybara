// Dinner: the capsule machine's pick, and what the two have made together.
import { otherOf, redis, reply } from '../_lib/core.js';
import { notify } from '../_lib/push.js';
import { keepsake } from './keeps.js';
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

// The pick (if any), what was made tonight (if anything), and how many times each recipe has been
// made, as the phones read them.
const gachaOf = (pick, flat, done, custom) => {
  const made = {};
  for (let i = 1; i < (flat || []).length; i += 2) {
    try { made[flat[i - 1]] = JSON.parse(flat[i]); } catch {}
  }
  return { pick: pick ? JSON.parse(pick) : null, done: done ? JSON.parse(done) : null, made, custom: customOf(custom) };
};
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
        ['DEL', 'gacha:pick'],
        ...keepsake({ kind: 'dish', recipe, name, by: who, at }),
      );
    } else if (!recipe) {
      await redis(['DEL', 'gacha:pick']);
    } else {
      await redis(['SET', 'gacha:pick', JSON.stringify({ recipe, by: who, at, until }), 'EX', keep], ['DEL', 'gacha:done']);
      await notify(otherOf(who), { kind: 'gacha', from: who, recipe, name, at }, 'gacha', req.headers.host);
    }
    const [pick, made, done, custom] = await redis(['GET', 'gacha:pick'], ['HGETALL', 'gacha:made'], ['GET', 'gacha:done'], ['HGETALL', CUSTOM]);
    return reply(res, 200, { ok: true, gacha: gachaOf(pick, made, done, custom) });
  },
};

export const inbox = {
  reads: () => [['GET', 'gacha:pick'], ['HGETALL', 'gacha:made'], ['GET', 'gacha:done'], ['HGETALL', CUSTOM]],
  shape: ([pick, made, done, custom]) => ({ gacha: gachaOf(pick, made, done, custom) }),
};
