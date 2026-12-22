import { redis, reply } from '../_lib/core.js';
import { KEEPS, KEEPS_MAX } from './keeps.js';
import { PRINTS, ALBUM } from './photos.js';

// Each saved moment plants something. The counters outlive the rolling
// Keepsakes list. Seed older entries once, without counting new ones twice.
const KEY = 'garden:both';
const garden = async (requested) => {
  const [seed] = await redis(['HGET', KEY, 'seed']);
  if (!seed) {
    const [length] = await redis(['LLEN', KEEPS]);
    const counts = {};
    for (let i = 0; i < length; i += KEEPS_MAX) {
      const [list] = await redis(['LRANGE', KEEPS, -length + i, Math.min(-1, -length + i + KEEPS_MAX - 1)]);
      for (const raw of list) {
        const k = JSON.parse(raw);
        if (!k.planted) counts[k.kind] = (counts[k.kind] || 0) + 1;
      }
    }
    await redis(['HSETNX', KEY, 'seed', JSON.stringify(counts)]);
  }
  const [flat, a, b, rare] = await redis(['HGETALL', KEY], ['SMEMBERS', 'pressed:Jonny'],
    ['SMEMBERS', 'pressed:Ellis'], ['SMEMBERS', 'flowers:secrets']);
  const totals = {};
  for (let i = 0; i < flat.length; i += 2) {
    if (flat[i] === 'seed') {
      for (const [kind, n] of Object.entries(JSON.parse(flat[i + 1]))) totals[kind] = (totals[kind] || 0) + n;
    } else totals[flat[i]] = (totals[flat[i]] || 0) + Number(flat[i + 1]);
  }
  // Beds run oldest first. Each print remembers how many non-photo memories
  // came before it. A removed print leaves a bloom, never its image or caption.
  const [length, prints] = await redis(['LLEN', KEEPS], ['LRANGE', PRINTS, 0, -1]);
  const spots = new Map();
  let after = 0;
  for (const raw of prints) {
    const p = JSON.parse(raw);
    after = Math.max(after, Math.min(p.after, length));
    spots.set(after + spots.size, p);
  }
  const size = length + spots.size;
  const beds = Math.max(1, Math.ceil(size / 28));
  const bed = Number.isInteger(requested) ? Math.min(beds - 1, Math.max(0, requested)) : beds - 1;
  const start = bed * 28, commands = [];
  let pos = start - [...spots.keys()].filter((i) => i < start).length;
  for (let i = start; i < Math.min(size, start + 28); i++) {
    const print = spots.get(i);
    if (print) commands.push(['HGET', ALBUM, print.id]);
    else { pos++; commands.push(['LRANGE', KEEPS, -pos, -pos]); }
  }
  const rows = commands.length ? await redis(...commands) : [];
  const memories = rows.map((row, i) => {
    const print = spots.get(start + i);
    if (print) return row ? JSON.parse(row) : { kind: 'removed', at: print.added };
    return JSON.parse(row[0]);
  });
  return { totals, memories, bed, beds, flowers: [...new Set([...a, ...b])].sort(), rare: rare.sort() };
};
export const actions = {
  garden: async ({ res, body }) => reply(res, 200, { ok: true, ...await garden(body.bed) }),
};
