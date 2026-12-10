// Brings "thinking of you" from the other phone, even while the app is closed.
// It only handles notifications: pages load from the network as they always have.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('push', (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch { data = {}; }
  const from = data.from === 'Jonny' || data.from === 'Ellis' ? data.from : null;
  event.waitUntil((async () => {
    // If the spring is open, hearts rise from the one thinking of you there and then.
    const open = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const win of open) win.postMessage({ kind: 'love', from, at: data.at });
    await self.registration.showNotification(`${from || 'Someone'} is thinking of you 💕`, {
      icon: 'icon-192.png',
      tag: 'love',
      renotify: true,
      data: { from, at: data.at },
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
