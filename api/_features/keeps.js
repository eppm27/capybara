// Keepsakes: the notes you've read, the flowers you've been given and the dinners you made together,
// kept for good (the newest few hundred), so the nice things don't fade with the spring.
import { redis, reply } from '../_lib/core.js';

const KEEPS = 'keeps:all';
const KEEPS_MAX = 400;
const PAGE = 60;

// The commands that keep one thing (added to whatever else is being saved at the time).
export const keepsake = (entry) => [['LPUSH', KEEPS, JSON.stringify({ ...entry, at: entry.at || Date.now() })], ['LTRIM', KEEPS, 0, KEEPS_MAX - 1]];

export const actions = {
  // The book, newest first, a page at a time.
  keeps: async ({ body, who, req, res }) => {
    const from = Number.isSafeInteger(body.from) && body.from >= 0 && body.from < KEEPS_MAX ? body.from : 0;
    const [list, count] = await redis(['LRANGE', KEEPS, from, from + PAGE - 1], ['LLEN', KEEPS]);
    const keeps = [];
    for (const raw of list || []) { try { keeps.push(JSON.parse(raw)); } catch {} }
    return reply(res, 200, { ok: true, keeps, more: from + PAGE < (Number(count) || 0) });
  },
};
