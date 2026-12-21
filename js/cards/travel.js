// The inbox and the two travel cards use the same updates. The spring only
// needs to read the current ticket. No travel update should redraw dinner.
const travel = (() => {
  let ways = {};
  const flights = { Jonny: [], Ellis: [] };
  const update = (data) => {
    if (data.onways) {
      ways = data.onways;
      renderTrips();
    }
    if (data.flights) {
      for (const name of ['Jonny', 'Ellis']) {
        if (!Object.hasOwn(data.flights, name)) continue;
        const list = data.flights[name];
        flights[name] = (Array.isArray(list) ? list : []).filter((f) => f && f.dep && f.arr)
          .sort((a, b) => a.dep.sched - b.dep.sched);
      }
      renderFlights();
    }
  };
  return {
    update,
    way: (name) => ways[name],
    flights: (name) => flights[name],
    setWay: (way) => { ways = { ...ways, [me]: way }; },
    setFlights: (list) => update({ flights: { [me]: list } }),
  };
})();
const flightKey = (f) => f.id || `${f.number}:${f.date}`;
// The one up next: the first not yet down (or only just down), else whichever is still showing.
const airNow = (name) => {
  const showing = travel.flights(name).filter(flyShowing), now = Date.now();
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
