// Only the envelope crosses to the other phone until they choose to open it.
import crypto from 'node:crypto';
import { redis, reply, otherOf, clip, receiptKey, writeOnce } from '../_lib/core.js';
import { notify } from '../_lib/push.js';
import { keepsake } from './keeps.js';

const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Australia/Sydney', year: 'numeric', month: '2-digit', day: '2-digit' });
const letters = 'letters:both';
const envelopes = (flat) => flat.filter((_, i) => i % 2).map((raw) => JSON.parse(raw)).sort((a, b) => b.sent - a.sent);
const list = async () => envelopes((await redis(['HGETALL', letters]))[0]);
// The spring's existing refresh job runs even when both phones are asleep.
// Announce the envelope only. The server still checks the date on every read.
export const remindDue = async (host, now = Date.now()) => {
  const today = day.format(now);
  const due = (await list()).filter((l) => !l.opened && l.date && l.date <= today && l.date > day.format(l.sent));
  if (!due.length) return;
  const claimed = await redis(...due.map((l) => ['HSETNX', 'reminders:letters', l.id, 1]));
  for (const to of new Set(due.map((l) => l.to))) {
    const batch = due.filter((l, i) => l.to === to && claimed[i]);
    if (!batch.length) continue;
    try { await notify(to, { kind: 'letterReady', from: batch[0].from }, 'letterReady', host); }
    catch { await redis(['HDEL', 'reminders:letters', ...batch.map((l) => l.id)]); }
  }
};
export const actions = {
  letter: async ({ who, body, req, res }) => {
    const key = receiptKey('letter', who, body.requestId);
    if ((await redis(['GET', key]))[0]) return reply(res, 200, { ok: true, letters: await list() });
    const title = clip(body.title, 70), text = clip(body.text, 2000), date = body.date || null;
    if (!title || !text || body.text.trim().length > 2000 || (date && (typeof date !== 'string' ||
      !/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date)) ||
      new Date(date).toISOString().slice(0, 10) !== date || date < day.format(Date.now()))))
      return reply(res, 400, { error: 'letter' });
    const all = await list();
    if (all.filter((l) => l.from === who && !l.opened).length >= 40) return reply(res, 409, { error: 'full' });
    const paper = ['rose', 'sage', 'lilac'].includes(body.paper) ? body.paper : 'rose';
    const item = { id: crypto.randomUUID(), title, paper, from: who, to: otherOf(who), sent: Date.now(), date };
    const saved = await writeOnce(key, item.id, [['SET', 'paper:' + item.id, text], ['HSET', letters, item.id, JSON.stringify(item)]]);
    if (saved.added) await notify(item.to, { kind: 'letter', from: who }, 'letter', req.headers.host).catch(() => {});
    return reply(res, 200, { ok: true, letters: await list() });
  },
  openLetter: async ({ who, body, res }) => {
    if (typeof body.id !== 'string' || body.id.length !== 36) return reply(res, 400, { error: 'letter' });
    const [raw] = await redis(['HGET', letters, body.id]);
    if (!raw) return reply(res, 404, { error: 'gone' });
    const item = JSON.parse(raw);
    if (item.from !== who && item.date && item.date > day.format(Date.now())) return reply(res, 409, { error: 'sealed' });
    const [text] = await redis(['GET', 'paper:' + item.id]);
    if (!text) return reply(res, 404, { error: 'gone' });
    if (body.confirm === true && item.to === who && !item.opened) {
      item.opened = Date.now();
      item.archived = true;
      const saved = await writeOnce('opened:' + item.id, String(item.opened), [['HSET', letters, item.id, JSON.stringify(item)],
        ...keepsake({ kind: 'letter', id: item.id, title: item.title, paper: item.paper, from: item.from, text, at: item.opened })]);
      if (!saved.added) item.opened = Number(saved.result);
    }
    return reply(res, 200, { ok: true, item, text: body.confirm ? undefined : text });
  },
};
export const inbox = {
  reads: () => [['HGETALL', letters]],
  shape: ([flat]) => ({ letters: envelopes(flat) }),
};
