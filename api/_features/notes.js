// Paper boat notes: one waits, folded, until the other one taps it and reads it.
import crypto from 'node:crypto';
import { otherOf, redis, reply, QUEUED_MAX_AGE } from '../_lib/core.js';
import { notify } from '../_lib/push.js';
import { keepsake } from './keeps.js';
import { tally } from './newyear.js';

// Paper boat notes wait, unread, until the other one taps their boat; only so many at once.
const NOTE_MAX_CHARS = 280;
const NOTES_WAITING_MAX = 20;
const NOTE_KEEP_SECONDS = 60 * 60 * 24 * 30;
// When one of yours was last opened, for the little heart on your notepad (it shows for a while).
const READ_KEEP_SECONDS = 60 * 60 * 24;

// Boats older than a month sink, but the words aren't lost: they go into the keepsakes, unread.
// Each is taken off the water one at a time, so one sunk on both phones at once is only kept once.
const sinkOld = async (to, waiting) => {
  const sunk = [];
  for (let i = 1; i < (waiting || []).length; i += 2) {
    let note = null;
    try { note = JSON.parse(waiting[i]); } catch {}
    if (!note || Date.now() - note.at > NOTE_KEEP_SECONDS * 1000) sunk.push([waiting[i - 1], note]);
  }
  if (!sunk.length) return new Set();
  const gone = await redis(...sunk.map(([id]) => ['HDEL', `notes:${to}`, id]));
  const kept = sunk.filter(([, n], i) => n && Number(gone[i]) === 1)
    .flatMap(([, n]) => keepsake({ kind: 'note', from: n.from, to, text: n.text, at: Date.now(), sent: n.at, unread: true }));
  if (kept.length) await redis(...kept);
  return new Set(sunk.map(([id]) => id));
};

export const actions = {
  // A paper boat note for the other one. It waits until they tap the boat and read it.
  note: async ({ body, who, req, res }) => {
    const text = typeof body.text === 'string' ? body.text.replace(/\r\n?/g, '\n').trim() : '';
    if (!text || [...text].length > NOTE_MAX_CHARS) return reply(res, 400, { error: 'note' });
    // The phone names each note, so one sent again after a lost connection only lands once.
    const id = typeof body.id === 'string' && /^[A-Za-z0-9_-]{8,40}$/.test(body.id) ? body.id : crypto.randomBytes(12).toString('base64url');
    const sentAt = Number.isFinite(body.at) && body.at <= Date.now() && Date.now() - body.at < QUEUED_MAX_AGE ? Math.round(body.at) : Date.now();
    const to = otherOf(who);
    // Boats older than a month have sunk, and make room.
    const [waiting] = await redis(['HGETALL', `notes:${to}`]);
    const sunk = await sinkOld(to, waiting);
    const count = (waiting || []).filter((_, i) => i % 2 === 0).filter((id) => !sunk.has(id)).length;
    if (count >= NOTES_WAITING_MAX) return reply(res, 429, { error: 'full' });
    const note = { id, from: who, text, at: sentAt };
    const [added] = await redis(['HSETNX', `notes:${to}`, id, JSON.stringify(note)], ['EXPIRE', `notes:${to}`, NOTE_KEEP_SECONDS]);
    // Only the boat itself is announced; the words stay folded inside until it's opened.
    if (added) await Promise.all([redis(...tally(`boats:${who}`)), notify(to, { kind: 'note', id, from: who, at: note.at }, 'note', req.headers.host)]);
    return reply(res, 200, { ok: true, id, at: note.at });
  },

  // A boat was opened and read: it's taken off the water, the note goes into the keepsakes, and a
  // little heart shows on the notepad of the one who sent it.
  read: async ({ body, who, req, res }) => {
    if (typeof body.id !== 'string' || body.id.length > 40) return reply(res, 400, { error: 'note' });
    const [raw] = await redis(['HGET', `notes:${who}`, body.id]);
    let note = null;
    try { note = raw ? JSON.parse(raw) : null; } catch {}
    await redis(['HDEL', `notes:${who}`, body.id], ...(note ? [
      ...keepsake({ kind: 'note', from: note.from, to: who, text: note.text, at: note.at }),
      ['SET', `boatread:${note.from}`, JSON.stringify({ by: who, at: Date.now() }), 'EX', READ_KEEP_SECONDS],
    ] : []));
    return reply(res, 200, { ok: true });
  },
};

// Boats wait a month each to be read; older ones have sunk. And when one of yours was last read.
export const inbox = {
  reads: (who) => [['HGETALL', `notes:${who}`], ['GET', `boatread:${who}`]],
  shape: async ([waiting, read], who) => {
    const sunk = await sinkOld(who, waiting), notes = [];
    for (let i = 1; i < (waiting || []).length; i += 2) {
      if (sunk.has(waiting[i - 1])) continue;
      try { notes.push(JSON.parse(waiting[i])); } catch {}
    }
    notes.sort((a, b) => a.at - b.at);
    let boatRead = null;
    try { boatRead = read ? JSON.parse(read) : null; } catch {}
    return { notes, boatRead };
  },
};
