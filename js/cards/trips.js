// Trains and buses between your places: pick where from and where to (each phone remembers its
// own), and the next few trips show with live times, from Transport for NSW through the server.
// The stops to pick from are yours, the same on both phones: "Edit stops" adds or takes them off.
const DEFAULT_STOPS = [['townhall', 'Town Hall'], ['central', 'Central'], ['redfern', 'Redfern'], ['burwood', 'Burwood'], ['rhodes', 'Rhodes'], ['sefton', 'Sefton']]
  .map(([key, name]) => ({ key, name }));
const STOPS_MOST = 8;
const goodStops = (list) => Array.isArray(list) && list.length >= 2 && list.every((s) => s && typeof s.key === 'string' && typeof s.name === 'string');
let stops = (() => { try { const l = JSON.parse(saved.get('stops') || 'null'); return goodStops(l) ? l : DEFAULT_STOPS; } catch { return DEFAULT_STOPS; } })();
const hasStop = (k) => stops.some((s) => s.key === k);
const stopName = (k, fallback = '') => stops.find((s) => s.key === k)?.name || fallback;
// The lines' own colours, so a T1 looks like a T1.
const LINE_COLOURS = { T1: '#f99d1c', T2: '#0098cd', T3: '#f37021', T4: '#005aa3', T5: '#c4258f', T6: '#7c3e21', T7: '#6f818e', T8: '#00954c', T9: '#d11f2f', M1: '#168388' };
let trip = (() => { try { return JSON.parse(saved.get('trip') || 'null'); } catch { return null; } })();
const tripOk = (t) => t && hasStop(t.from) && hasStop(t.to) && t.from !== t.to;
// A stop that's been taken off is swapped for another (Central to Rhodes, if they're both still there).
const mendTrip = () => {
  if (tripOk(trip)) return false;
  const keep = trip && hasStop(trip.from) ? trip.from : trip && hasStop(trip.to) ? null : hasStop('central') ? 'central' : stops[0].key;
  const from = keep || (trip && hasStop(trip.to) ? stops.find((s) => s.key !== trip.to).key : stops[0].key);
  const to = trip && hasStop(trip.to) && trip.to !== from ? trip.to : hasStop('rhodes') && from !== 'rhodes' ? 'rhodes' : stops.find((s) => s.key !== from).key;
  trip = { from, to };
  return true;
};
if (mendTrip()) saved.set('trip', JSON.stringify(trip));
// The stops, as the server has them (it sends them with the inbox).
const takeStops = (list) => {
  if (!goodStops(list)) return;
  const was = JSON.stringify(stops);
  stops = list.map(({ key, name }) => ({ key, name }));
  if (JSON.stringify(stops) === was) return;
  saved.set('stops', JSON.stringify(stops));
  if (mendTrip()) { saved.set('trip', JSON.stringify(trip)); loadTrips(); }
  renderTrips();
  if (stopsDialog.open) renderStops();
};
// Trips kept one pair at a time by the version before are tidied away.
try { for (const k of Object.keys(localStorage)) if (/^spring\.trips\.\w+:\w+$/.test(k)) localStorage.removeItem(k); } catch {}
// Trains for every pair of stations, both ways, come in one go and are kept on the phone, so
// picking another station shows its trains straight away. They're asked for again once they're a
// few minutes old, or sooner when the ones showing are running out.
const TRIPS_STALE = 3 * 60e3;
const tripKey = () => `${trip.from}:${trip.to}`;
let allTrips = (() => { try { return JSON.parse(saved.get('trips.all') || 'null'); } catch { return null; } })();
let tripsWhy = '', tripsAsked = 0, tripsAskedFor = '', tripsBusy = false;
// Each phone remembers whether to show the stations and next few trips.
// Open, the stations are two buttons, From and To; tapping one shows a row of stops to pick from.
let tripsOpen = saved.get('trips.open') === '1', legsOpen = null, tripsShown = '', tripsPick = null;
const routeTrips = () => (allTrips && allTrips.routes[tripKey()]) || null;
const upcoming = () => (routeTrips() || []).filter((j) => j.leaves > Date.now() - 30e3);
// The last few that have left (in the past three quarters of an hour), shown faded above "now".
const departed = () => (routeTrips() || []).filter((j) => j.leaves <= Date.now() - 30e3 && j.leaves > Date.now() - 45 * 60e3).slice(-4);
let listFor = '';
const clock = (ms) => new Date(ms).toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit' }).replace(/\s?[ap]m$/i, '');
const minsUntil = (ms) => Math.round((ms - Date.now()) / 60e3);
const leavingIn = (ms) => { const m = minsUntil(ms); return m <= 0 ? 'now' : m < 60 ? `in ${m} min` : `at ${clock(ms)}`; };
const lineBadge = (r) => {
  const name = r.line || (r.mode === 'bus' ? 'Bus' : r.mode);
  const bg = LINE_COLOURS[name] || (r.mode === 'bus' ? '#00b5ef' : r.mode === 'metro' ? '#168388' : '#8b7fa8');
  return `<b class="line" style="background:${bg}">${esc(name)}</b>`;
};
const chips = (list, chosen, side) => list.map((s) => `<button type="button" class="chip" data-${side}="${esc(s.key)}" aria-pressed="${s.key === chosen}">${esc(s.name)}</button>`).join('');
// The little picture on the folded card: a pastel train seen from the front (or a bus, when the next
// trip starts on one). It gives a hop when the next one's leaving in three minutes or less.
const TRAIN_FACE = `<svg viewBox="-2.5 -2 35 37.5">
  <ellipse cx="15" cy="32.6" rx="11" ry="1.3" fill="rgba(30,15,30,.2)"/>
  <path d="M6.5 29.5 4.5 32.5M23.5 29.5l2 3" stroke="#a68ee6" stroke-width="1.8" stroke-linecap="round"/>
  <rect x="3.5" y="3" width="23" height="27" rx="8" fill="#b9a3f5"/>
  <rect x="3.5" y="3" width="23" height="25" rx="8" fill="#c9b7f7"/>
  <rect x="11" y="1" width="8" height="3" rx="1.5" fill="#a68ee6"/>
  <rect x="6.5" y="6.5" width="7.6" height="8.6" rx="2.6" fill="#fff6f1"/><rect x="15.9" y="6.5" width="7.6" height="8.6" rx="2.6" fill="#fff6f1"/>
  <path d="M7.6 8.6l2.6-1.4M17 8.6l2.6-1.4" stroke="#fff" stroke-width="1.1" stroke-linecap="round" opacity=".9"/>
  <rect x="3.5" y="17" width="23" height="3.4" fill="#f6b3cb"/>
  <circle cx="8.6" cy="23.6" r="2.4" fill="#ffd36e"/><circle cx="21.4" cy="23.6" r="2.4" fill="#ffd36e"/>
  <circle cx="8" cy="23" r=".8" fill="#fff" opacity=".8"/><circle cx="20.8" cy="23" r=".8" fill="#fff" opacity=".8"/>
  <path d="M15 26.2c-1.3-1-2.6-1.9-2.6-3.2 0-.8.6-1.4 1.4-1.4.5 0 .9.2 1.2.6.3-.4.7-.6 1.2-.6.8 0 1.4.6 1.4 1.4 0 1.3-1.3 2.2-2.6 3.2z" fill="#ff8fb1"/>
</svg>`;
const BUS_FACE = `<svg viewBox="-2.5 -2 35 37.5">
  <ellipse cx="15" cy="32.6" rx="11" ry="1.3" fill="rgba(30,15,30,.2)"/>
  <rect x="6" y="27.5" width="4" height="4.5" rx="1.6" fill="#d97ea2"/><rect x="20" y="27.5" width="4" height="4.5" rx="1.6" fill="#d97ea2"/>
  <path d="M3.2 9.5H1.8v4M26.8 9.5h1.4v4" stroke="#ec97b8" stroke-width="1.4" stroke-linecap="round" fill="none"/>
  <rect x="3.5" y="2.5" width="23" height="27" rx="6" fill="#ec97b8"/>
  <rect x="3.5" y="2.5" width="23" height="25" rx="6" fill="#f6b3cb"/>
  <rect x="7.5" y="4.4" width="15" height="2.6" rx="1.3" fill="#fff6f1"/>
  <rect x="6" y="8.6" width="18" height="9.4" rx="2.8" fill="#fff6f1"/>
  <path d="M8 11.4l3-1.8" stroke="#fff" stroke-width="1.1" stroke-linecap="round" opacity=".9"/>
  <circle cx="8.6" cy="22.6" r="2.3" fill="#ffd36e"/><circle cx="21.4" cy="22.6" r="2.3" fill="#ffd36e"/>
  <path d="M15 25c-1.3-1-2.6-1.9-2.6-3.2 0-.8.6-1.4 1.4-1.4.5 0 .9.2 1.2.6.3-.4.7-.6 1.2-.6.8 0 1.4.6 1.4 1.4 0 1.3-1.3 2.2-2.6 3.2z" fill="#fff6f1"/>
</svg>`;
// From the side, riding the bar on an "on my way" card (as the plane does on a flight's): the same
// lilac train with its pink stripe (a long sloping nose, the bit on the roof that touches the wires,
// and the next carriage behind), or the pink bus.
const TRAIN_SIDE = `<svg viewBox="0 0 40 40" aria-hidden="true">
  <path d="M1 30.6h38" stroke="#dccff8" stroke-width="1.3" stroke-linecap="round"/>
  <path d="M14.4 15.6 17.6 11.4l3.2 4.2M13.4 11.4h8.4" stroke="#a68ee6" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
  <rect x=".5" y="15.6" width="7.4" height="12.6" rx="2.2" fill="#c9b7f7"/>
  <path d="M.5 24h7.4v2c0 1.2-1 2.2-2.2 2.2h-3C1.5 28.2.5 27.2.5 26z" fill="#b9a3f5"/>
  <path d="M.5 21.8h7.4" stroke="#f6b3cb" stroke-width="1.6"/>
  <rect x="2.2" y="17.6" width="4" height="3.2" rx="1.1" fill="#fff6f1"/>
  <path d="M11.2 15.6h13c6.4 0 11.2 4 13.4 9l.4 1c.5 1.2-.4 2.6-1.8 2.6H11.2c-1.2 0-2.2-1-2.2-2.2v-8.2c0-1.2 1-2.2 2.2-2.2z" fill="#c9b7f7"/>
  <path d="M9 24h28.6l.4 1.6c.5 1.2-.4 2.6-1.8 2.6H11.2C10 28.2 9 27.2 9 26z" fill="#b9a3f5"/>
  <path d="M9 21.8h26.4" stroke="#f6b3cb" stroke-width="1.6"/>
  <rect x="11.4" y="17.6" width="3.6" height="3.2" rx="1.1" fill="#fff6f1"/><rect x="16.6" y="17.6" width="3.6" height="3.2" rx="1.1" fill="#fff6f1"/><rect x="21.8" y="17.6" width="3.6" height="3.2" rx="1.1" fill="#fff6f1"/>
  <path d="M27.2 17.6h.8c3 0 5.6 1.3 7.2 3.2h-8z" fill="#fff6f1"/>
  <circle cx="36.6" cy="25.6" r="1" fill="#ffd36e"/>
  <g fill="#a68ee6"><circle cx="2.8" cy="28.6" r="1.3"/><circle cx="5.6" cy="28.6" r="1.3"/><circle cx="12.4" cy="28.6" r="1.3"/><circle cx="15.4" cy="28.6" r="1.3"/><circle cx="29" cy="28.6" r="1.3"/><circle cx="32" cy="28.6" r="1.3"/></g>
</svg>`;
const BUS_SIDE = `<svg viewBox="0 0 40 40" aria-hidden="true">
  <path d="M1.5 26h4M3.5 29.5h5" stroke="#f9d3e1" stroke-width="1.8" stroke-linecap="round"/>
  <rect x="5" y="12.5" width="31" height="15" rx="4.5" fill="#f6b3cb"/>
  <path d="M5 22.5h31v.5c0 2.5-2 4.5-4.5 4.5h-22C7 27.5 5 25.5 5 23z" fill="#ec97b8"/>
  <rect x="8" y="15" width="5.2" height="4.6" rx="1.4" fill="#fff6f1"/><rect x="15" y="15" width="5.2" height="4.6" rx="1.4" fill="#fff6f1"/><rect x="22" y="15" width="5.2" height="4.6" rx="1.4" fill="#fff6f1"/>
  <path d="M29.2 15h2.8c1.6 0 2.8 1.2 2.8 2.8v4.4h-5.6z" fill="#fff6f1"/>
  <circle cx="34.6" cy="24.6" r="1.1" fill="#ffd36e"/>
  <circle cx="12" cy="28" r="2.5" fill="#d97ea2"/><circle cx="29" cy="28" r="2.5" fill="#d97ea2"/>
  <circle cx="12" cy="28" r=".9" fill="#fff6f1"/><circle cx="29" cy="28" r=".9" fill="#fff6f1"/>
</svg>`;
const renderTrips = () => {
  if (!tripsBox) return;
  const froms = stops, tos = stops.filter((s) => s.key !== trip.from);
  let list = '', quiet = '';
  const soon = upcoming();
  if (!paired()) quiet = 'Join the spring to see trips';
  else if (tripsWhy === 'no-key') quiet = 'Trips need setting up in Vercel first';
  else if (tripsWhy === 'updating' && !soon.length) quiet = 'Updating trips\u2026';
  else if (tripsWhy && !soon.length) {
    // What went wrong, in a few words, so it can be put right.
    const said = { offline: 'No signal right now', transport: 'Can\u2019t reach Transport NSW right now', key: 'Transport NSW didn\u2019t accept the key', busy: 'Transport NSW is busy, trying again soon',
      slow: 'Transport NSW is slow to answer', stops: 'Couldn\u2019t find the stations' }[tripsWhy];
    quiet = said || `Can\u2019t reach Transport NSW (${esc(tripsWhy)})`;
  }
  else if (!routeTrips()) quiet = !allTrips || tripsBusy ? 'Looking up trips\u2026' : 'No trips found right now';
  // Old trips that have all left aren't "nothing leaving": newer ones are on their way.
  else if (!soon.length) quiet = tripsBusy || !allTrips || Date.now() - allTrips.at > TRIPS_STALE ? 'Updating trips\u2026' : 'Nothing leaving soon';
  // Said only when the trips haven't been refreshed for a while, so the times can be taken with care.
  // (Each route's own time: a slow refresh can leave some routes as they were.)
  const old = allTrips && !quiet ? Math.floor((Date.now() - (allTrips.got?.[tripKey()] || allTrips.at)) / 60e3) : 0;
  const updated = old >= 6 ? `<p class="updated">Updated ${old < 60 ? `${old} min` : `${Math.floor(old / 60)} h`} ago</p>` : '';
  if (quiet) list = `<p class="quiet${tripsOpen ? ' slot' : ''}">${quiet}</p>`;
  const gone = quiet ? [] : departed();
  const row = (j, past) => {
    const first = j.rides[0], changes = j.rides.length - 1;
    // How it's running: cancelled, late, on time (only when it's tracked live), or just the timetable.
    const status = j.cancelled ? '<span class="late">Cancelled</span>' : past ? ''
      : j.late ? `<span class="late">${j.late} min late</span>`
      : j.live ? '<span class="ontime">on time</span>' : '';
    const shut = changes && legsOpen !== j.leaves;
    const where = changes
      ? [`<button type="button" class="more" data-legs="${j.leaves}" aria-expanded="${!shut}">${changes} change${changes > 1 ? 's' : ''} ${shut ? '\u203a' : '\u2039'}</button>`, status].filter(Boolean).join(' · ')
      : [first.platform ? `${first.mode === 'bus' ? 'Stand' : 'Platform'} ${esc(first.platform)}` : '', first.towards ? `towards ${esc(first.towards)}` : '', status].filter(Boolean).join(' · ');
    // With a change, each ride in turn: which train (and which way it's heading), when and where to
    // get on, where to get off, and the time to make the change.
    const legs = changes && !shut ? `<ol class="legs">${j.rides.map((r, i) => {
      const prev = j.rides[i - 1];
      const gap = i && r.leaves && prev.arrives ? Math.max(0, Math.round((r.leaves - prev.arrives) / 60e3)) : null;
      const change = i ? `<li class="change">Change at ${esc(r.from)}${prev.arrPlatform && r.platform && prev.mode !== 'bus' && r.mode !== 'bus' ? ` · P${esc(prev.arrPlatform)} to P${esc(r.platform)}` : r.platform && r.mode === 'bus' ? ` · Stand ${esc(r.platform)}` : ''}${gap !== null ? ` · ${gap} min${r.walk ? ` (${r.walk} min walk)` : ''}` : r.walk ? ` · ${r.walk} min walk` : ''}</li>` : '';
      return `${change}<li>${lineBadge(r)}<span>${r.leaves ? clock(r.leaves) : ''} ${esc(r.from)}${r.platform ? ` <em>${r.mode === 'bus' ? 'Stand ' : 'P'}${esc(r.platform)}</em>` : ''} → ${r.arrives ? clock(r.arrives) : ''} ${esc(r.to || '')}${r.towards ? `<small>towards ${esc(r.towards)}</small>` : ''}</span></li>`;
    }).join('')}</ol>` : '';
    const alerts = past ? '' : (j.alerts || []).map((t) => `<p class="alert">⚠ ${esc(t)}</p>`).join('');
    const ago = -minsUntil(j.leaves), when = past ? (ago < 1 ? 'just left' : `${ago} min ago`) : leavingIn(j.leaves);
    const cls = [past && 'gone', j.cancelled && 'off'].filter(Boolean).join(' ');
    return `<li${cls ? ` class="${cls}"` : ''}><div class="go"><span class="time">${clock(j.leaves)}</span><span class="in${!past && minsUntil(j.leaves) <= 3 && !j.cancelled ? ' hurry' : ''}">${when}</span></div>
        <div class="how"><p>${j.rides.map(lineBadge).join('')}<span class="arr">arrive ${clock(j.arrives)} · ${Math.max(1, Math.round((j.arrives - j.leaves) / 60e3))} min</span></p>
        <p class="where">${where}</p></div>${omwButton(j)}${legs}${alerts}</li>`;
  };
  if (!quiet) list = `<ul class="list">${gone.map((j) => row(j, true)).join('')}${gone.length ? '<li class="now" aria-hidden="true"><span>🍊 now</span></li>' : ''}${soon.map((j) => row(j, false)).join('')}</ul>`;
  const next = soon[0];
  const nextLine = next
    ? `${next.rides.map(lineBadge).join('')}<span>${clock(next.leaves)} · <span class="in${minsUntil(next.leaves) <= 3 && !next.cancelled ? ' hurry' : ''}">${leavingIn(next.leaves)}</span>${next.cancelled ? ' · <span class="late">Cancelled</span>' : next.late ? ` · <span class="late">${next.late} min late</span>` : ''}</span>`
    : `<span>${quiet}</span>`;
  const bus = next && next.rides[0] && next.rides[0].mode === 'bus';
  const due = next && !next.cancelled && minsUntil(next.leaves) <= 3;
  const head = `<button type="button" class="fold" data-fold aria-expanded="${tripsOpen}">
      <span class="ride${due ? ' due' : ''}" aria-hidden="true">${bus ? BUS_FACE : TRAIN_FACE}</span>
      <span class="route">${esc(stopName(trip.from))} → ${esc(stopName(trip.to))}</span>
      ${tripsOpen ? '' : `<span class="next">${nextLine}</span>`}<span class="chev" aria-hidden="true"><span class="turn ${tripsOpen ? 'up' : 'down'}">›</span></span></button>`;
  tripsBox.classList.toggle('open', tripsOpen);
  const end = (side) => `<button type="button" class="end" data-end="${side}" aria-expanded="${tripsPick === side}" aria-label="${side === 'from' ? 'From' : 'To'} ${esc(stopName(trip[side]))}, change">`
    + `<small>${side === 'from' ? 'From' : 'To'}</small><b>${esc(stopName(trip[side]))}</b><span class="caret" aria-hidden="true">›</span></button>`;
  const tray = tripsPick ? `<div class="tray" role="group" aria-label="${tripsPick === 'from' ? 'Leaving from' : 'Going to'}">${tripsPick === 'from' ? chips(froms, trip.from, 'from') : chips(tos, trip.to, 'to')}`
    + '<button type="button" class="chip edit" data-stops>Edit stops</button></div>' : '';
  const html = tripsOpen ? `<div class="ends">${end('from')}<button type="button" class="swap" data-swap aria-label="Switch direction" title="Switch direction">⇄</button>${end('to')}`
      + `<button type="button" class="fold" data-fold aria-expanded="true" aria-label="Fold trips"><span class="chev" aria-hidden="true"><span class="turn up">›</span></span></button></div>${tray}${list}${updated}` : head;
  // Only rebuilt when something on it has changed, so a finger or a screen reader keeps its place
  // (and the list stays scrolled where it was).
  // It opens at "now" (the trips gone by are a scroll up), and stays at now as trains leave,
  // unless it's been scrolled somewhere else.
  if (html !== tripsShown) {
    const before = tripsBox.querySelector('ul.list');
    const was = before ? before.scrollTop : 0;
    const atNow = !before || listFor !== tripKey() || Math.abs(was - nowAt(before)) < 6;
    const trayWas = tripsBox.querySelector('.tray');
    const trayAt = trayWas && trayWas.dataset.side === tripsPick ? trayWas.scrollLeft : null;
    tripsBox.innerHTML = html; tripsShown = html;
    // The row of stops opens scrolled to the one picked now (and stays put while it's open).
    const trayNow = tripsBox.querySelector('.tray');
    if (trayNow) {
      trayNow.dataset.side = tripsPick;
      if (trayAt !== null) trayNow.scrollLeft = trayAt;
      else {
        trayNow.classList.add('fresh');
        const on = trayNow.querySelector('[aria-pressed=true]');
        // From the start, unless the one picked is off the end: then it's brought to the middle.
        const at = on ? on.offsetLeft - trayNow.offsetLeft : 0;
        if (on && at + on.offsetWidth > trayNow.clientWidth - 24) trayNow.scrollLeft = at - (trayNow.clientWidth - on.offsetWidth) / 2;
      }
    }
    const ul = tripsBox.querySelector('ul.list');
    if (ul) { ul.scrollTop = atNow ? nowAt(ul) : was; listFor = tripKey(); }
  }
  sizeTripList();
  renderOnway();
};
// Where "now" is: scrolled so the next to leave is at the top (or as far as it goes, near the end),
// with the ones gone by a scroll up.
const nowAt = (ul) => {
  const next = ul.querySelector('li.now')?.nextElementSibling;
  return next ? Math.min(next.offsetTop, ul.scrollHeight - ul.clientHeight) : 0;
};
// A fade at the top or bottom while there are more to scroll to.
const sizeTripList = () => {
  const ul = tripsBox?.querySelector('ul.list');
  if (!ul) return;
  ul.style.setProperty('--fa', ul.scrollTop > 4 ? '26px' : '0px');
  ul.style.setProperty('--fb', ul.scrollTop + ul.clientHeight < ul.scrollHeight - 4 ? '34px' : '0px');
};
tripsBox?.addEventListener('scroll', (e) => { if (e.target.matches?.('ul.list')) sizeTripList(); }, { capture: true, passive: true });
if (tripsBox && 'ResizeObserver' in window) new ResizeObserver(() => sizeTripList()).observe(tripsBox);

