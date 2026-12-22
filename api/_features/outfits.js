// The wardrobe: what each one's capybara is wearing, which the other phone shows too.
import { redis, reply } from '../_lib/core.js';

// What each one can wear from their own wardrobe: one thing on the head, one on the face, one at the
// neck, and one outfit (pyjamas, swimwear, a Christmas jumper, a Lunar New Year top, qipao, áo dài,
// Burmese longyi or htamein, a graduation gown or wedding clothes).
const matching = ['yukata', 'overalls', 'varsity'];
const WARDROBES = {
  Jonny: {
    head: ['beanie', 'cap', 'bucket', 'chef', 'headphones', 'souwester', 'umbrella', 'earmuffs', 'santa', 'antlers', 'witch', 'party', 'mortarboard', 'tophat', 'luckycap', 'nonla', 'gaungbaung'],
    face: ['sunglasses', 'specs', 'snorkel', 'goggles', 'thanaka', 'sleepmask'],
    neck: ['bowtie', 'scarf', 'lei', 'swimring', 'lights'],
    body: [...matching, 'pjs', 'trunks', 'jumper', 'lunartop', 'aodai', 'longyi', 'gradgown', 'tux'],
  },
  Ellis: {
    head: ['bow', 'sunhat', 'beret', 'crown', 'bunny', 'umbrella', 'earmuffs', 'bobble', 'santa', 'antlers', 'witch', 'party', 'mortarboard', 'tiara', 'buns', 'nonla', 'padauk'],
    face: ['hearts', 'specs', 'snorkel', 'goggles', 'stars', 'thanaka', 'sleepmask'],
    neck: ['pearls', 'scarf', 'lei', 'swimring', 'lights'],
    body: [...matching, 'pjs', 'swimsuit', 'jumper', 'qipao', 'aodai', 'htamein', 'gradgown', 'gown'],
  },
};

const SLOTS = ['head', 'face', 'neck', 'body'];
// An outfit nobody's touched for this long is taken off.
const KEEP_SECONDS = 60 * 60 * 24 * 45;

export const actions = {
  // What your capybara is wearing, which the other phone shows too.
  outfit: async ({ body, who, req, res }) => {
    const wearing = {};
    for (const slot of SLOTS) {
      const item = body[slot] == null ? null : body[slot];
      if (item !== null && !WARDROBES[who][slot].includes(item)) return reply(res, 400, { error: 'outfit' });
      wearing[slot] = item;
    }
    // It stays on until it's changed. The phone says when each thing was put on (`on`), and when the
    // few that tidy themselves away come off (`off`: pyjamas in the morning, the Christmas things
    // after Christmas), so both phones take them off at the same moment. (Rain and cold things come off
    // when the weather where the wearer is stops calling for them, which the phones work out.)
    const now = Date.now();
    for (const map of ['on', 'off']) {
      const v = body[map] && typeof body[map] === 'object' ? body[map] : {};
      const clean = {};
      for (const slot of SLOTS) {
        if (v[slot] == null || !wearing[slot]) continue;
        if (!Number.isFinite(v[slot]) || v[slot] < now - KEEP_SECONDS * 1000 || v[slot] > now + 40 * 864e5) return reply(res, 400, { error: 'outfit' });
        clean[slot] = Math.round(v[slot]);
      }
      wearing[map] = clean;
    }
    await redis(['SET', `outfit:${who}`, JSON.stringify(wearing), 'EX', KEEP_SECONDS]);
    return reply(res, 200, { ok: true, ...wearing });
  },
};

export const inbox = {
  reads: () => [['GET', 'outfit:Jonny'], ['GET', 'outfit:Ellis']],
  shape: ([jonny, ellis]) => ({ outfits: { Jonny: jonny ? JSON.parse(jonny) : {}, Ellis: ellis ? JSON.parse(ellis) : {} } }),
};
