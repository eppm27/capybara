// Closing or putting the spring away here means this phone is no longer there.
const leave = () => {
  if (!paired()) return;
  try {
    fetch('api/spring', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'leave', token }) }).catch(() => {});
  } catch {}
};
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { leave(); lastLook = 0; inboxFullAt = 0; } });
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
let inboxVer = null, inboxFullAt = 0;
const INBOX_FULL_MS = 3 * 60e3;
// Whichever trip each of you said you're on (see "On my way" with the trains).
let onways = { Jonny: null, Ellis: null };
// And the flights either of you has lined up (see "Flights" with the trains), soonest first; the
// pond shows the next one up.
let airLists = { Jonny: [], Ellis: [] };
const flightKey = (f) => f.id || `${f.number}:${f.date}`;
const takeFlights = (all) => {
  for (const name of ['Jonny', 'Ellis']) {
    const v = all[name], list = (Array.isArray(v) ? v : []).filter((f) => f && f.dep && f.arr);
    airLists[name] = list.sort((a, b) => a.dep.sched - b.dep.sched);
  }
};
// The one up next: the first not yet down (or only just down), else whichever is still showing.
const airNow = (name) => {
  const showing = airLists[name].filter(flyShowing), now = Date.now();
  return showing.find((f) => ['soon', 'boarding', 'flying'].includes(f.phase) || (f.phase === 'landed' && now - f.arr.at < 20 * 60e3)) || showing[0] || null;
};
// A little pastel plane, drawn like the weather pictures. Its two wings mirror each other,
// one above the body and one below, so they lean the same way.
const PLANE_ICON = '<svg viewBox="0 0 40 40" aria-hidden="true">'
  // Drawn like the other little pictures: soft flat shapes, no outlines. A pink wing behind, a lilac
  // one in front, round windows above a pink stripe, and a heart on the tail.
  + '<path d="M2 29.5h4.5M4 33h5.5" stroke="#dccff8" stroke-width="1.8" stroke-linecap="round"/>'
  + '<path d="M18 18.2 15.2 12.4c-.5-1.1.7-2 1.7-1.3l7.6 7.1z" fill="#f9c9da"/>'
  + '<path d="M6.4 18.5 4.6 9.6c-.3-1.3 1.2-2.1 2.2-1.2l7.4 9.6z" fill="#f6b3cb"/>'
  + '<path transform="translate(8.9 14.7) scale(.82) translate(-7.4 -12)" d="M7.4 13.6c-.9-.7-1.8-1.3-1.8-2.2 0-.6.4-1 1-1 .3 0 .6.2.8.5.2-.3.5-.5.8-.5.6 0 1 .4 1 1 0 .9-.9 1.5-1.8 2.2z" fill="#fff6f1"/>'
  + '<rect x="4.5" y="16.8" width="31" height="10.4" rx="5.2" fill="#fffaff"/>'
  + '<path d="M4.5 22.2h31c0 2.8-2.3 5-5.2 5H9.7c-2.9 0-5.2-2.2-5.2-5z" fill="#e6dafd"/>'
  + '<path d="M4.6 22.2h30.8" stroke="#f6b3cb" stroke-width="1.7"/>'
  + '<path d="M30.6 18.4c1.9.2 3.4 1.2 4 2.6h-4z" fill="#b9a3f5"/>'
  + '<g fill="#b9a3f5"><circle cx="13.5" cy="20.4" r="1.35"/><circle cx="18" cy="20.4" r="1.35"/><circle cx="22.5" cy="20.4" r="1.35"/><circle cx="27" cy="20.4" r="1.35"/></g>'
  + '<path d="M17 23.6 13.2 32.4c-.5 1.1.8 2 1.8 1.3l10.2-10.1z" fill="#c9b7f7"/>'
  + '</svg>';
// Up in the air right now (by the clock too, between one look at the flight and the next).
const airborne = (name) => {
  const f = airNow(name);
  if (!f || !['soon', 'boarding', 'flying'].includes(f.phase)) return false;
  const now = Date.now();
  return f.phase === 'flying' ? now < f.arr.at + 30 * 60e3 : now > f.dep.at + 15 * 60e3 && now < f.arr.at;
};
// Flight times are in this phone's own time, with am/pm (and the day, when it isn't today).
const flyClock = (ms, withDay = true) => {
  const d = new Date(ms), time = d.toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit' }).replace(/\s+/g, '').toLowerCase();
  return withDay && d.toDateString() !== new Date().toDateString() ? `${d.toLocaleDateString('en-AU', { weekday: 'short' })} ${time}` : time;
};
const stayLeft = (ms) => {
  const m = Math.max(1, Math.round(ms / 60e3));
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}m`;
};
const checkInbox = async () => {
  if (!paired() || Date.now() - lastLook < 5000) return;
  lastLook = Date.now();
  try {
    const full = inboxVer === null || Date.now() - inboxFullAt > INBOX_FULL_MS;
    const data = await api('inbox', full ? {} : { ver: inboxVer });
    if (!data.same) { inboxVer = Number.isSafeInteger(data.ver) ? data.ver : null; inboxFullAt = Date.now(); }
    const { last, spin, who, key, moods: fresh, together: both, notes, outfits: dressed, news: count } = data;
    if (Number.isFinite(count)) news = count;
    if (data.weathers) { forecasts = data.weathers; nearBy = data.near || null; renderSkies(); closeBy(nearBy); }
    if (data.stops) takeStops(data.stops);
    if (data.onways) { onways = data.onways; renderTrips(); }
    if (data.flights) { takeFlights(data.flights); renderTrips(); }
    if (data.gacha) takeGacha(data.gacha);
    if (data.present) takePresent(data.present);
    if ('wishes' in data) takeWishes(data.wishes);
    if (data.bouquets) takeFlowers(data);
    // The server has the last word on whose phone this is.
    if (who && who !== me) { me = who; saved.set('me', me); }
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
    if (err.reason === 'device') openPair();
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
  else if (t.kind === 'wish' || (t.kind === 'newyear' && wishes && (wishes.mine || wishes.theirs))) openWish();
  else if (t.kind === 'gacha' || t.kind === 'recipe') openGacha();
  else if (t.kind === 'flight' || t.kind === 'onway') {
    const card = document.getElementById(t.kind === 'flight' ? 'flights' : 'onway');
    if (card && !card.hidden && card.offsetParent) card.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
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
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { checkInbox(); resyncPush(); } });
if (paired()) {
  checkInbox();
  resyncPush();
}
