// Brings "thinking of you", paper boats, and what the lucky mandarin picked, from the other phone, even while the
// app is closed. It also keeps a copy of the spring, so it opens with no signal: the network is tried
// first, so a new version shows straight away, and the copy is used when there's no answer.
const CACHE = 'spring-v7';
// Everything the page needs, saved on install so it opens with no signal. The css/ and js/ files are
// the ones index.html loads: a new one goes in both lists.
const SHELL = [
  './', 'index.html', 'card.html', 'manifest.webmanifest', 'images/icon.svg', 'images/icon-180.png',
  'images/icon-192.png', 'images/icon-512.png', 'images/favicon.ico', 'css/base.css', 'css/cards.css', 'css/screen.css', 'css/boxes.css',
  'js/spring/setup.js', 'js/spring/water.js', 'js/spring/rocks.js', 'js/spring/light.js', 'js/spring/capybaras.js',
  'js/spring/corners.js', 'js/spring/mandarins.js', 'js/spring/drawing.js', 'js/spring/outfits.js', 'js/spring/dishes.js',
  'js/spring/idle.js', 'js/spring/rock-taps.js', 'js/spring/motion.js', 'js/spring/screen.js', 'js/app/boxes.js', 'js/app/calendar.js', 'js/features/letter.js', 'js/app/api.js', 'js/app/sound.js', 'js/app/outbox.js',
  'js/features/moods.js', 'js/features/goodnight.js', 'js/cards/travel.js', 'js/app/sync.js', 'js/features/hearts.js',
  'js/features/lucky.js', 'js/features/notes.js', 'js/features/flowers.js', 'js/features/hello.js', 'js/features/wardrobe.js',
  'js/features/dinner.js', 'js/features/recipes.js', 'js/features/party.js', 'js/features/christmas.js', 'js/features/newyear.js', 'js/features/festivals.js', 'js/features/weather.js', 'js/cards/weather.js',
  'js/cards/trips.js', 'js/cards/onway.js', 'js/cards/flights.js', 'js/cards/keeps.js', 'js/cards/groups.js', 'js/cards/start.js', 'js/app/pairing.js',
  'js/features/play.js', 'js/cards/plans.js', 'js/cards/letters.js', 'js/features/photos.js', 'js/cards/garden.js',
  'js/spring/touch.js', 'js/spring/start.js',
];
const FONTS = ['https://fonts.googleapis.com', 'https://fonts.gstatic.com'];
// On a weak signal, give up on the network after this long and use the copy instead.
const WAIT_MS = 4000;

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // Only replace a working installation when the whole spring is present.
    await cache.addAll(SHELL);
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
      if (own && !res.ok) {
        const kept = await cache.match(request, { ignoreSearch: true });
        if (kept) return kept;
      }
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
const short = (v, n) => (typeof v === 'string' ? v.slice(0, n) : '');
const someone = (m) => m.from || 'Someone';
// When they'll get in, in Sydney time (where the trains are).
const sydneyClock = (ms) => new Date(ms).toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit', timeZone: 'Australia/Sydney' });
// A flight's times are in this phone's own time, with the day when it isn't today.
const flightClock = (ms) => {
  const d = new Date(ms), time = d.toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit' }).replace(/\s+/g, '').toLowerCase();
  return d.toDateString() === new Date().toDateString() ? time : `${d.toLocaleDateString('en-AU', { weekday: 'short' })} ${time}`;
};

