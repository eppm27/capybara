// Brings "thinking of you", paper boats, and what the lucky mandarin picked, from the other phone, even while the
// app is closed. It also keeps a copy of the spring, so it opens with no signal: the network is tried
// first, so a new version shows straight away, and the copy is used when there's no answer.
const CACHE = 'spring-v1';
const SHELL = ['./', 'index.html', 'card.html', 'manifest.webmanifest', 'icon.svg', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'favicon.ico'];
const FONTS = ['https://fonts.googleapis.com', 'https://fonts.gstatic.com'];
// On a weak signal, give up on the network after this long and use the copy instead.
const WAIT_MS = 4000;

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.all(SHELL.map((url) => cache.add(url).catch(() => {})));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', (event) => event.waitUntil((async () => {
  for (const key of await caches.keys()) if (key !== CACHE) await caches.delete(key);
  await self.clients.claim();
})()));

const OFFLINE = `<!DOCTYPE html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="color-scheme" content="light dark"><title>Jonny &amp; Ellis</title>
<style>:root{color-scheme:light dark}body{margin:0;min-height:100dvh;display:grid;place-items:center;text-align:center;font:16px/1.5 system-ui,sans-serif;
background:light-dark(#fff5f2,#231b29);color:light-dark(#4b3742,#f7ecf2)}button{margin-top:14px;font:600 16px system-ui,sans-serif;border:0;border-radius:999px;
min-height:44px;padding:0 22px;background:#f7a8c4;color:#4d1a33}</style>
<main><p style="font-size:40px;margin:0">♨️</p><p>Can’t reach the spring right now</p><button onclick="location.reload()">Try again</button></main>
<script>addEventListener('online',()=>location.reload());setTimeout(()=>location.reload(),15000)</script></html>`;

const fromNetwork = async (request) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), WAIT_MS);
  try {
    return await fetch(request, { signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
};

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  const own = url.origin === self.location.origin;
  // The server's answers are never kept: only the page, its icons and its fonts.
  if (own && url.pathname.includes('/api/')) return;
  if (!own && !FONTS.includes(url.origin)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const res = await fromNetwork(request);
      if (res.ok || res.type === 'opaque') cache.put(request, res.clone()).catch(() => {});
      return res;
    } catch (err) {
      const kept = await cache.match(request, { ignoreSearch: request.mode === 'navigate' })
        || (request.mode === 'navigate' ? await cache.match('./') || await cache.match('index.html') : null);
      if (kept) return kept;
      // Opening the app with no signal and no copy kept: a little page that says so and tries again,
      // rather than nothing (a home-screen app on an iPhone shows a blank white screen then).
      if (request.mode === 'navigate') return new Response(OFFLINE, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
      throw err;
    }
  })());
});

const PEOPLE = ['Jonny', 'Ellis'];
const named = (name) => (PEOPLE.includes(name) ? name : null);

