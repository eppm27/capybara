// The wardrobe: what each one's capybara is wearing, which the other phone shows too.
import { redis, reply } from '../_lib/core.js';

// What each one can wear from their own wardrobe: one thing on the head, one on the face, one at the
// neck, and one outfit (pyjamas or wedding clothes).
const WARDROBES = {
  Jonny: {
    head: ['beanie', 'cap', 'bucket', 'chef', 'bandana', 'headphones', 'souwester', 'umbrella', 'earmuffs', 'trapper', 'santa', 'tophat', 'cowboy', 'mortarboard'],
    face: ['sunglasses', 'specs', 'goggles', 'moustache', 'snorkel'],
    neck: ['bowtie', 'scarf', 'cape', 'lei', 'swimring'],
    body: ['pjs', 'tux'],
  },
  Ellis: {
    head: ['bow', 'flower', 'clips', 'sunhat', 'beret', 'crown', 'catears', 'earmuffs', 'bunny', 'umbrella', 'bobble', 'antlers', 'headscarf', 'tiara'],
    face: ['hearts', 'specs', 'goggles', 'gum', 'stars'],
    neck: ['pearls', 'scarf', 'lei', 'swimring', 'ribbon'],
    body: ['pjs', 'gown'],
  },
};

export const actions = {
  // What your capybara is wearing, which the other phone shows too.
  outfit: async ({ body, who, req, res }) => {
    const wearing = {};
    for (const slot of ['head', 'face', 'neck', 'body']) {
      const item = body[slot] == null ? null : body[slot];
      if (item !== null && !WARDROBES[who][slot].includes(item)) return reply(res, 400, { error: 'outfit' });
      wearing[slot] = item;
    }
    // It lasts until midnight where the wearer is: the phone says when that is, and both phones take
    // it off then. (An older phone sends the day it was put on instead.)
    const left = Number.isFinite(body.until) ? body.until - Date.now() : null;
    if (left !== null && (left <= 0 || left > 26 * 60 * 60 * 1000)) return reply(res, 400, { error: 'outfit' });
    if (left !== null) wearing.until = Math.round(body.until);
    else wearing.day = typeof body.day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.day) ? body.day : null;
    const keep = left !== null ? Math.ceil(left / 1000) : 2 * 24 * 60 * 60;
    await redis(['SET', `outfit:${who}`, JSON.stringify(wearing), 'EX', keep]);
    return reply(res, 200, { ok: true, ...wearing });
  },
};

export const inbox = {
  reads: () => [['GET', 'outfit:Jonny'], ['GET', 'outfit:Ellis']],
  shape: ([jonny, ellis]) => ({ outfits: { Jonny: jonny ? JSON.parse(jonny) : {}, Ellis: ellis ? JSON.parse(ellis) : {} } }),
};
