// Keepsakes: the notes you've read, the flowers you've been given and the dinners you made together,
// kept for good (the newest few hundred), so the nice things don't fade with the spring.
import { redis, reply } from '../_lib/core.js';

export const KEEPS = 'keeps:all';
export const KEEPS_MAX = 400;
const PAGE = 60;

// The commands that keep one thing (added to whatever else is being saved at the time).
export const keepsake = (entry) => [['LPUSH', KEEPS, JSON.stringify({ ...entry, at: entry.at || Date.now() })], ['LTRIM', KEEPS, 0, KEEPS_MAX - 1]];

// A memory for today: something kept a year ago today, or else a month ago today (Sydney days),
// a note before flowers before a dinner. Nothing on a day with nothing.
const sydney = new Intl.DateTimeFormat('en-CA', { timeZone: 'Australia/Sydney', year: 'numeric', month: '2-digit', day: '2-digit' });
const dayOf = (at) => sydney.format(new Date(at));
const back = (day, months) => {
  const [y, m, d] = day.split('-').map(Number), total = y * 12 + (m - 1) - months;
  const ty = Math.floor(total / 12), tm = total % 12 + 1;
  // The 31st has no day a month before in a shorter month: nothing then.
  if (d > new Date(Date.UTC(ty, tm, 0)).getUTCDate()) return null;
  return `${ty}-${String(tm).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
};
const RANK = { note: 0, flowers: 1, dish: 2 };
export const memoryOf = (keeps, now = Date.now()) => {
  const today = dayOf(now);
  for (const [months, ago] of [[12, 'year'], [1, 'month']]) {
    const day = back(today, months);
    const found = day && keeps.filter((k) => k && k.at && RANK[k.kind] !== undefined && dayOf(k.at) === day)
      .sort((a, b) => RANK[a.kind] - RANK[b.kind])[0];
    if (found) return { ago, day: today, keep: found };
  }
  return { day: today, keep: null };
};

export const actions = {
  // One snapshot, independent of the page or filter open on this phone. Only
  // the book and the collections this person can already see in the app.
  keepsBackup: async ({ who, res }) => {
    const [list, pressed, secrets] = await redis(
      ['LRANGE', KEEPS, 0, KEEPS_MAX - 1], ['SMEMBERS', `pressed:${who}`], ['SMEMBERS', 'flowers:secrets']
    );
    const book = { version: 1, savedAt: new Date().toISOString(), for: who, keeps: list.map((row) => JSON.parse(row)), pressed, secrets };
    return reply(res, 200, { ok: true, book });
  },
  // Asked once a day by each phone, for the Keepsakes card.
  keepsMemory: async ({ res }) => {
    const [list] = await redis(['LRANGE', KEEPS, 0, KEEPS_MAX - 1]);
    const keeps = [];
    for (const raw of list || []) { try { keeps.push(JSON.parse(raw)); } catch {} }
    return reply(res, 200, { ok: true, ...memoryOf(keeps) });
  },
  // The book, newest first, a page at a time.
  keeps: async ({ body, who, req, res }) => {
    const from = Number.isSafeInteger(body.from) && body.from >= 0 && body.from < KEEPS_MAX ? body.from : 0;
    const [list, count] = await redis(['LRANGE', KEEPS, from, from + PAGE - 1], ['LLEN', KEEPS]);
    const keeps = [];
    for (const raw of list || []) { try { keeps.push(JSON.parse(raw)); } catch {} }
    return reply(res, 200, { ok: true, keeps, more: from + PAGE < (Number(count) || 0) });
  },
};
