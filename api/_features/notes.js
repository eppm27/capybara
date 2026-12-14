// Paper boat notes: one waits, folded, until the other one taps it and reads it.
import crypto from 'node:crypto';
import { otherOf, redis, reply, QUEUED_MAX_AGE } from '../_lib/core.js';
import { notify } from '../_lib/push.js';
import { keepsake } from './keeps.js';

// Paper boat notes wait, unread, until the other one taps their boat; only so many at once.
const NOTE_MAX_CHARS = 280;
const NOTES_WAITING_MAX = 20;
const NOTE_KEEP_SECONDS = 60 * 60 * 24 * 30;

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
    let count = 0;
    const sunk = [];
    for (let i = 1; i < (waiting || []).length; i += 2) {
      if (Date.now() - JSON.parse(waiting[i]).at > NOTE_KEEP_SECONDS * 1000) sunk.push(waiting[i - 1]); else count++;
    }
    if (sunk.length) await redis(['HDEL', `notes:${to}`, ...sunk]);
    if (count >= NOTES_WAITING_MAX) return reply(res, 429, { error: 'full' });
    const note = { id, from: who, text, at: sentAt };
    const [added] = await redis(['HSETNX', `notes:${to}`, id, JSON.stringify(note)], ['EXPIRE', `notes:${to}`, NOTE_KEEP_SECONDS]);
    // Only the boat itself is announced; the words stay folded inside until it's opened.
    if (added) await notify(to, { kind: 'note', id, from: who, at: note.at }, 'note', req.headers.host);
    return reply(res, 200, { ok: true, id, at: note.at });
  },

  // A boat was opened and read: it's taken off the water, and the note goes into the keepsakes.
  read: async ({ body, who, req, res }) => {
    if (typeof body.id !== 'string' || body.id.length > 40) return reply(res, 400, { error: 'note' });
    const [raw] = await redis(['HGET', `notes:${who}`, body.id]);
    let note = null;
    try { note = raw ? JSON.parse(raw) : null; } catch {}
    await redis(['HDEL', `notes:${who}`, body.id], ...(note ? keepsake({ kind: 'note', from: note.from, to: who, text: note.text, at: note.at }) : []));
    return reply(res, 200, { ok: true });
  },
};

// Boats wait a month each to be read; older ones have sunk.
export const inbox = {
  reads: (who) => [['HGETALL', `notes:${who}`]],
  shape: async ([waiting], who) => {
    const notes = [], sunk = [];
    for (let i = 1; i < (waiting || []).length; i += 2) {
      const note = JSON.parse(waiting[i]);
      if (Date.now() - note.at > NOTE_KEEP_SECONDS * 1000) sunk.push(waiting[i - 1]); else notes.push(note);
    }
    if (sunk.length) await redis(['HDEL', `notes:${who}`, ...sunk]);
    notes.sort((a, b) => a.at - b.at);
    return { notes };
  },
};