self.addEventListener('push', (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch { data = {}; }
  const kind = ['spin', 'note', 'onway', 'flight', 'mood', 'gacha'].includes(data.kind) ? data.kind : 'love';
  const short = (v, n) => (typeof v === 'string' ? v.slice(0, n) : '');
  const message = kind === 'spin'
    ? { kind, by: named(data.by), winner: named(data.winner), at: data.at }
    : kind === 'onway'
      ? { kind, from: named(data.from), to: short(data.to, 20), line: short(data.line, 40), arrives: Number(data.arrives) || null }
    : kind === 'flight'
      ? { kind, from: named(data.from), event: ['added', 'off', 'late', 'landed', 'cancelled', 'diverted'].includes(data.event) ? data.event : 'added',
        number: short(data.number, 10), to: short(data.to, 30), at: Number(data.at) || null, late: Math.max(0, Math.min(1440, Number(data.late) || 0)) }
    : kind === 'mood'
      ? { kind, from: named(data.from), mood: data.mood === 'pooping' ? 'pooping' : null, at: data.at }
    : kind === 'gacha'
      ? { kind, from: named(data.from), recipe: short(data.recipe, 30), name: short(data.name, 40), at: data.at }
    : kind === 'note'
      ? { kind, from: named(data.from), id: typeof data.id === 'string' ? data.id.slice(0, 40) : null, at: data.at }
      : { kind, from: named(data.from), at: data.at };
  // A note's words aren't sent here: they stay folded in the boat until it's tapped in the spring.
  // When they'll get in, in Sydney time (where the trains are).
  const clock = (ms) => new Date(ms).toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit', timeZone: 'Australia/Sydney' });
  // A flight's times are in this phone's own time, with the day when it isn't today.
  const flightClock = (ms) => {
    const d = new Date(ms), time = d.toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit' }).replace(/\s+/g, '').toLowerCase();
    return d.toDateString() === new Date().toDateString() ? time : `${d.toLocaleDateString('en-AU', { weekday: 'short' })} ${time}`;
  };
  const who = message.from || 'Someone';
  const flightTitle = kind !== 'flight' ? '' : {
    added: `${who} is flying${message.to ? ` to ${message.to}` : ''} ✈️`,
    off: `${who} took off ✈️`,
    late: `${who}'s flight is running late`,
    landed: `${who} landed${message.to ? ` in ${message.to}` : ''} 🛬`,
    cancelled: `${who}'s flight was cancelled`,
    diverted: `${who}'s flight was diverted`,
  }[message.event];
  const flightBody = kind !== 'flight' ? '' : [message.number, message.at && {
    added: `leaves ${flightClock(message.at)}`,
    off: `lands${message.to ? ` in ${message.to}` : ''} ${flightClock(message.at)}${message.late >= 30 ? ` (${message.late} min late)` : ''}`,
    late: `now lands ${flightClock(message.at)}${message.late ? ` (${message.late} min late)` : ''}`,
  }[message.event]].filter(Boolean).join(' · ');
  const title = kind === 'flight' ? flightTitle : kind === 'spin'
    ? `The mandarin picked ${message.winner || 'one of you'} 🍊`
    : kind === 'onway'
      ? `${message.from || 'Someone'} is on the way 🚆`
    : kind === 'mood'
      ? `${message.from || 'Someone'}'s pooping 💩`
    : kind === 'gacha'
      ? `${message.from || 'Someone'} picked what you're cooking 🍳`
    : kind === 'note'
      ? `${message.from || 'Someone'} sent you a paper boat ⛵`
      : `${message.from || 'Someone'} is thinking of you 💕`;
  event.waitUntil((async () => {
    // The notification first, straight away. An iPhone counts a push that doesn't show one in time as
    // a silent push, and after a few of those it stops sending any until the app is opened again; and
    // an app left in the background is frozen there, so waiting on it first could take too long.
    const body = kind === 'onway' && message.arrives
      ? [message.line, `at ${message.to || 'the station'} ${clock(message.arrives)}`].filter(Boolean).join(' · ')
      : kind === 'flight' ? flightBody || undefined
      : kind === 'gacha' ? message.name || undefined : undefined;
    const shown = self.registration.showNotification(title, {
      body,
      icon: 'icon-192.png',
      tag: kind,
      renotify: true,
      data: message,
    });
    // If the spring is open, it plays out there too: hearts rise, the mandarin spins, or a boat sails
    // in. It's only given a moment, and never holds the notification up.
    const told = (async () => {
      const open = await Promise.race([
        self.clients.matchAll({ type: 'window', includeUncontrolled: true }),
        new Promise((done) => setTimeout(() => done([]), 1500)),
      ]);
      for (const win of open) { try { win.postMessage(message); } catch {} }
    })().catch(() => {});
    await shown;
    await told;
  })());
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil((async () => {
    const open = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const win = open.find((w) => 'focus' in w);
    if (win) return win.focus();
    return self.clients.openWindow('./');
  })());
});
