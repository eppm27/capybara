import crypto from 'node:crypto';
import { Buffer } from 'node:buffer';
import { redis, reply, clip, otherOf, receiptKey, writeOnce } from '../_lib/core.js';
import { notify } from '../_lib/push.js';

// Keep metadata and small prints in the existing store. Full copies can live
// in a private Blob store. Only this server ever gets a path or a token.
export const ALBUM = 'album:both', PRINTS = 'garden:prints', STARS = 'album:stars';
const THUMBS = 'prints:small', PHOTOS = 'prints:full', REV = 'album:revision', WRAPPED = 'prints:wrapped';
const useBlob = Boolean(process.env.BLOB_READ_WRITE_TOKEN);
const LIMIT = useBlob ? null : 60;
const jpeg = (src, max) => typeof src === 'string' && src.length <= max && /^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(src);
export const photosOf = (flat) => flat.filter((_, i) => i % 2).map((raw) => JSON.parse(raw)).sort((a, b) => b.at - a.at || b.added - a.added);
export const hasPhoto = async (id) => typeof id === 'string' && id.length === 36 && Boolean((await redis(['HGET', ALBUM, id]))[0]);
const imageOf = async (value) => {
  if (!value.startsWith('spring/')) return value;
  const { get } = await import('@vercel/blob');
  const blob = await get(value, { access: 'private' });
  if (!blob?.stream) return null;
  return 'data:image/jpeg;base64,' + Buffer.from(await new Response(blob.stream).arrayBuffer()).toString('base64');
};
export const discard = async (value) => {
  if (value?.startsWith('spring/')) await (await import('@vercel/blob')).del(value);
};
const publish = async (photo) => {
  // Position each print among the book entries, including after a removal.
  const [after] = await redis(['LLEN', 'keeps:all']);
  return [['HSET', ALBUM, photo.id, JSON.stringify(photo)],
    ['RPUSH', PRINTS, JSON.stringify({ id: photo.id, after, added: photo.added })],
    ['HINCRBY', 'garden:both', 'photo', 1], ['INCR', REV]];
};
export const preparePhoto = async ({ date, image, thumb, caption }, who, wrapped = false) => {
  if (!jpeg(image, 220000) || !jpeg(thumb, 12000) || typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date) return null;
  const id = crypto.randomUUID();
  const photo = { id, kind: 'photo', from: who, caption: clip(caption, 180), date, at: Date.parse(date + 'T02:00:00Z'), added: Date.now() };
  let value = image;
  if (useBlob) {
    const { put } = await import('@vercel/blob');
    const path = 'spring/' + id + '.jpg';
    await put(path, Buffer.from(image.split(',')[1], 'base64'), { access: 'private', contentType: 'image/jpeg', addRandomSuffix: false });
    value = path;
  }
  const writes = [['HSET', PHOTOS, id, value], ['HSET', THUMBS, id, thumb]];
  if (wrapped) writes.push(['HSET', WRAPPED, id, JSON.stringify(photo)]);
  else writes.push(...await publish(photo));
  return { photo, value, writes, capacity: LIMIT ? [PHOTOS, LIMIT] : null };
};

// Only the recipient's open action can make a wrapped print visible. Until
// then there is no shared index entry, thumbnail, garden event or backup.
export const revealPhoto = async (id, who) => {
  const [raw] = await redis(['HGET', WRAPPED, id]);
  if (!raw) return;
  const photo = JSON.parse(raw);
  if (otherOf(photo.from) !== who) return;
  photo.added = Date.now();
  await writeOnce('revealed:' + id, id, [...await publish(photo), ['HDEL', WRAPPED, id]], { exists: [WRAPPED, id] });
};

export const actions = {
  album: async ({ body, res }) => {
    const [index, rev, stars] = await redis(['HGETALL', ALBUM], ['GET', REV], ['HGETALL', STARS]);
    const all = photosOf(index);
    const start = Number.isSafeInteger(body.from) && body.from > 0 ? body.from : 0;
    const keys = stars.filter((_, i) => !(i % 2));
    const list = body.starred ? all.filter((p) => keys.includes(p.id)) : all;
    const photos = list.slice(start, start + 24);
    const thumbs = photos.length ? await redis(...photos.map((p) => ['HGET', THUMBS, p.id])) : [];
    photos.forEach((p, i) => { p.thumb = thumbs[i]; });
    return reply(res, 200, { ok: true, photos, stars: keys, total: list.length, ids: list.map((p) => p.id), rev: Number(rev) || 0, limit: LIMIT });
  },
  photo: async ({ body, who, res }) => {
    if (typeof body.id !== 'string' || body.id.length !== 36) return reply(res, 400, { error: 'photo' });
    if (body.reveal === true) await revealPhoto(body.id, who);
    const [raw] = await redis(['HGET', ALBUM, body.id]);
    if (!raw) return reply(res, 404, { error: 'gone' });
    const [value, star] = await redis(['HGET', PHOTOS, body.id], ['HGET', STARS, body.id]);
    const image = value && await imageOf(value);
    if (!image) return reply(res, 404, { error: 'gone' });
    return reply(res, 200, { ok: true, photo: JSON.parse(raw), image, starred: !!star });
  },
  addPhoto: async ({ body, who, req, res }) => {
    const key = receiptKey('photo', who, body.requestId);
    const [sent] = await redis(['GET', key]);
    const previous = async (id) => {
      const [raw] = await redis(['HGET', ALBUM, id]);
      return reply(res, 200, { ok: true, photo: raw && JSON.parse(raw) });
    };
    if (sent) return previous(sent);
    const print = await preparePhoto(body, who);
    if (!print) return reply(res, 400, { error: 'photo' });
    const { photo, writes, capacity } = print;
    const saved = await writeOnce(key, photo.id, writes, { limit: capacity || undefined });
    if (!saved.added) {
      await discard(print.value);
      return saved.error ? reply(res, 409, { error: saved.error }) : previous(saved.result);
    }
    await notify(otherOf(who), { kind: 'photo', from: who }, 'photo', req.headers.host).catch(() => {});
    return reply(res, 200, { ok: true, photo });
  },
  removePhoto: async ({ body, who, res }) => {
    if (typeof body.id !== 'string' || body.id.length !== 36) return reply(res, 400, { error: 'photo' });
    const [raw, value] = await redis(['HGET', ALBUM, body.id], ['HGET', PHOTOS, body.id]);
    if (!raw || JSON.parse(raw).from !== who) return reply(res, 404, { error: 'gone' });
    await discard(value);
    await redis(...[ALBUM, THUMBS, PHOTOS, STARS].map((key) => ['HDEL', key, body.id]), ['INCR', REV]);
    return reply(res, 200, { ok: true });
  },
};
export const inbox = {
  reads: () => [['HLEN', ALBUM], ['GET', REV]],
  shape: ([count, rev]) => ({ album: { count: Number(count), rev: Number(rev) || 0 } }),
};
