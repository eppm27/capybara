// Trains and buses between your places: pick where from and where to (each phone remembers its
// own), and the next few trips show with live times, from Transport for NSW through the server.
const STATION_NAMES = { townhall: 'Town Hall', central: 'Central', redfern: 'Redfern', burwood: 'Burwood', rhodes: 'Rhodes', sefton: 'Sefton' };
// Two sides, one station picked from each: the city side and the home side.
const CITY_SIDE = ['townhall', 'central', 'redfern', 'burwood'], HOME_SIDE = ['rhodes', 'sefton'];
// The lines' own colours, so a T1 looks like a T1.
const LINE_COLOURS = { T1: '#f99d1c', T2: '#0098cd', T3: '#f37021', T4: '#005aa3', T5: '#c4258f', T6: '#7c3e21', T7: '#6f818e', T8: '#00954c', T9: '#d11f2f', M1: '#168388' };
let trip = (() => { try { return JSON.parse(saved.get('trip') || 'null'); } catch { return null; } })();
const sidesOk = (t) => t && (t.back ? HOME_SIDE.includes(t.from) && CITY_SIDE.includes(t.to) : CITY_SIDE.includes(t.from) && HOME_SIDE.includes(t.to));
if (!sidesOk(trip)) trip = { from: 'central', to: 'rhodes', back: false };
// Trips kept one pair at a time by the version before are tidied away.
try { for (const k of Object.keys(localStorage)) if (/^spring\.trips\.\w+:\w+$/.test(k)) localStorage.removeItem(k); } catch {}
// Trains for every pair of stations, both ways, come in one go and are kept on the phone, so
// picking another station shows its trains straight away. They're asked for again once they're a
// few minutes old, or sooner when the ones showing are running out.
const TRIPS_STALE = 3 * 60e3;
const tripKey = () => `${trip.from}:${trip.to}`;
let allTrips = (() => { try { return JSON.parse(saved.get('trips.all') || 'null'); } catch { return null; } })();
let tripsWhy = '', tripsAsked = 0, tripsBusy = false;
// Folded to one row each time the app opens; tapped open for the stations and the next few trips.
let tripsOpen = false, legsOpen = null, tripsShown = '';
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
const chips = (list, chosen, side) => list.map((k) => `<button type="button" class="chip" data-${side}="${k}" aria-pressed="${k === chosen}">${STATION_NAMES[k]}</button>`).join('');
const renderTrips = () => {
  if (!tripsBox) return;
  const froms = trip.back ? HOME_SIDE : CITY_SIDE, tos = trip.back ? CITY_SIDE : HOME_SIDE;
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
  const head = `<button type="button" class="fold" data-fold aria-expanded="${tripsOpen}">
      <span class="route">${esc(STATION_NAMES[trip.from])} → ${esc(STATION_NAMES[trip.to])}</span>
      ${tripsOpen ? '' : `<span class="next">${nextLine}</span>`}<span class="chev" aria-hidden="true"><span class="turn ${tripsOpen ? 'up' : 'down'}">›</span></span></button>`;
  tripsBox.classList.toggle('open', tripsOpen);
  const html = tripsOpen ? `<div class="top">${head}<button type="button" class="swap" data-swap aria-label="Switch direction" title="Switch direction">⇄</button></div>
      <div class="pick"><span>From</span><div>${chips(froms, trip.from, 'from')}</div></div>
      <div class="pick"><span>To</span><div>${chips(tos, trip.to, 'to')}</div></div>${list}${updated}` : head;
  // Only rebuilt when something on it has changed, so a finger or a screen reader keeps its place
  // (and the list stays scrolled where it was).
  // It opens at "now" (the trips gone by are a scroll up), and stays at now as trains leave,
  // unless it's been scrolled somewhere else.
  if (html !== tripsShown) {
    const before = tripsBox.querySelector('ul.list');
    const was = before ? before.scrollTop : 0;
    const atNow = !before || listFor !== tripKey() || Math.abs(was - nowAt(before)) < 6;
    tripsBox.innerHTML = html; tripsShown = html;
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
  const stale = tripsOpen ? age > TRIPS_LIVE - 10e3 : age > TRIPS_STALE || (upcoming().length < 3 && age > 60e3);
  // Not more than every 20 seconds, even when something goes wrong.
  if (!tripsBox || !paired() || document.visibilityState !== 'visible' || !stale || tripsBusy || Date.now() - tripsAsked < 20e3) { renderTrips(); return; }
  tripsAsked = Date.now(); tripsBusy = true;
  const keep = (data) => {
    allTrips = { routes: data.routes || {}, got: data.got || {}, at: data.at || Date.now() };
    saved.set('trips.all', JSON.stringify(allTrips));
    tripsWhy = '';
  };
  try {
    // The trips the server saved last come straight back; if they're old (the scheduler missed a
    // turn), they show while a refresh is asked for behind them.
    keep(await api('trips'));
    if (Date.now() - allTrips.at > (tripsOpen ? TRIPS_LIVE : 150e3)) {
      renderTrips();
      keep(await api('refresh'));
    }
  } catch (e) {
    tripsWhy = e.why || e.reason || 'transport';
  } finally { tripsBusy = false; }
  renderTrips();
};
const chooseTrip = (next) => {
  trip = next;
  saved.set('trip', JSON.stringify(trip));
  loadTrips();
};
tripsBox?.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b || b.disabled) return;
  if (b.dataset.fold !== undefined) { tripsOpen = !tripsOpen; legsOpen = null; renderTrips(); if (tripsOpen) loadTrips(); return; }
  if (b.dataset.legs) { legsOpen = legsOpen === Number(b.dataset.legs) ? null : Number(b.dataset.legs); renderTrips(); return; }
  if (b.dataset.omw) { const j = (routeTrips() || []).find((x) => x.leaves === Number(b.dataset.omw)); if (j) goOnWay(j); return; }
  if (b.dataset.swap !== undefined) {
    // Going back the way you came: where you were going is where you're leaving from now.
    chooseTrip({ from: trip.to, to: trip.from, back: !trip.back });
  } else if (b.dataset.from) chooseTrip({ ...trip, from: b.dataset.from });
  else if (b.dataset.to) chooseTrip({ ...trip, to: b.dataset.to });
});
