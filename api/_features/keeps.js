// Keepsakes: the notes you've read, the flowers you've been given and the dinners you made together,
// saved in an append-only book. KEEPS_MAX bounds a single scan, not retention.
import { redis, reply } from '../_lib/core.js';
import { ALBUM, photosOf, STARS, hasPhoto } from './photos.js';

export const KEEPS = 'keeps:all';
export const KEEPS_MAX = 400;
const PAGE = 60;

// The commands that keep one thing (added to whatever else is being saved at the time).
export const keepsake = (entry) => [
  ['LPUSH', KEEPS, JSON.stringify({ ...entry, at: entry.at || Date.now(), planted: true })],
  ['HINCRBY', 'garden:both', entry.kind, 1],
];

// A memory for today: something kept a year ago today, or else a month ago today (Sydney days),
// a photo before a note before flowers before a dinner. Nothing on a day with nothing.
const sydney = new Intl.DateTimeFormat('en-CA', { timeZone: 'Australia/Sydney', year: 'numeric', month: '2-digit', day: '2-digit' });
const dayOf = (at) => sydney.format(new Date(at));
const back = (day, months) => {
  const [y, m, d] = day.split('-').map(Number), total = y * 12 + (m - 1) - months;
  const ty = Math.floor(total / 12), tm = total % 12 + 1;
  // The 31st has no day a month before in a shorter month: nothing then.
  if (d > new Date(Date.UTC(ty, tm, 0)).getUTCDate()) return null;
  return `${ty}-${String(tm).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
};
const RANK = { photo: -1, note: 0, flowers: 1, dish: 2 };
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
  // Positions count from the oldest entry and never change when a new one arrives.
  favourite: async ({ body, res }) => {
    const { key, on } = body;
    if (typeof key !== 'string' || typeof on !== 'boolean') return reply(res, 400, { error: 'favourite' });
    const [count] = await redis(['LLEN', KEEPS]);
    const valid = /^m[1-9]\d*$/.test(key) ? Number(key.slice(1)) <= count : await hasPhoto(key);
    if (!valid) return reply(res, 404, { error: 'gone' });
    await redis(on ? ['HSET', STARS, key, 1] : ['HDEL', STARS, key], ['INCR', 'album:revision']);
    return reply(res, 200, { ok: true });
  },
  // One snapshot, independent of the page or filter open on this phone. Only
  // the book and the collections this person can already see in the app.
  keepsBackup: async ({ who, body, res }) => {
    // Count from the oldest end so a new arrival cannot shift the next page.
    const cursor = body.cursor;
    if (cursor != null) {
      if (!Number.isSafeInteger(cursor) || cursor <= 0) return reply(res, 400, { error: 'cursor' });
      const left = Math.max(0, cursor - KEEPS_MAX);
      const [rows] = await redis(['LRANGE', KEEPS, -cursor, -left - 1]);
      return reply(res, 200, { ok: true, keeps: rows.map((v) => JSON.parse(v)), cursor: left });
    }
    const [list, count, pressed, secrets, album, letters, stars] = await redis(
      ['LRANGE', KEEPS, 0, KEEPS_MAX - 1], ['LLEN', KEEPS], ['SMEMBERS', `pressed:${who}`], ['SMEMBERS', 'flowers:secrets'],
      ['HGETALL', ALBUM], ['HGETALL', 'letters:both'], ['HGETALL', STARS]
    );
    const book = { version: 1, savedAt: new Date().toISOString(), for: who, keeps: list.map((row) => JSON.parse(row)), pressed, secrets };
    if (album.length) book.photos = photosOf(album);
    if (stars.length) book.favourites = stars.filter((_, i) => !(i % 2));
    // Recover opened letters from the earlier rolling book. Never fetch sealed paper.
    const older = letters.filter((_, i) => i % 2).map((v) => JSON.parse(v)).filter((l) =>
      l.opened && !l.archived && !book.keeps.some((k) => k.kind === 'letter' && k.at === l.opened && k.from === l.from && k.title === l.title));
    if (older.length) {
      const texts = await redis(...older.map((l) => ['GET', 'paper:' + l.id]));
      older.forEach(({ id, title, from, opened }, i) => {
        if (texts[i]) book.keeps.push({ id, kind: 'letter', title, from, at: opened, text: texts[i] });
      });
    }
    return reply(res, 200, { ok: true, book, cursor: Math.max(0, count - list.length) });
  },
  // Asked once a day by each phone, for the Keepsakes card.
  keepsMemory: async ({ res }) => {
    const [list, album] = await redis(['LRANGE', KEEPS, 0, KEEPS_MAX - 1], ['HGETALL', ALBUM]);
    const keeps = photosOf(album);
    for (const raw of list || []) { try { keeps.push(JSON.parse(raw)); } catch {} }
    return reply(res, 200, { ok: true, ...memoryOf(keeps) });
  },
  // The book, newest first, a page at a time.
  keeps: async ({ body, who, req, res }) => {
    const from = Number.isSafeInteger(body.from) && body.from >= 0 ? body.from : 0;
    // Photo dates can be years before the upload. Send the small index just
    // once, so the phone can place prints on the timeline without their pixels.
    const [list, count, stars, album] = await redis(['LRANGE', KEEPS, from, from + PAGE - 1], ['LLEN', KEEPS], ['HGETALL', STARS],
      ...(from ? [] : [['HGETALL', ALBUM]]));
    const keys = stars.filter((_, i) => !(i % 2));
    if (body.starred) {
      const ids = keys.filter((k) => k.startsWith('m')).sort((a, b) => Number(b.slice(1)) - Number(a.slice(1)));
      const page = ids.slice(from, from + PAGE);
      const items = page.length ? await redis(...page.map((k) => ['LRANGE', KEEPS, -Number(k.slice(1)), -Number(k.slice(1))])) : [];
      return reply(res, 200, { ok: true, keeps: items.map(([v]) => JSON.parse(v)), refs: page, stars: keys,
        photos: album && photosOf(album), more: from + PAGE < ids.length });
    }
    const keeps = [];
    for (const raw of list || []) { try { keeps.push(JSON.parse(raw)); } catch {} }
    return reply(res, 200, { ok: true, keeps, refs: keeps.map((_, i) => 'm' + (count - from - i)), stars: keys,
      photos: album && photosOf(album), more: from + PAGE < (Number(count) || 0) });
  },
};