// With the card open, the times are kept close to live, like a timetable app: the server asks
// Transport NSW again once its trips are a minute old (and never more than once a minute, however
// many phones are looking). Folded, every few minutes is plenty.
const TRIPS_LIVE = 60e3;
const loadTrips = async () => {
  const age = allTrips ? Date.now() - allTrips.at : Infinity;
  // A route that isn't here yet (just picked, or nobody's looked at it lately) is asked for at once.
  const missing = !routeTrips(), route = tripKey();
  const live = tripsOpen && tripsBox?.offsetParent;
  const stale = missing || (live ? age > TRIPS_LIVE - 10e3 : age > TRIPS_STALE || (upcoming().length < 3 && age > 60e3));
  // Not more than every 20 seconds, even when something goes wrong (a new route aside).
  const tooSoon = Date.now() - tripsAsked < 20e3 && !(missing && tripsAskedFor !== route);
  if (!tripsBox || !paired() || document.visibilityState !== 'visible' || !stale || tripsBusy || tooSoon) { renderTrips(); return; }
  tripsAsked = Date.now(); tripsAskedFor = route; tripsBusy = true;
  const keep = (data) => {
    allTrips = { routes: data.routes || {}, got: data.got || {}, at: data.at || Date.now() };
    saved.set('trips.all', JSON.stringify(allTrips));
    tripsWhy = '';
  };
  try {
    // The trips the server saved last come straight back; if they're old (the scheduler missed a
    // turn), they show while a refresh is asked for behind them.
    keep(await api('trips', { route }));
    if (Date.now() - allTrips.at > (live ? TRIPS_LIVE : 150e3)) {
      renderTrips();
      keep(await api('refresh', { route }));
    }
  } catch (e) {
    tripsWhy = e.why || e.reason || 'transport';
  } finally { tripsBusy = false; }
  renderTrips();
  // Another route was picked while these were on their way: ask for that one now.
  if (tripKey() !== route && !routeTrips()) loadTrips();
};
const chooseTrip = (next) => {
  trip = next;
  saved.set('trip', JSON.stringify(trip));
  loadTrips();
};
tripsBox?.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b || b.disabled) return;
  if (b.dataset.fold !== undefined) {
    tripsOpen = !tripsOpen;
    saved.set('trips.open', tripsOpen ? '1' : null);
    legsOpen = null; tripsPick = null;
    renderTrips();
    if (tripsOpen) loadTrips();
    return;
  }
  if (b.dataset.end) { tripsPick = tripsPick === b.dataset.end ? null : b.dataset.end; renderTrips(); return; }
  if (b.dataset.legs) { legsOpen = legsOpen === Number(b.dataset.legs) ? null : Number(b.dataset.legs); renderTrips(); return; }
  if (b.dataset.omw) { const j = (routeTrips() || []).find((x) => x.leaves === Number(b.dataset.omw)); if (j) goOnWay(j); return; }
  if (b.dataset.stops !== undefined) { tripsPick = null; renderTrips(); openStops(); return; }
  tripsPick = null;
  if (b.dataset.swap !== undefined) {
    // Going back the way you came: where you were going is where you're leaving from now.
    chooseTrip({ from: trip.to, to: trip.from });
  } else if (b.dataset.from) {
    // Leaving from where you were going to: it's the other way round.
    const from = b.dataset.from;
    chooseTrip({ from, to: from === trip.to ? trip.from : trip.to });
  } else if (b.dataset.to) chooseTrip({ ...trip, to: b.dataset.to });
});

