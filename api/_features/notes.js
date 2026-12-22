// Paper boat notes: one waits, folded, until the other one taps it and reads it.
import crypto from 'node:crypto';
import { otherOf, redis, reply, QUEUED_MAX_AGE, receiptKey, writeOnce, PEOPLE } from '../_lib/core.js';
import { notify } from '../_lib/push.js';
import { keepsake } from './keeps.js';
import { hasPhoto, preparePhoto, discard, revealPhoto } from './photos.js';
import { tally } from './newyear.js';

// Paper boat notes wait, unread, until the other one taps their boat; only so many at once.
const NOTE_MAX_CHARS = 280;
const NOTES_WAITING_MAX = 20;
const NOTE_KEEP_SECONDS = 60 * 60 * 24 * 30;
// When one of yours was last opened, for the little heart on your notepad (it shows for a while).
const READ_KEEP_SECONDS = 60 * 60 * 24;

// Reading and ageing out race for the same receipt. Archive before removing
// from the water, without expiring the entire inbox on a quiet month.
const archive = async (to, id, note, unread) => {
  if (note.wrapped && !unread) await revealPhoto(note.photo, to);
  const entry = { kind: 'note', id, from: note.from, to, text: note.text, photo: note.photo, wrapped: note.wrapped,
    at: note.at, ...(unread ? { unread: true, sent: note.at, at: Date.now() } : {}) };
  const commands = [...keepsake(entry), ['HDEL', 'notes:' + to, id],
    ['SET', receiptKey('note', note.from, id), String(note.at)]];
  if (!unread) commands.push(['SET', 'boatread:' + note.from, JSON.stringify({ by: to, at: Date.now() }), 'EX', READ_KEEP_SECONDS]);
  await writeOnce('archived:' + to + ':' + id, '1', commands, { exists: ['notes:' + to, id] });
};
const sinkOld = async (to, waiting) => {
  const sunk = [];
  for (let i = 1; i < (waiting || []).length; i += 2) {
    let note = null;
    try { note = JSON.parse(waiting[i]); } catch {}
    if (!note || Date.now() - note.at > NOTE_KEEP_SECONDS * 1000) sunk.push([waiting[i - 1], note]);
  }
  if (!sunk.length) return new Set();
  for (const [id, note] of sunk) {
    if (note) await archive(to, id, note, true);
    else await redis(['HDEL', 'notes:' + to, id]);
  }
  return new Set(sunk.map(([id]) => id));
};
export const archiveDue = async () => {
  const boxes = await redis(...PEOPLE.flatMap((who) => [['PERSIST', 'notes:' + who], ['HGETALL', 'notes:' + who]]));
  await Promise.all(PEOPLE.map((who, i) => sinkOld(who, boxes[2 * i + 1])));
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
    const key = receiptKey('note', who, id);
    const [waiting, sent] = await redis(['HGETALL', 'notes:' + to], ['GET', key], ['PERSIST', 'notes:' + to]);
    if (sent || waiting.some((v, i) => !(i % 2) && v === id)) return reply(res, 200, { ok: true, id, at: Number(sent) || sentAt });
    const sunk = await sinkOld(to, waiting);
    const count = (waiting || []).filter((_, i) => i % 2 === 0).filter((id) => !sunk.has(id)).length;
    if (count >= NOTES_WAITING_MAX) return reply(res, 429, { error: 'full' });
    const note = { id, from: who, text, at: sentAt };
    const print = body.privatePhoto && await preparePhoto(body.privatePhoto, who, true);
    if (body.privatePhoto && !print) return reply(res, 400, { error: 'photo' });
    if (print) { note.photo = print.photo.id; note.wrapped = true; }
    else if (body.photo && await hasPhoto(body.photo)) note.photo = body.photo;
    const saved = await writeOnce(key, String(sentAt), [...(print?.writes || []), ['HSET', 'notes:' + to, id, JSON.stringify(note)],
      ...tally('boats:' + who)], { limit: ['notes:' + to, NOTES_WAITING_MAX], photos: print?.capacity || undefined });
    if (print && !saved.added) await discard(print.value);
    if (saved.error) return reply(res, 429, { error: saved.error });
    // Only the boat itself is announced; the words stay folded inside until it's opened.
    if (saved.added) await notify(to, { kind: 'note', id, from: who, at: note.at }, 'note', req.headers.host).catch(() => {});
    return reply(res, 200, { ok: true, id, at: Number(saved.result) });
  },

  // A boat was opened and read: it's taken off the water, the note goes into the keepsakes, and a
  // little heart shows on the notepad of the one who sent it.
  read: async ({ body, who, req, res }) => {
    if (typeof body.id !== 'string' || body.id.length > 40) return reply(res, 400, { error: 'note' });
    const [raw] = await redis(['HGET', `notes:${who}`, body.id]);
    let note = null;
    try { note = raw ? JSON.parse(raw) : null; } catch {}
    if (note) await archive(who, body.id, note, false);
    return reply(res, 200, { ok: true });
  },
};

// Boats wait a month each to be read; older ones have sunk. And when one of yours was last read.
export const inbox = {
  reads: (who) => [['HGETALL', `notes:${who}`], ['GET', `boatread:${who}`], ['PERSIST', 'notes:' + who]],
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