// Every kind of notification the server sends, one entry each: which parts of the message are kept
// (only what's expected, cut to size), and the title and line shown. To add a kind, add an entry.
const KINDS = {
  letterReady: { keep: (d) => ({ from: named(d.from) }), title: (m) => `You can open ${someone(m)}’s letter now 💌` },
  plan: { keep: (d) => ({ from: named(d.from) }), title: (m) => `${someone(m)} updated your plans 🗓️` },
  photo: { keep: (d) => ({ from: named(d.from) }), title: (m) => `${someone(m)} tucked a photo into your book 📷` },
  letter: { keep: (d) => ({ from: named(d.from) }), title: (m) => `${someone(m)} left you a letter 💌` },
  love: {
    keep: (d) => ({ from: named(d.from), at: d.at }),
    title: (m) => `${someone(m)} is thinking of you 💕`,
  },
  spin: {
    keep: (d) => ({ by: named(d.by), winner: named(d.winner), at: d.at }),
    title: (m) => `The mandarin picked ${m.winner || 'one of you'} 🍊`,
  },
  // A note's words aren't sent here: they stay folded in the boat until it's tapped in the spring.
  note: {
    keep: (d) => ({ from: named(d.from), id: typeof d.id === 'string' ? d.id.slice(0, 40) : null, at: d.at }),
    title: (m) => `${someone(m)} sent you a paper boat ⛵`,
  },
  mood: {
    keep: (d) => ({ from: named(d.from), mood: d.mood === 'pooping' ? 'pooping' : null, at: d.at }),
    title: (m) => `${someone(m)}'s pooping 💩`,
  },
  onway: {
    keep: (d) => ({ from: named(d.from), to: short(d.to, 20), line: short(d.line, 40), arrives: Number(d.arrives) || null }),
    title: (m) => `${someone(m)} is on the way 🚆`,
    body: (m) => (m.arrives ? [m.line, `at ${m.to || 'the station'} ${sydneyClock(m.arrives)}`].filter(Boolean).join(' · ') : undefined),
  },
  flight: {
    keep: (d) => ({
      from: named(d.from), event: ['added', 'off', 'late', 'landed', 'cancelled', 'diverted'].includes(d.event) ? d.event : 'added',
      number: short(d.number, 10), to: short(d.to, 30), at: Number(d.at) || null, late: Math.max(0, Math.min(1440, Number(d.late) || 0)),
    }),
    title: (m) => ({
      added: `${someone(m)} is flying${m.to ? ` to ${m.to}` : ''} ✈️`,
      off: `${someone(m)} took off ✈️`,
      late: `${someone(m)}'s flight is running late`,
      landed: `${someone(m)} landed${m.to ? ` in ${m.to}` : ''} 🛬`,
      cancelled: `${someone(m)}'s flight was cancelled`,
      diverted: `${someone(m)}'s flight was diverted`,
    })[m.event],
    body: (m) => [m.number, m.at && {
      added: `leaves ${flightClock(m.at)}`,
      off: `lands${m.to ? ` in ${m.to}` : ''} ${flightClock(m.at)}${m.late >= 30 ? ` (${m.late} min late)` : ''}`,
      late: `now lands ${flightClock(m.at)}${m.late ? ` (${m.late} min late)` : ''}`,
    }[m.event]].filter(Boolean).join(' · ') || undefined,
  },
  present: {
    keep: (d) => ({ from: named(d.from), at: d.at }),
    title: (m) => `${someone(m)} unwrapped the Christmas present 🎁`,
  },
  // A wish for the year ahead: only that one was made. The words wait for midnight.
  wish: {
    keep: (d) => ({ from: named(d.from), year: Number(d.year) || null, at: d.at }),
    title: (m) => `${someone(m)} made a wish for ${m.year || 'the new year'} 🏮`,
    body: () => 'It opens at midnight on New Year’s Eve',
  },
  newyear: {
    keep: (d) => ({ year: Number(d.year) || null, wished: Number(d.wished) || 0, at: d.at }),
    title: () => 'Happy New Year! 🎆',
    body: (m) => (m.wished ? `Your ${m.wished === 1 ? 'wish' : 'wishes'} for ${m.year || 'the year'} ${m.wished === 1 ? 'is' : 'are'} open` : `Here’s to ${m.year || 'the year'} together`),
  },
  // Just who: the flowers, their tag and any secret bouquet are a surprise for when the jar's opened.
  flowers: {
    keep: (d) => ({ from: named(d.from), at: d.at }),
    title: (m) => `${someone(m)} picked flowers for you 💐`,
  },
  // Your flowers' last evening: watering them keeps them another day.
  thirsty: {
    keep: (d) => ({ from: named(d.from), at: d.at }),
    title: (m) => `Your flowers${m.from ? ` from ${m.from}` : ''} are thirsty 💧`,
    body: () => 'Give them some water so they last another day',
  },
  gacha: {
    keep: (d) => ({ from: named(d.from), recipe: short(d.recipe, 30), name: short(d.name, 40), at: d.at }),
    title: (m) => `${someone(m)} picked what to cook 🍳`,
    body: (m) => m.name || undefined,
  },
  // A recipe of your own, added to the capsule machine.
  recipe: {
    keep: (d) => ({ from: named(d.from), name: short(d.name, 60), at: d.at }),
    title: (m) => `${someone(m)} added a recipe 🥢`,
    body: (m) => (m.name ? `${m.name} is in the machine` : 'It’s in the machine'),
  },
};

self.addEventListener('push', (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch { data = {}; }
  // Anything unknown shows as a heart.
  const kind = Object.prototype.hasOwnProperty.call(KINDS, data.kind) ? data.kind : 'love';
  const shape = KINDS[kind];
  const message = { kind, ...shape.keep(data) };
  const title = shape.title(message);
  event.waitUntil((async () => {
    // The notification first, straight away. An iPhone counts a push that doesn't show one in time as
    // a silent push, and after a few of those it stops sending any until the app is opened again; and
    // an app left in the background is frozen there, so waiting on it first could take too long.
    const body = shape.body ? shape.body(message) : undefined;
    const shown = self.registration.showNotification(title, {
      body,
      icon: 'images/icon-192.png',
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

// Tapping one opens the spring at what it's about: an open spring is told which kind it was, and a
// closed one is opened with the kind in its address (js/app/sync.js does the rest).
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const kind = Object.prototype.hasOwnProperty.call(KINDS, event.notification.data?.kind) ? event.notification.data.kind : 'love';
  event.waitUntil((async () => {
    const open = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const win = open.find((w) => 'focus' in w);
    if (win) {
      await win.focus();
      win.postMessage({ tapped: kind });
      return;
    }
    await self.clients.openWindow(`./?open=${kind}`);
  })());
});
