// New Year: a wish each for the year ahead, folded up until midnight, and your year together in numbers.
// From the 27th to the 31st of December (days at home, in Sydney) a lantern floats on the spring and
// each of you can make a wish in it. Neither sees the other's until midnight; then both open, both
// phones hear "Happy New Year", and the wishes go into the keepsakes for good. On the 31st and the 1st
// a little scroll floats in too, with the year in numbers, worked out from the keepsakes.
import { env, PEOPLE, otherOf, redis, reply, clip } from '../_lib/core.js';
import { notify } from '../_lib/push.js';
import { keepsake, KEEPS, KEEPS_MAX } from './keeps.js';

const WISH_MAX_CHARS = 200;
// Kept through January, then they live on in the keepsakes.
const WISH_SECONDS = 60 * 60 * 24 * 40;

// The year, month, day and hour at home. SPRING_DAY=12-31 pretends it's that day, for trying it on
// this computer (a January day asked for in December counts as next year's).
const clock = new Intl.DateTimeFormat('en-CA', { timeZone: 'Australia/Sydney', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' });
export const homeDay = (ms = Date.now()) => {
  const p = {};
  for (const { type, value } of clock.formatToParts(new Date(ms))) p[type] = Number(value);
  let { year: y, month: m, day: d } = p;
  const asked = /^(\d\d)-(\d\d)$/.exec(env.SPRING_DAY || '');
  if (asked) {
    const am = Number(asked[1]);
    if (am === 1 && m === 12) y++;
    if (am === 12 && m === 1) y--;
    m = am; d = Number(asked[2]);
  }
  return { y, m, d, h: p.hour };
};
// The year being wished for: next year's in December, this year's in January (when they open).
const wishYear = ({ y, m }) => (m === 12 ? y + 1 : y);
const wishing = ({ m, d }) => m === 12 && d >= 27;
const opened = ({ m }) => m === 1;
const wishKey = (year, who) => `wish:${year}:${who}`;
// Midnight on New Year's Day at home (Sydney's always on summer time then, eleven hours ahead).
const midnightOf = (year) => Date.UTC(year, 0, 1) - 11 * 3600e3;

// The year's running count, kept as things happen (the keepsakes only hold the newest few hundred,
// and hearts and mandarin spins aren't kept at all). A field each: boats:Jonny, flowers:Ellis, dishes,
// hearts:Jonny, spins:Ellis, won:Jonny and so on. `tally:start` says when counting began, so a year
// that started before then is only ever counted from the keepsakes.
const TALLY_SECONDS = 60 * 60 * 24 * 800;
export const tally = (...fields) => {
  const key = `tally:${homeDay().y}`;
  return [...fields.map((f) => ['HINCRBY', key, f, 1]), ['EXPIRE', key, TALLY_SECONDS], ['SET', 'tally:start', Date.now(), 'NX']];
};

// Once the wishes are open, they're kept for good: once, whichever phone (or the scheduler) gets
// there first.
const keepWishes = async (year, wishes) => {
  if (!PEOPLE.some((p) => wishes[p])) return;
  const [first] = await redis(['SET', `wish:kept:${year}`, 1, 'EX', WISH_SECONDS, 'NX']);
  if (first !== 'OK') return;
  const at = env.SPRING_DAY ? Date.now() : midnightOf(year);
  await redis(...PEOPLE.filter((p) => wishes[p]).flatMap((p) => keepsake({ kind: 'wish', from: p, text: wishes[p], year, at })));
};
const readWishes = async (year) => {
  const [a, b] = await redis(['GET', wishKey(year, PEOPLE[0])], ['GET', wishKey(year, PEOPLE[1])]);
  return { [PEOPLE[0]]: a, [PEOPLE[1]]: b };
};

// Called by the scheduler every couple of minutes: just after midnight on New Year's Day, both
// phones hear it's open (once), and the wishes are kept.
export const midnight = async (host) => {
  const now = homeDay();
  if (!(now.m === 1 && now.d === 1 && now.h < 6)) return;
  const year = wishYear(now);
  const [first] = await redis(['SET', `wish:open:${year}`, 1, 'EX', WISH_SECONDS, 'NX']);
  if (first !== 'OK') return;
  const wishes = await readWishes(year);
  await keepWishes(year, wishes);
  const wished = PEOPLE.filter((p) => wishes[p]).length;
  for (const who of PEOPLE) await notify(who, { kind: 'newyear', year, wished, at: Date.now() }, 'newyear', host);
};

// The year in numbers, from the keepsakes: paper boats and flowers each way, dinners made together and
// the one made most, the favourite flower, the busiest day, and the first boat of the year.
const sydneyDay = new Intl.DateTimeFormat('en-CA', { timeZone: 'Australia/Sydney', year: 'numeric', month: '2-digit', day: '2-digit' });
export const yearOf = (keeps, year, full = false) => {
  const each = () => Object.fromEntries(PEOPLE.map((p) => [p, 0]));
  const out = { year, boats: each(), flowers: each(), dishes: 0, dish: null, flower: null, busiest: null, first: null, partial: false };
  const mine = keeps.filter((k) => k && k.at && sydneyDay.format(new Date(k.at)).startsWith(`${year}-`));
  const dishes = new Map(), flowers = new Map(), days = new Map(), kinds = new Map();
  for (const k of mine) {
    const day = sydneyDay.format(new Date(k.at));
    if (k.kind === 'note' && out.boats[k.from] !== undefined) out.boats[k.from]++;
    else if (k.kind === 'flowers' && out.flowers[k.from] !== undefined) {
      out.flowers[k.from]++;
      for (const s of Array.isArray(k.stems) ? k.stems : []) if (s && typeof s.k === 'string') flowers.set(s.k, (flowers.get(s.k) || 0) + 1);
    } else if (k.kind === 'dish') {
      out.dishes++;
      const id = k.recipe || k.name;
      if (id) { const d = dishes.get(id) || { recipe: k.recipe || null, name: k.name || null, times: 0 }; d.times++; dishes.set(id, d); }
    } else continue;
    days.set(day, (days.get(day) || 0) + 1);
    const each = kinds.get(day) || { boats: 0, flowers: 0, dishes: 0 };
    each[{ note: 'boats', flowers: 'flowers', dish: 'dishes' }[k.kind]]++;
    kinds.set(day, each);
    if (k.kind === 'note' && (!out.first || k.at < out.first.at)) out.first = { from: k.from, text: k.text, at: k.at };
  }
  const top = (map, better) => [...map].reduce((a, b) => (!a || better(b[1], a[1]) ? b : a), null);
  const dish = top(dishes, (a, b) => a.times > b.times);
  if (dish && dish[1].times > 1) out.dish = dish[1];
  const flower = top(flowers, (a, b) => a > b);
  if (flower) out.flower = { k: flower[0], n: flower[1] };
  const busiest = top(days, (a, b) => a > b);
  if (busiest && busiest[1] > 2) out.busiest = { day: busiest[0], count: busiest[1], ...kinds.get(busiest[0]) };
  // The book only keeps the newest few hundred: if it's full and its oldest is from this year, the
  // year started before the book does, and the numbers are "at least".
  const oldest = keeps[keeps.length - 1];
  out.partial = full && Boolean(oldest && oldest.at && sydneyDay.format(new Date(oldest.at)).startsWith(`${year}-`));
  return out;
};

// The counts from the running tally instead, for a year it covered from the start (with hearts and
// mandarin spins as well).
export const withTally = (out, counts, start, year) => {
  if (!start || Number(start) > midnightOf(year) || !counts || !counts.length) return out;
  const c = {};
  for (let i = 0; i < counts.length; i += 2) c[counts[i]] = Number(counts[i + 1]) || 0;
  const each = (name) => Object.fromEntries(PEOPLE.map((p) => [p, c[`${name}:${p}`] || 0]));
  return { ...out, boats: each('boats'), flowers: each('flowers'), dishes: c.dishes || 0, hearts: each('hearts'), spins: each('spins'), won: each('won'), paws: c.paws || 0, partial: false, whole: true };
};

export const actions = {
  // Your wish for the year ahead (made again, it replaces the last one). The other one only hears
  // that you've made one.
  wish: async ({ body, who, req, res }) => {
    const now = homeDay();
    if (!wishing(now)) return reply(res, 409, { error: 'not now' });
    const text = clip(typeof body.text === 'string' ? body.text.replace(/\s+/g, ' ') : '', WISH_MAX_CHARS * 2);
    if (!text || [...text].length > WISH_MAX_CHARS) return reply(res, 400, { error: 'wish' });
    const year = wishYear(now), key = wishKey(year, who);
    const [had] = await redis(['GET', key], ['SET', key, text, 'EX', WISH_SECONDS]);
    if (!had) await notify(otherOf(who), { kind: 'wish', from: who, year, at: Date.now() }, 'wish', req.headers.host);
    return reply(res, 200, { ok: true, year });
  },
  // The year in numbers, on the 31st and through the first week of January (for the year just gone).
  yearTogether: async ({ res }) => {
    const now = homeDay();
    if (!((now.m === 12 && now.d >= 26) || (now.m === 1 && now.d <= 7))) return reply(res, 409, { error: 'not now' });
    const year = now.m === 12 ? now.y : now.y - 1;
    const [list, counts, start] = await redis(['LRANGE', KEEPS, 0, KEEPS_MAX - 1], ['HGETALL', `tally:${year}`], ['GET', 'tally:start']);
    const keeps = [];
    for (const raw of list || []) { try { keeps.push(JSON.parse(raw)); } catch {} }
    return reply(res, 200, { ok: true, ...withTally(yearOf(keeps, year, (list || []).length >= KEEPS_MAX), counts, start, year) });
  },
};

// The wishes, while there are any to see: before midnight, your own and whether the other's made one;
// from New Year's Day, both. (Nothing to read the rest of the year.)
export const inbox = {
  reads: () => {
    const now = homeDay();
    if (!wishing(now) && !opened(now)) return [];
    const year = wishYear(now);
    return [['GET', wishKey(year, PEOPLE[0])], ['GET', wishKey(year, PEOPLE[1])], ['GET', `wish:kept:${year}`]];
  },
  shape: async (values, who) => {
    if (!values.length) return { wishes: null };
    const now = homeDay(), year = wishYear(now);
    const [a, b, kept] = values, all = { [PEOPLE[0]]: a, [PEOPLE[1]]: b }, them = otherOf(who);
    if (!opened(now)) return { wishes: { year, open: false, mine: all[who] || null, theirs: Boolean(all[them]) } };
    if (!kept) await keepWishes(year, all);
    return { wishes: { year, open: true, mine: all[who] || null, theirs: all[them] || null } };
  },
};
