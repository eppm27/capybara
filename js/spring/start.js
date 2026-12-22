// The letter covers the whole screen, so the spring rests while it's open: the phone's whole
// effort goes to the card, and the card turns smoothly.
// At most 60 frames a second: smooth on any screen, and half the work on a phone whose screen runs at
// 120. Frames are skipped evenly (every other one at 120, two in three at 90), so the capybaras glide
// rather than stutter.
const FRAME_MS = 1000 / 60;
let last = performance.now(), resting = false, frameId = null, slips = 0;
// One clock for the moving spring, the still version and the first frame back.
const followClock = (t) => {
  goalLight = targetLight();
  checkGoodnight();
  party = celebration();
  if (!party) partyGreeted = false;
  checkChristmas();
  checkNewYear(t);
  checkFestivals(t);
  const { days } = timeTogether();
  specialDay = homeNow().getDate() === TOGETHER_DAY.d || (days > 0 && days % 100 === 0);
  if (seasonName !== currentSeason()) {
    seasonName = currentSeason();
    season = SEASONS[seasonName];
    blossoms = freshBlossoms();
    falling.length = 0;
    buildRim();
  }
  nextLightCheck = t + 1;
};
// Asks for the next frame, once: however many things wake the spring at the same moment.
const loop = () => { if (frameId === null && !reduce && !parked && !document.hidden) frameId = requestAnimationFrame(frame); };
const frame = (ms) => {
  frameId = null;
  if (letterDialog.open) { resting = true; return; }
  if (ms - last < FRAME_MS - 4) { loop(); return; }
  const dt = Math.min(0.06, (ms - last) / 1000);
  last = ms;
  const t = now();
  // A slip in one frame mustn't stop the spring for good: it's noted and the next frame carries on.
  try { update(t, dt); draw(t); } catch (err) { if (slips++ < 3) console.error(err); }
  loop();
};
// Back on screen after a while. A phone wipes what's drawn on an app left unseen, so the water, the
// rocks and the soft shapes are drawn again, and the spring carries on moving and catches up on news.
let hiddenAt = 0, parked = false, loseExt = null, restoreTimer, cardTimer;
// Still no water: start again on a new canvas, which the phone gives a fresh start.
const freshWater = () => {
  const fresh = water.cloneNode(false);
  water.replaceWith(fresh);
  water = fresh;
  watchWater();
  setupWater();
};
// Out of sight, the spring lets go of what it can: the pictures' memory, the GPU's water and the
// love card (loaded again when it's next wanted). An iPhone closes apps in the background that hold
// on to a lot, and a home-screen app it's closed can come back as a blank white screen.
const park = () => {
  if (parked) return;
  parked = true;
  hiddenAt = Date.now();
  if (frameId !== null) cancelAnimationFrame(frameId);
  frameId = null;
  hold = null;
  springPlay.reset();
  picker = null;
  clearTimeout(restoreTimer);
  clearTimeout(cardTimer);
  restoring = false;
  try { loseExt = gl ? gl.getExtension('WEBGL_lose_context') : null; loseExt?.loseContext(); } catch { loseExt = null; }
  for (const c of [scene, water, rim]) { c.width = 1; c.height = 1; }
  if (!letterDialog.open) letterFrame.setAttribute('src', 'about:blank');
};
const wakeUp = () => {
  if (!parked || document.hidden) return;
  parked = false;
  last = performance.now();
  const slept = Date.now() - hiddenAt;
  if (loseExt) {
    // The water comes back on the same canvas; if the phone doesn't hand it back soon, a new one.
    restoring = true;
    try { loseExt.restoreContext(); } catch {}
    loseExt = null;
    restoreTimer = setTimeout(() => {
      if (restoring && !waterNever) { restoring = false; freshWater(); resize(); }
    }, 1500);
  } else if (!gl && !waterNever) {
    freshWater();
  }
  if (slept > 3000) sprites.forEach((paint) => paint());
  followClock(now());
  light = goalLight;
  resize();
  fitSoon();
  loop();
  cardTimer = setTimeout(loadCard, 1500);
  checkInbox();
  resyncPush();
  renderSkies();
  renderFlowerCard();
  renderDinner();
  renderFlights();
  renderKeepsCard();
  loadTrips();
  // The phone keeps an app asleep in the background, timers and all: look at the sky again if it's been a while.
  if (Date.now() - weatherAt > 10 * 60e3) checkWeather();
};
document.addEventListener('visibilitychange', () => document.hidden ? park() : wakeUp());
// Coming back to an app the phone had put away whole.
addEventListener('pagehide', park);
addEventListener('pageshow', wakeUp);
letterDialog.addEventListener('close', () => {
  // Shut out of sight, so the next visit starts from the front again.
  tellCard('shut');
  if (!resting) return;
  resting = false;
  last = performance.now();
  loop();
});
if (document.hidden) park(); else loop();
// The opening screen goes once the fonts are in and the spring has drawn itself (a couple of
// frames), and not before it's been seen for a moment, so it doesn't flash.
const splash = document.getElementById('splash');
if (splash) {
  const frames = new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
  Promise.race([Promise.all([document.fonts.ready, frames]), new Promise((done) => setTimeout(done, 3000))])
    .then(() => setTimeout(() => {
      splash.classList.add('gone');
      setTimeout(() => splash.remove(), 700);
    }, Math.max(0, 700 - performance.now())));
}
if (reduce) {
  // Without motion, the day and light still change, a minute at a time.
  setInterval(() => {
    if (parked || document.hidden) return;
    followClock(now());
    light = goalLight;
    draw(now());
  }, 60000);
}