// ---------- Your stops ----------
// A box with the stops you have (tap × to take one off) and a search to add another: stations and the
// Metro first, then bus stops. Both phones share them.
const stopsDialog = document.getElementById('stops');
const stopsHave = document.getElementById('stops-have');
const stopsInput = document.getElementById('stops-name');
const stopsList = document.getElementById('stops-list');
const stopsNote = document.getElementById('stops-note');
let stopsFound = [], stopsAsk = 0, stopsBusy = false;
const KIND_WORDS = { train: 'Station', metro: 'Metro', bus: 'Bus stop' };
const renderStops = () => {
  const few = stops.length <= 2, full = stops.length >= STOPS_MOST;
  stopsHave.innerHTML = stops.map((s) => `<li><span>${esc(s.name)}</span><button type="button" data-drop="${esc(s.key)}" aria-label="Take ${esc(s.name)} off" title="Take off"${few || stopsBusy ? ' disabled' : ''}>×</button></li>`).join('');
  stopsInput.disabled = full;
  stopsInput.placeholder = full ? `That’s ${STOPS_MOST}, the most there’s room for` : 'Add a station or stop';
  const have = (r) => stops.some((s) => s.name.toLowerCase() === r.name.toLowerCase());
  stopsList.innerHTML = full ? '' : stopsFound.map((r, i) => `<button type="button" data-add="${i}"${have(r) || stopsBusy ? ' disabled' : ''}><b>${esc(r.name)}</b><span>${have(r) ? 'Already there' : esc([KIND_WORDS[r.kind], r.where].filter(Boolean).join(' · '))}</span></button>`).join('');
};
const openStops = () => {
  stopsInput.value = ''; stopsFound = []; stopsNote.textContent = '';
  renderStops();
  openPanel(stopsDialog);
};
const findStop = async () => {
  const q = stopsInput.value.trim(), ask = ++stopsAsk;
  if (q.length < 2) { stopsFound = []; stopsNote.textContent = ''; renderStops(); return; }
  try {
    const { found } = await api('findStop', { q });
    if (ask !== stopsAsk) return;
    stopsFound = Array.isArray(found) ? found : [];
    stopsNote.textContent = stopsFound.length ? '' : 'No station or stop by that name';
  } catch (e) {
    if (ask !== stopsAsk) return;
    stopsFound = [];
    stopsNote.textContent = e.reason === 'offline' ? 'No signal right now' : 'Couldn’t look just now';
  }
  renderStops();
};
let stopsWait = 0;
stopsInput.addEventListener('input', () => { clearTimeout(stopsWait); stopsWait = setTimeout(findStop, 350); });
document.getElementById('stops-form').addEventListener('submit', (e) => { e.preventDefault(); clearTimeout(stopsWait); findStop(); });
// Adding or taking off: the server has the list, and sends it back.
const changeStops = async (action, args, said) => {
  stopsBusy = true; renderStops();
  try {
    const data = await api(action, args);
    takeStops(data.stops);
    stopsNote.textContent = said;
    return data;
  } catch (e) {
    if (e.data?.stops) takeStops(e.data.stops);
    stopsNote.textContent = e.reason === 'offline' ? 'No signal right now. Try again in a bit'
      : e.data?.error === 'full' ? `That’s ${STOPS_MOST} already: take one off first` : e.data?.error === 'few' ? 'Two need to stay' : 'That didn’t work. Try again';
    return null;
  } finally { stopsBusy = false; renderStops(); }
};
stopsDialog.addEventListener('click', async (e) => {
  if (e.target === stopsDialog || e.target.closest('#stops-done')) { stopsDialog.close(); return; }
  const drop = e.target.closest('[data-drop]');
  if (drop && !drop.disabled) { const name = stopName(drop.dataset.drop); await changeStops('dropStop', { key: drop.dataset.drop }, `Took ${name} off`); return; }
  const add = e.target.closest('[data-add]');
  const r = add && !add.disabled && stopsFound[Number(add.dataset.add)];
  if (r) {
    const data = await changeStops('addStop', { id: r.id, name: r.name }, `Added ${r.name}`);
    if (data) { stopsInput.value = ''; stopsFound = []; renderStops(); }
  }
});
