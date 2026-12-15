// ---------- On my way ----------
// Tap a trip and the other one is told (with a notification) which train you're on and when you get
// in; both phones show it under the trains until a little after it arrives. Tap it again to take it back.
const ONWAY_AFTER = 20 * 60e3;
const onwayBox = document.getElementById('onway');
let omwBusy = false, omwSaid = '', onwayShown = '';
const sameTrip = (w, j, from = trip.from, to = trip.to) => w && w.from === from && w.to === to && Math.abs(w.leaves - j.leaves) < 3 * 60e3
  && (w.lines?.[0]?.line || '') === (j.rides[0]?.line || '');
// A little heart in your colour: tap it to say you're on that train. While you're on one, the others'
// hearts rest (tap yours again, or Cancel under the trains, to pick another).
const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5C6.6 16.6 3 13.3 3 9.4 3 6.9 5 5 7.4 5c1.9 0 3.4 1.1 4.6 2.8C13.2 6.1 14.7 5 16.6 5 19 5 21 6.9 21 9.4c0 3.9-3.6 7.2-9 11.1z"/></svg>';
let omwPopped = 0;
const onATrip = () => { const w = onways[me]; if (!w || !w.from) return false; const live = liveWay(w); return !live.cancelled && live.arrives > Date.now(); };
const omwButton = (j) => {
  if (!paired() || j.cancelled || j.arrives < Date.now()) return '';
  const on = sameTrip(onways[me], j), resting = !on && onATrip();
  const c = capyNamed(me), colours = c ? `--me:${c.tag};--me-ink:${c.tagInk}` : '--me:var(--pink);--me-ink:var(--pink-ink)';
  const label = on ? `On my way on the ${clock(j.leaves)} (tap to take it back)` : resting ? 'On my way: you’re already on a train' : `On my way on the ${clock(j.leaves)}`;
  return `<button type="button" class="omw${on && omwPopped === j.leaves ? ' pop' : ''}" style="${colours}" data-omw="${j.leaves}" aria-pressed="${on}" aria-label="${label}" title="${on ? 'On my way' : resting ? 'Already on a train' : 'On my way'}"${omwBusy || resting ? ' disabled' : ''}>${HEART}</button>`;
};
// The trip as it's running now: the latest times for it while it's still in the list, otherwise as it was sent.
const liveWay = (w) => {
  const list = (allTrips && allTrips.routes[`${w.from}:${w.to}`]) || [];
  const j = list.filter((x) => sameTrip(w, x, w.from, w.to)).sort((a, b) => Math.abs(a.leaves - w.leaves) - Math.abs(b.leaves - w.leaves))[0];
  return j ? { leaves: j.leaves, arrives: j.arrives, late: j.late, cancelled: j.cancelled } : { leaves: w.leaves, arrives: w.arrives, late: 0, cancelled: false };
};
const wayOpen = {};
const wayCard = (name, w, mine) => {
  const live = liveWay(w), now = Date.now();
  const c = capyNamed(name), colour = c ? c.tag : 'var(--pink)';
  const done = Math.max(0, Math.min(100, ((now - live.leaves) / Math.max(1, live.arrives - live.leaves)) * 100));
  const m = minsUntil(live.arrives), arrived = !live.cancelled && m <= 0;
  // Once they're in: "here" and the same little heart as the one tapped, in their colour.
  const left = live.cancelled ? '<span class="late">Cancelled</span>' : arrived ? `here<i class="here" style="background:${colour}"></i>` : m >= 60 ? clock(live.arrives) : `${m} min`;
  const badges = (w.lines || []).map((l) => lineBadge(l)).join('');
  // A little train (or bus) riding the bar, the way the plane does on a flight.
  const bus = (w.lines || [])[0]?.mode === 'bus';
  const open = !!wayOpen[name];
  const went = live.leaves > now ? `leaves ${clock(live.leaves)}` : `left ${clock(live.leaves)}`;
  return `<article class="card brief onway">
      <button type="button" class="strip" data-way="${esc(name)}" aria-expanded="${open}">
        ${capyFace(name)}<span class="title">${mine ? 'You' : esc(name)}</span>${badges}
        <span class="detail">${esc(stopName(w.to, w.toName))} ${clock(live.arrives)}</span><span class="side">${left}</span>
      </button>
      <div class="bar rider"><i style="width:${done.toFixed(1)}%;background:${colour}"></i><span style="left:${done.toFixed(1)}%">${bus ? BUS_SIDE : TRAIN_SIDE}</span></div>
      ${open ? `<p class="sub">from ${esc(stopName(w.from, w.fromName))} · ${went}${live.late ? ` · <span class="late">${live.late} min late</span>` : ''}${mine ? '<button type="button" class="more" data-omw-cancel>Cancel</button>' : ''}</p>` : ''}
    </article>`;
};

const renderOnway = () => {
  if (!onwayBox) return;
  const other = me === 'Jonny' ? 'Ellis' : me === 'Ellis' ? 'Jonny' : null;
  const showing = (w) => w && (stopName(w.from, w.fromName)) && (stopName(w.to, w.toName)) && liveWay(w).arrives + ONWAY_AFTER > Date.now();
  renderFlights();
  renderDinner();
  const html = !paired() ? '' : [
    other && showing(onways[other]) ? wayCard(other, onways[other], false) : '',
    showing(onways[me]) ? wayCard(me, onways[me], true) : '',
    omwSaid ? `<p class="quiet">${omwSaid}</p>` : '',
  ].join('');
  if (html === onwayShown) return;
  onwayShown = html;
  onwayBox.innerHTML = html;
  onwayBox.hidden = !html;
};
const sayOmw = (text) => { omwSaid = text; renderTrips(); setTimeout(() => { if (omwSaid === text) { omwSaid = ''; renderTrips(); } }, 5000); };
const goOnWay = async (j) => {
  if (omwBusy) return;
  const taking = !sameTrip(onways[me], j);
  omwBusy = true; renderTrips();
  try {
    const data = await api('onway', {
      trip: taking ? { from: trip.from, to: trip.to, leaves: j.leaves, arrives: j.arrives, lines: j.rides.map((r) => ({ line: r.line, mode: r.mode })) } : null,
    });
    onways = { ...onways, [me]: data.onway };
    if (taking) { omwPopped = j.leaves; setTimeout(() => { if (omwPopped === j.leaves) { omwPopped = 0; renderTrips(); } }, 1000); }
  } catch (err) {
    sayOmw(err.reason === 'offline' ? 'No signal, so that didn’t send' : 'That didn’t send, try again');
  } finally { omwBusy = false; renderTrips(); }
};
const stopOnWay = async () => {
  if (omwBusy) return;
  omwBusy = true; renderTrips();
  try { await api('onway', { trip: null }); onways = { ...onways, [me]: null }; }
  catch (err) { sayOmw(err.reason === 'offline' ? 'No signal, so that didn’t send' : 'That didn’t send, try again'); }
  finally { omwBusy = false; renderTrips(); }
};
onwayBox?.addEventListener('click', (e) => {
  if (e.target.closest('[data-omw-cancel]')) { stopOnWay(); return; }
  const b = e.target.closest('[data-way]');
  if (b) { wayOpen[b.dataset.way] = !wayOpen[b.dataset.way]; renderOnway(); }
});
