renderSkies();
loadTrips();
// "In 4 min" counts down on its own; each minute the trips are asked for again only if they're stale.
setInterval(() => { if (document.visibilityState === 'visible') renderTrips(); }, 20e3);
setInterval(() => loadTrips(), 20e3);
// Coming back to the app: trains that went stale while it was away are asked for straight away.
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') loadTrips(); });
// Midnight moves "today" along, so the weather is drawn afresh every so often.
// (Each minute, so the hours move along and the time where the other one is stays right.)
setInterval(() => { if (document.visibilityState === 'visible') renderSkies(); }, 60 * 1000);
