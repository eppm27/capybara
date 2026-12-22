// The spring on this computer, for trying things out: serves the pages, runs api/spring.js as Vercel
// would, and keeps the store in memory in place of Upstash Redis (it starts empty each time).
//
//   SPRING_PIN=1234 node dev/server.mjs        then open http://127.0.0.1:8766
//
// Use a made-up code, not your real one. If .env.local has TFNSW_API_KEY or AERODATABOX_KEY, trains
// and flights use them (they're read, never printed); without them those cards just say so.
// Notifications are signed with keys made up for the run, so nothing reaches a real phone.
// node dev/check.mjs (with this running) goes through the server's actions and says what broke.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.PORT) || 8766, STORE_PORT = PORT + 15;
if (!/^\d{4}$/.test(String(process.env.SPRING_PIN || ''))) {
  console.error('Give it a made-up 4-digit code: SPRING_PIN=1234 node dev/server.mjs');
  process.exit(1);
}
const require = createRequire(path.join(REPO, 'package.json'));
const vapid = require('web-push').generateVAPIDKeys();
// Development and automated checks never write to the real photo store.
delete process.env.BLOB_READ_WRITE_TOKEN;
try {
  const text = fs.readFileSync(path.join(REPO, '.env.local'), 'utf8');
  for (const name of ['TFNSW_API_KEY', 'AERODATABOX_KEY']) {
    const v = (new RegExp(`^${name}=(.*)$`, 'm').exec(text)?.[1] || '').trim().replace(/^["']|["']$/g, '');
    if (v && !process.env[name]) process.env[name] = v;
  }
} catch {}
Object.assign(process.env, {
  VAPID_PUBLIC_KEY: vapid.publicKey, VAPID_PRIVATE_KEY: vapid.privateKey,
  KV_REST_API_URL: `http://127.0.0.1:${STORE_PORT}`, KV_REST_API_TOKEN: 'local',
});

// ---- the store: the Redis commands the server uses, in memory ----
const db = new Map();
const live = (k) => { const e = db.get(k); if (e && e.exp && e.exp < Date.now()) { db.delete(k); return undefined; } return e; };
const of = (k, make) => { let e = live(k); if (!e) { e = make(); db.set(k, e); } return e; };
const run = ([cmd, key, ...a]) => {
  cmd = String(cmd).toUpperCase();
  switch (cmd) {
    case 'EVAL': {
      // Mirror core.writeOnce in the in-memory store.
      if (!key.startsWith('-- spring:once')) throw new Error('Unknown script');
      const [n] = a, keys = a.slice(1, n + 1);
      const [value, opts, commands] = a.slice(n + 1);
      const old = run(['GET', keys[0]]);
      if (old) return [0, old];
      const { exists, limit, photos } = JSON.parse(opts);
      if (exists && !run(['HGET', ...exists])) return [-1, 'gone'];
      if (limit && run(['HLEN', limit[0]]) >= limit[1]) return [-1, 'full'];
      if (photos && run(['HLEN', photos[0]]) >= photos[1]) return [-1, 'albumFull'];
      JSON.parse(commands).forEach(([op, ...params], i) => run([op, keys[i + 1], ...params]));
      run(['SET', keys[0], value]);
      return [1, value];
    }
    case 'PERSIST': { const e = live(key); if (!e?.exp) return 0; delete e.exp; return 1; }
    case 'TTL': { const e = live(key); return !e ? -2 : !e.exp ? -1 : Math.ceil((e.exp - Date.now()) / 1000); }
    case 'GET': return live(key)?.v ?? null;
    case 'SET': {
      const nx = a.includes('NX'), ex = a.indexOf('EX');
      if (nx && live(key)) return null;
      db.set(key, { v: String(a[0]), exp: ex >= 0 ? Date.now() + Number(a[ex + 1]) * 1000 : 0 });
      return 'OK';
    }
    case 'GETDEL': { const v = live(key)?.v ?? null; db.delete(key); return v; }
    case 'DEL': { let n = 0; for (const k of [key, ...a]) n += db.delete(k) ? 1 : 0; return n; }
    case 'INCR': { const e = of(key, () => ({ v: '0', exp: 0 })); e.v = String(Number(e.v) + 1); return Number(e.v); }
    case 'EXPIRE': { const e = live(key); if (!e) return 0; e.exp = Date.now() + Number(a[0]) * 1000; return 1; }
    case 'HSET': { const e = of(key, () => ({ h: new Map() })); let n = 0; for (let i = 0; i < a.length; i += 2) { if (!e.h.has(a[i])) n++; e.h.set(a[i], String(a[i + 1])); } return n; }
    case 'HSETNX': { const e = of(key, () => ({ h: new Map() })); if (e.h.has(a[0])) return 0; e.h.set(a[0], String(a[1])); return 1; }
    case 'HINCRBY': { const e = of(key, () => ({ h: new Map() })); const v = Number(e.h.get(a[0]) || 0) + Number(a[1]); e.h.set(a[0], String(v)); return v; }
    case 'HGET': return live(key)?.h.get(a[0]) ?? null;
    case 'HDEL': { const e = live(key); let n = 0; if (e) for (const f of a) n += e.h.delete(f) ? 1 : 0; return n; }
    case 'HGETALL': { const e = live(key); return e ? [...e.h].flat() : []; }
    case 'HLEN': return live(key)?.h.size ?? 0;
    case 'SADD': { const e = of(key, () => ({ s: new Set() })); let n = 0; for (const m of a) if (!e.s.has(String(m))) { e.s.add(String(m)); n++; } return n; }
    case 'SMEMBERS': { const e = live(key); return e ? [...e.s] : []; }
    case 'ZADD': { const e = of(key, () => ({ z: new Map() })); let n = 0; for (let i = 0; i < a.length; i += 2) { if (!e.z.has(a[i + 1])) n++; e.z.set(String(a[i + 1]), Number(a[i])); } return n; }
    case 'ZRANGE': { const e = live(key); return e ? [...e.z].sort((x, y) => x[1] - y[1]).map(([m]) => m) : []; }
    case 'ZREMRANGEBYSCORE': {
      const e = live(key); if (!e) return 0;
      const lo = a[0] === '-inf' ? -Infinity : Number(a[0]), hi = a[1] === '+inf' ? Infinity : Number(a[1]);
      let n = 0; for (const [m, sc] of e.z) if (sc >= lo && sc <= hi) { e.z.delete(m); n++; } return n;
    }
    case 'LPUSH': { const e = of(key, () => ({ l: [] })); e.l.unshift(...a.map(String).reverse()); return e.l.length; }
    case 'RPUSH': { const e = of(key, () => ({ l: [] })); e.l.push(...a.map(String)); return e.l.length; }
    case 'LTRIM': { const e = live(key); if (e) { const end = Number(a[1]) < 0 ? e.l.length + Number(a[1]) : Number(a[1]); e.l = e.l.slice(Number(a[0]), end + 1); } return 'OK'; }
    case 'LRANGE': { const e = live(key); if (!e) return []; const end = Number(a[1]) < 0 ? e.l.length + Number(a[1]) : Number(a[1]); return e.l.slice(Number(a[0]), end + 1); }
    case 'LLEN': return live(key)?.l.length ?? 0;
    default: throw new Error(`the test store doesn't know ${cmd} yet (add it in dev/server.mjs)`);
  }
};
// Every command run, counted, so a change that makes the server busier shows up (GET /__dev/count).
let commands = 0;
http.createServer((req, res) => {
  let b = '';
  req.on('data', (c) => (b += c));
  req.on('end', () => {
    if (req.headers.authorization !== 'Bearer local') { res.writeHead(401); res.end(); return; }
    const out = JSON.parse(b).map((c) => { commands++; try { return { result: run(c) }; } catch (e) { return { error: e.message }; } });
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(out));
  });
}).listen(STORE_PORT, '127.0.0.1');

// ---- the site, as Vercel serves it ----
const { default: handler } = await import(pathToFileURL(path.join(REPO, 'api', 'spring.js')).href);
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/manifest+json',
  '.png': 'image/png', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.ico': 'image/x-icon' };
http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname === '/__dev/count') { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ commands })); return; }
  if (url.pathname === '/__dev/store') { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify([...db.keys()])); return; }
  if (url.pathname === '/api/spring') {
    let b = '';
    req.on('data', (c) => (b += c));
    req.on('end', async () => {
      req.query = Object.fromEntries(url.searchParams);
      try { req.body = b ? JSON.parse(b) : undefined; } catch { req.body = b; }
      res.status = (n) => { res.statusCode = n; return res; };
      res.json = (o) => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(o)); return res; };
      await handler(req, res);
    });
    return;
  }
  const file = path.join(REPO, decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname));
  if (!file.startsWith(REPO) || file.includes(`${path.sep}.`) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end('not found'); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  fs.createReadStream(file).pipe(res);
}).listen(PORT, '127.0.0.1', () => console.log(`The spring is on http://127.0.0.1:${PORT}`));
