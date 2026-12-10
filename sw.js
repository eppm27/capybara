// Brings "thinking of you", and what the lucky mandarin picked, from the other phone, even while the
// app is closed. It only handles notifications: pages load from the network as they always have.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

const PEOPLE = ['Jonny', 'Ellis'];
const named = (name) => (PEOPLE.includes(name) ? name : null);

self.addEventListener('push', (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch { data = {}; }
  const spin = data.kind === 'spin';
  const message = spin
    ? { kind: 'spin', by: named(data.by), winner: named(data.winner), at: data.at }
    : { kind: 'love', from: named(data.from), at: data.at };
  const title = spin
    ? `The mandarin picked ${message.winner || 'one of you'} 🍊`
    : `${message.from || 'Someone'} is thinking of you 💕`;
  event.waitUntil((async () => {
    // If the spring is open, it plays out there and then: hearts rise, or the mandarin spins.
    const open = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const win of open) win.postMessage(message);
    await self.registration.showNotification(title, {
      icon: 'icon-192.png',
      tag: spin ? 'spin' : 'love',
      renotify: true,
      data: message,
    });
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
