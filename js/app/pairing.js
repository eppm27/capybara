// ---------- Setting up a phone ----------
const pairDialog = document.getElementById('pair');
const pairForm = document.getElementById('pair-form');
const pairCode = document.getElementById('pair-code');
const pairNote = document.getElementById('pair-note');
const pairGo = document.getElementById('pair-go');
const pairLater = document.getElementById('pair-later');
const isIos = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const standalone = matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone === true;
const openPair = () => {
  if (pairDialog.open) return;
  for (const r of pairForm.elements.who) r.checked = r.value === me;
  pairCode.value = '';
  pairCode.hidden = false;
  pairNote.textContent = '';
  pairLater.textContent = 'Not now';
  pairGo.hidden = false;
  pairGo.disabled = false;
  openPanel(pairDialog);
  // As with the letter, the end of the tap mustn't land on whatever is now under the finger.
  pairDialog.style.pointerEvents = 'none';
  setTimeout(() => { pairDialog.style.pointerEvents = ''; }, 400);
};
pairLater.addEventListener('click', () => pairDialog.close());
// A phone that has never joined is asked straight away; one that has is never asked again.
if (!paired()) setTimeout(openPair, 700);
pairCode.addEventListener('input', () => { pairCode.value = pairCode.value.replace(/\D/g, '').slice(0, 4); });
const shake = () => {
  pairDialog.classList.remove('shake');
  void pairDialog.offsetWidth;
  pairDialog.classList.add('shake');
};
pairForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const who = pairForm.elements.who.value;
  const pin = pairCode.value;
  if (!who) { shake(); return; }
  if (pin.length !== 4) { shake(); pairCode.focus(); return; }
  // Asked straight away, while this still counts as a tap: Safari only asks right after one.
  const asking = canPush && Notification.permission === 'default' ? Notification.requestPermission().catch(() => {}) : null;
  pairGo.disabled = true;
  pairNote.textContent = '';
  try {
    const joined = await api('join', { who, pin });
    me = joined.who; token = joined.token;
    saved.set('me', me); saved.set('token', token); saved.set('pushKey', joined.key);
    await asking;
    let push = 'unsupported';
    try { push = await syncPush(); } catch {}
    const c = capyNamed(me), h = headPoint(c), t = now();
    for (let i = 0; i < 8; i++) hearts.push({ ...viewAt(h, rand(-18, 18), -(6)), vx: rand(-16, 16), age: -i * 0.12, big: i % 2 === 0 });
    c.tagFrom = t; c.tagUntil = t + TAG_SECONDS;
    checkInbox();
    loadTrips();
    renderKeepsCard();
    if (push === 'granted') { pairDialog.close(); return; }
    // Joined, but this phone can't be sent hearts yet; say why, once.
    pairNote.textContent = push === 'denied' ? 'Notifications are off for this app'
      : isIos && !standalone ? 'Add to Home Screen to get hearts here'
      : "This browser can't get hearts, but can send them";
    pairGo.hidden = true;
    pairCode.hidden = true;
    pairLater.textContent = 'OK';
  } catch (err) {
    pairNote.textContent = err.reason === 'pin' ? "That's not our code"
      : err.reason === 'wait' ? 'Too many tries, try in an hour'
      : err.reason === 'setup' ? 'Not set up yet'
      : "Couldn't reach the spring";
    if (err.reason === 'pin') pairCode.value = '';
    shake();
    pairGo.disabled = false;
  }
});
