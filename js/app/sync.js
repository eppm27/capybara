// Closing or putting the spring away here means this phone is no longer there.
const leave = () => {
  inboxRequest++;
  lastLook = inboxFullAt = 0;
  if (!paired()) return;
  try {
    fetch('api/spring', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'leave', token }) }).catch(() => {});
  } catch {}
};
document.addEventListener('visibilitychange', () => { if (document.hidden) leave(); });
addEventListener('pagehide', leave);
// While it's open it checks in now and then, which is also how each phone knows the other is there.
setInterval(() => { if (document.visibilityState === 'visible') checkInbox(); }, 20000);

// Notifications come through a service worker; browsers without one can still send.
const canPush = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const worker = 'serviceWorker' in navigator ? navigator.serviceWorker.register('sw.js').catch(() => null) : Promise.resolve(null);
const keyBytes = (b64) => {
  const raw = atob((b64 + '='.repeat((4 - (b64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(raw, (ch) => ch.charCodeAt(0));
};
// Makes sure the server knows where to reach this phone. Asked again each time the app opens,
// since a phone's address for notifications can change.
const syncPush = async () => {
  if (!canPush || !paired()) return 'unsupported';
  const reg = await worker;
  if (!reg) return 'unsupported';
  let sub = await reg.pushManager.getSubscription();
  if (!sub) {
    if (Notification.permission !== 'granted') return Notification.permission;
    const key = saved.get('pushKey');
    if (!key) return 'unsupported';
    sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(key) });
  }
  await api('subscribe', { subscription: sub.toJSON() });
  return 'granted';
};

// Their heart arrives: hearts rise from whoever is thinking of you, with their name.
const receiveLove = (from, at) => {
  const c = capyNamed(from);
  if (!c) return;
  if (at) saved.set('seen', String(at));
  const t = now(), h = headPoint(c);
  c.happy = 1;
  c.tagFrom = t; c.tagUntil = t + TAG_SECONDS + 1;
  for (let i = 0; i < 10; i++) hearts.push({ ...viewAt(h, rand(-18, 18), -(6)), vx: rand(-16, 16), age: -i * 0.16, big: i % 3 === 0 });
  // It crossed with one of yours: they hold paws (see js/features/hearts.js).
  if (typeof heartsCrossed === 'function' && heartsCrossed(at)) holdPaws();
  if (reduce) draw(t);
};
// Opening the app shows a heart that came while it was closed, once.
let lastLook = 0, notesSeenOnce = false, news = null;
// Which version of everything this phone has: the server sends it all again only when that's changed,
// or every few minutes all the same (some things simply run out with time).
let inboxVer = null, inboxFullAt = 0, inboxRequest = 0;
const INBOX_FULL_MS = 3 * 60e3;
const checkInbox = async () => {
  if (!paired() || document.hidden || Date.now() - lastLook < 5000) return;
  lastLook = Date.now();
  const request = ++inboxRequest;
  try {
    const full = inboxVer === null || Date.now() - inboxFullAt > INBOX_FULL_MS;
    const data = await api('inbox', full ? {} : { ver: inboxVer });
    // A request from before the phone slept can arrive after a fresher one.
    if (request !== inboxRequest) return;
    if (!data.same) { inboxVer = Number.isSafeInteger(data.ver) ? data.ver : null; inboxFullAt = Date.now(); }
    const { last, spin, who, key, moods: fresh, together: both, notes, outfits: dressed, news: count } = data;
    // Resolve the recipient before showing any shared items.
    if (who && who !== me) { me = who; saved.set('me', me); }
    if (Number.isFinite(count)) news = count;
    if (data.weathers) { forecasts = data.weathers; renderSkies(); }
    if (data.stops) takeStops(data.stops);
    if (data.onways || data.flights) travel.update(data);
    if (data.gacha) takeGacha(data.gacha);
    if (data.present) takePresent(data.present);
    if ('wishes' in data) takeWishes(data.wishes);
    if (data.bouquets) takeFlowers(data);
    for (const play of data.plays || []) springPlay.receive(play);
    if (data.plans) ourPlans.take(data.plans);
    if (data.letters) ourLetters.take(data.letters);
    if (data.album) scrapbook.take(data.album);
    if (!data.same) ourGarden.refresh();
    flushOutbox();
    if (fresh) takeMoods(fresh);
    if (notes) { takeNotes(notes, notesSeenOnce); notesSeenOnce = true; }
    if ('boatRead' in data) takeBoatRead(data.boatRead);
    if (dressed) takeOutfits(dressed);
    // The other one just opened the spring (or already had it open): they give a splash.
    if (both && !together) hello(me === 'Jonny' ? 'Ellis' : 'Jonny');
    together = Boolean(both);
    checkGoodnight();
    if (key) saved.set('pushKey', key);
    if (last && last.at > Number(saved.get('seen') || 0)) receiveLove(last.from, last.at);
    // A spin from just now plays out, as it would have from a notification.
    if (spin && spin.by !== me && spin.at > Number(saved.get('seenSpin') || 0)) seeSpin(spin, document.visibilityState === 'visible' && Date.now() - spin.at < 20000);
    openTapped();
  } catch (err) {
    if (request === inboxRequest && err.reason === 'device') openPair();
  }
};
// A notification that was tapped opens what it's about, once the inbox has it: the flowers, tonight's
// dinner, or the card for a flight or a trip. (Hearts, spins and boats already play out in the spring.)
let tapped = null;
const openTapped = () => {
  const t = tapped;
  tapped = null;
  if (!t || Date.now() - t.at > 60e3 || document.querySelector('dialog[open]')) return;
  if (t.kind === 'flowers' || t.kind === 'thirsty') openVase(me);
  else if (t.kind === 'plan') ourPlans.open();
  else if (t.kind === 'letter' || t.kind === 'letterReady') ourLetters.open();
  else if (t.kind === 'photo') openKeeps('photos');
  else if (t.kind === 'wish' || (t.kind === 'newyear' && wishes && (wishes.mine || wishes.theirs))) openWish();
  else if (t.kind === 'gacha' || t.kind === 'recipe') openGacha();
  else if (t.kind === 'flight' || t.kind === 'onway') {
    const card = document.getElementById(t.kind === 'flight' ? 'flights' : 'onway');
    if (card) cardGroups.reveal(card);
  }
};
const tapOpens = (kind) => { tapped = { kind, at: Date.now() }; lastLook = 0; inboxFullAt = 0; checkInbox(); };
// Opened by a tap with the app closed: the notification says what it was in the address.
{
  const asked = new URLSearchParams(location.search).get('open');
  if (asked) {
    tapped = { kind: asked, at: Date.now() };
    const url = new URL(location.href);
    url.searchParams.delete('open');
    history.replaceState(null, '', url);
  }
}
// The server sends no notification to a phone with the spring open, so while both are here each
// spring checks every few seconds whether anything has been sent, and if so looks in the inbox.
setInterval(async () => {
  if (!together || !paired() || document.visibilityState !== 'visible' || !navigator.onLine) return;
  try {
    const { news: count, together: both } = await api('ping');
    if (news !== null && count !== news) { lastLook = 0; inboxFullAt = 0; checkInbox(); }
    news = count;
    if (!both) together = false;
  } catch {}
}, 5000);
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.addEventListener('message', (e) => {
    if (e.data && e.data.tapped) { tapOpens(String(e.data.tapped)); return; }
    if (['plan', 'letter', 'letterReady', 'photo'].includes(e.data?.kind)) { lastLook = 0; checkInbox(); }
    if (e.data && e.data.kind === 'love' && e.data.from !== me) receiveLove(e.data.from, e.data.at);
    if (e.data && e.data.kind === 'spin' && e.data.by !== me) seeSpin(e.data, document.visibilityState === 'visible');
    // A boat is on its way: fetch it, and it sails in.
    if (e.data && e.data.kind === 'note' && e.data.from !== me) { lastLook = 0; checkInbox(); }
    // They're on their way: the inbox says which trip.
    if (e.data && e.data.kind === 'onway' && e.data.from !== me) { lastLook = 0; checkInbox(); }
    if (e.data && e.data.kind === 'flight' && e.data.from !== me) { lastLook = 0; checkInbox(); }
    if (e.data && e.data.kind === 'mood' && e.data.from !== me) { lastLook = 0; checkInbox(); }
    if (e.data && e.data.kind === 'gacha' && e.data.from !== me) { lastLook = 0; checkInbox(); }
    if (e.data && e.data.kind === 'recipe' && e.data.from !== me) { lastLook = 0; checkInbox(); }
    // The Christmas present was unwrapped on the other phone: it opens here too.
    if (e.data && e.data.kind === 'present' && e.data.from !== me) { lastLook = 0; checkInbox(); }
    // A wish was made on the other phone (its ribbon fills in), or the wishes just opened.
    if (e.data && e.data.kind === 'wish' && e.data.from !== me) { lastLook = 0; checkInbox(); }
    if (e.data && e.data.kind === 'newyear') { lastLook = 0; inboxFullAt = 0; checkInbox(); }
    // Flowers came (or one was sent back): the inbox has the jar.
    if (e.data && e.data.kind === 'flowers' && e.data.from !== me) { lastLook = 0; checkInbox(); }
  });
}
// Where to send notifications is checked on opening, and again on coming back to the app if it's
// been a while: a phone can drop it while the app sits in the background, and this signs it up again.
let pushSynced = 0;
const resyncPush = () => {
  if (!paired() || Date.now() - pushSynced < 10 * 60e3) return;
  pushSynced = Date.now();
  syncPush().catch(() => {});
};
if (paired()) {
  checkInbox();
  resyncPush();
}
