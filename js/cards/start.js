renderSkies();
renderFlights();
loadTrips();
// Flights count down locally. Only stale trips need a fresh lookup.
setInterval(() => { if (document.visibilityState === 'visible') renderFlights(); }, 20e3);
setInterval(() => loadTrips(), 20e3);
// Midnight moves "today" along, so the weather is drawn afresh every so often.
// (Each minute, so the hours move along and the time where the other one is stays right.)
setInterval(() => { if (document.visibilityState === 'visible') renderSkies(); }, 60 * 1000);
