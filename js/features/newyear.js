// ---------- New Year: a wish lantern, fireworks at midnight, and your year together ----------
// From the 27th of December, once the Christmas tree has gone, a little paper lantern floats where its
// island was. Tap it to make a wish for the year ahead: the other one only sees that you've made one
// (your ribbon on the lantern fills in) until midnight on New Year's Eve. Then it counts down, fireworks
// go off, and the lantern opens both wishes; it floats till the end of New Year's Day. On the 31st and
// the 1st a scroll floats where the cake would, with your year together in numbers. (A few small
// fireworks at nine on New Year's Eve too, like the early ones over the harbour.)
// ?day=12-31 or ?day=01-01 previews a date; 01-01 opens with the midnight fireworks.
const NY_FROM = 27;
let nyWishing = false, nyEve = false, nyDay = false, nyChecked = false, nyCountdown = false;
// What the server says: { year, open, mine, theirs }. Before midnight `theirs` is only whether
// they've made one.
let wishes = null;
const checkNewYear = (t) => {
  const n = homeNow();
  let m = n.getMonth(), d = n.getDate();
  if (dayAsked && /^\d\d-\d\d$/.test(dayAsked)) { m = Number(dayAsked.slice(0, 2)) - 1; d = Number(dayAsked.slice(3)); }
  const was = nyDay;
  nyWishing = m === 11 && d >= NY_FROM;
  nyEve = m === 11 && d === 31;
  nyDay = m === 0 && d === 1;
  const h = n.getHours(), min = n.getMinutes();
  nyCountdown = nyEve && h === 23 && min === 59;
  if (t === undefined) return;
  // Midnight with the spring open (or a preview of it): the show starts.
  if (nyDay && (nyChecked ? !was : dayAsked === '01-01')) celebrateMidnight(t);
  nyChecked = true;
  // The first twenty minutes of the year keep going, and the little show at nine on New Year's Eve.
  if (nyDay && h === 0 && min < 20) { showUntil = Math.max(showUntil, t + 3); showBusy = true; }
  if (nyEve && h === 21 && min < 8) { showUntil = Math.max(showUntil, t + 3); showBusy = false; }
};

// ---- Fireworks ----
// Each one rises a little way with a fading trail, then bursts into sparks that drift and fall. Every
// fourth burst is a heart.
const FW_COLOURS = ['#ff8fb1', '#ffd36e', '#9fd8cb', '#c9b2f5', '#ff9f7e', '#fff3c4'];
let rockets = [], sparks = [], bursts = 0, nextRocket = 0, showUntil = -1, showBusy = true;
const launch = (x = rand(150, VW - 150), y = rand(80, 260)) => {
  rockets.push({ x, y, from: y + rand(100, 150), age: 0, life: rand(0.55, 0.8), colour: FW_COLOURS[Math.floor(rand(0, FW_COLOURS.length))] });
};
const burst = (r) => {
  const heart = ++bursts % 4 === 0, n = heart ? 44 : 38, colour = r.colour, second = FW_COLOURS[Math.floor(rand(0, FW_COLOURS.length))];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    let vx, vy;
    if (heart) {
      // A heart's outline, spreading out evenly.
      vx = 16 * Math.sin(a) ** 3 * 8;
      vy = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * 8;
    } else {
      const v = rand(120, 210);
      vx = Math.cos(a) * v; vy = Math.sin(a) * v;
    }
    sparks.push({ x: r.x, y: r.y, vx, vy, age: 0, life: rand(1.1, 1.7), colour: heart ? '#ff8fb1' : i % 3 ? colour : second });
  }
  sparks.push({ x: r.x, y: r.y, vx: 0, vy: 0, age: 0, life: 0.35, flash: true });
  if (sparks.length > 700) sparks.splice(0, sparks.length - 700);
  addRipple(r.x, r.y, 0.35, now());
};
const updateNewYear = (t, dt) => {
  if (!reduce && t < showUntil && t > nextRocket) {
    launch();
    nextRocket = t + (showBusy ? rand(0.25, 0.75) : rand(1.1, 2.4));
  }
  for (const r of rockets) {
    r.age += dt;
    if (r.age >= r.life) burst(r);
  }
  rockets = rockets.filter((r) => r.age < r.life);
  for (const s of sparks) {
    s.age += dt;
    const drag = 1 - Math.min(1, dt * 1.9);
    s.vx *= drag; s.vy = s.vy * drag + 38 * dt;
    s.x += s.vx * dt; s.y += s.vy * dt;
  }
  sparks = sparks.filter((s) => s.age < s.life);
  // An opened lantern lets a little star float up now and then.
  if (lanternHere() && wishes && wishes.open && (wishes.mine || wishes.theirs) && !reduce && Math.random() < dt * 0.8) {
    sparkles.push({ x: LANTERN.x + rand(-10, 10), y: LANTERN.y - 60, vx: rand(-10, 10), vy: rand(-50, -30), age: 0 });
  }
};
// Drawn in light (the night veil's already over everything): rising trails, then the sparks.
const drawFireworks = () => {
  ctx.lineCap = 'round';
  for (const r of rockets) {
    const k = r.age / r.life, y = r.from + (r.y - r.from) * (1 - (1 - k) ** 2);
    const g = ctx.createLinearGradient(r.x, y + 34, r.x, y);
    g.addColorStop(0, 'rgba(255,240,200,0)'); g.addColorStop(1, 'rgba(255,240,200,.9)');
    ctx.strokeStyle = g; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(r.x + Math.sin(k * 9) * 1.5, y + 34); ctx.lineTo(r.x, y); ctx.stroke();
  }
  for (const s of sparks) {
    const fade = Math.max(0, 1 - s.age / s.life);
    if (s.flash) {
      ctx.globalAlpha = fade * 0.8;
      ctx.drawImage(glowSprite, s.x - 100, s.y - 100, 200, 200);
      continue;
    }
    ctx.fillStyle = s.colour;
    ctx.globalAlpha = fade * 0.3; ellipse(ctx, s.x, s.y, 8, 8); ctx.fill();
    // They twinkle as they fade.
    ctx.globalAlpha = fade * (s.age > s.life * 0.6 ? 0.5 + 0.5 * Math.sin(s.age * 40 + s.x) : 1);
    ellipse(ctx, s.x, s.y, 3.2, 3.2); ctx.fill();
  }
  ctx.globalAlpha = 1;
};
// The last ten seconds of the year, counted down over the spring.
const drawCountdown = () => {
  if (!nyCountdown) return;
  const left = 60 - homeNow().getSeconds();
  if (left > 10) return;
  const k = (Date.now() % 1000) / 1000, size = 120 * (1.25 - 0.25 * (1 - (1 - k) ** 3));
  ctx.save();
  ctx.globalAlpha = Math.min(1, (1 - k) * 2.2);
  ctx.font = `700 ${size.toFixed(0)}px Fredoka, Figtree, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = 10; ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(255,255,255,.9)';
  ctx.strokeText(String(left), VW / 2, VH / 2 - 40);
  ctx.fillStyle = '#ff8fb1'; ctx.fillText(String(left), VW / 2, VH / 2 - 40);
  ctx.restore();
};
const celebrateMidnight = (t) => {
  showUntil = Math.max(showUntil, t + 40); showBusy = true; nextRocket = t;
  for (let i = 0; i < 3; i++) setTimeout(() => { if (!reduce) launch(); }, i * 220);
  for (const cap of capys) {
    const h = headPoint(cap);
    cap.happy = 1;
    for (let i = 0; i < 4; i++) hearts.push({ ...viewAt(h, rand(-14, 14), -8), vx: rand(-12, 12), age: -i * 0.12 });
  }
  if (navigator.vibrate) navigator.vibrate([20, 60, 20, 60, 40]);
  // The wishes are open now: ask for them afresh, and again in a few seconds in case this phone's
  // clock is a little ahead of the server's.
  askForWishes();
  setTimeout(askForWishes, 5000);
  setTimeout(askForWishes, 15000);
  if (reduce) draw(t);
};
const askForWishes = () => {
  if (wishes && wishes.open) return;
  lastLook = 0; inboxFullAt = 0; checkInbox();
};

// ---- The wish lantern ----
// A floating lantern, the kind set on the water with a wish: a little wooden raft, a paper box with a
// candle glowing inside, and a ribbon on each side, one each, that fills in once you've made a wish.
const LANTERN = onLayout({ x: 182, y: 214 }), LANTERN_K = 1.35;
const lanternHere = () => nyWishing || nyDay;
const lanternAt = (p) => lanternHere() && Math.hypot(p.x - LANTERN.x, p.y - (LANTERN.y - 26)) < 54;
let lanternTapAt = -9;
const lanternBob = (t) => (reduce ? 0 : Math.sin(t * 1.3) * 2.5);
const drawLantern = (t) => {
  if (!lanternHere()) return;
  const bob = lanternBob(t), open = wishes && wishes.open;
  const flicker = reduce ? 1 : 0.85 + 0.1 * Math.sin(t * 9) + 0.05 * Math.sin(t * 23);
  const tap = Math.max(0, 1 - (t - lanternTapAt) / 0.9);
  softShadow(LANTERN.x + 10, LANTERN.y + 10, 40, 24, 0.6);
  ctx.save();
  ctx.translate(LANTERN.x, LANTERN.y + bob);
  ctx.rotate(reduce ? 0 : Math.sin(t * 0.9) * 0.03 + Math.sin(tap * 12) * tap * 0.06);
  ctx.scale(LANTERN_K, LANTERN_K);
  waterline(0, 30, 14, t, 0.9);
  // The raft.
  ctx.fillStyle = '#8a5a3c'; rrect(ctx, -24, -3, 48, 10, 3); ctx.fill();
  ctx.fillStyle = '#b07c55'; rrect(ctx, -24, -5, 48, 6, 3); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(-21, -4, 42, 1.4);
  // The paper, lit from inside.
  const g = ctx.createLinearGradient(0, -44, 0, -4);
  g.addColorStop(0, '#fff8e4'); g.addColorStop(1, `rgba(255,${Math.round(196 + 20 * flicker)},140,1)`);
  ctx.fillStyle = g; rrect(ctx, -16, -44, 32, 40, 3); ctx.fill();
  ctx.fillStyle = `rgba(255,170,90,${(0.35 * flicker + 0.25 * tap).toFixed(3)})`; ellipse(ctx, 0, -18, 10, 13); ctx.fill();
  ctx.fillStyle = `rgba(255,140,60,${(0.55 * flicker).toFixed(3)})`; ellipse(ctx, 0, -14, 2.6, 5); ctx.fill();
  // The frame: posts at the corners and a little lid.
  ctx.fillStyle = '#7a5238';
  ctx.fillRect(-17, -46, 3, 42); ctx.fillRect(14, -46, 3, 42);
  rrect(ctx, -20, -50, 40, 6, 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(-18, -49, 36, 1.4);
  // A word on the paper, once the wishes are open.
  if (open && (wishes.mine || wishes.theirs)) {
    ctx.fillStyle = 'rgba(255,111,154,.85)'; heartPath(ctx, 0, -27, 6.5); ctx.fill();
  }
  // A ribbon each, hanging off the lid: Jonny's on the left, Ellis's on the right.
  for (const [side, name] of [[-1, 'Jonny'], [1, 'Ellis']]) {
    const c = capyNamed(name), made = name === me ? !!(wishes && wishes.mine) : !!(wishes && wishes.theirs);
    const sway = reduce ? 0 : Math.sin(t * 1.8 + side) * 0.12;
    ctx.save();
    ctx.translate(side * 19, -46);
    ctx.rotate(side * 0.25 + sway);
    ctx.lineWidth = 1.6; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(-3, 0); ctx.lineTo(3, 0); ctx.lineTo(3.5, 16); ctx.lineTo(0, 13); ctx.lineTo(-3.5, 16); ctx.closePath();
    if (made) { ctx.fillStyle = c.tag; ctx.fill(); ctx.strokeStyle = 'rgba(90,60,80,.35)'; ctx.stroke(); }
    else { ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fill(); ctx.setLineDash([2, 2]); ctx.strokeStyle = c.tag; ctx.stroke(); ctx.setLineDash([]); }
    ctx.restore();
  }
  ctx.restore();
};
// Its glow, always a little, and more at night.
const drawLanternGlow = (t) => {
  if (!lanternHere()) return;
  const bob = lanternBob(t), flicker = reduce ? 1 : 0.9 + Math.sin(t * 7) * 0.06;
  ctx.globalAlpha = (0.18 + light.glow * 0.5) * flicker;
  ctx.drawImage(glowSprite, LANTERN.x - 85, LANTERN.y + bob - 115, 170, 170);
  ctx.globalAlpha = 1;
};
const tapLantern = (t) => {
  lanternTapAt = t;
  for (let i = 0; i < 6; i++) sparkles.push({ x: LANTERN.x + rand(-12, 12), y: LANTERN.y - 66, vx: rand(-40, 40), vy: rand(-90, -40), age: 0 });
  // On New Year's Day it sets off a few more.
  if (nyDay && !reduce) for (let i = 0; i < 3; i++) setTimeout(() => launch(rand(200, VW - 200), rand(90, 220)), i * 260);
  if (navigator.vibrate) navigator.vibrate(12);
  if (reduce) draw(t);
};
const takeWishes = (w) => { wishes = w || null; if (wishDialog.open) renderWish(); };

// The box: writing your wish (till midnight), then reading both.
const wishDialog = document.getElementById('wish');
const wishForm = document.getElementById('wish-form');
const wishText = document.getElementById('wish-text');
const wishNote = document.getElementById('wish-note');
const wishGo = document.getElementById('wish-go');
const WISH_MAX = 200;
const otherName = () => (me === 'Jonny' ? 'Ellis' : 'Jonny');
const nextYear = () => (wishes && wishes.year) || homeNow().getFullYear() + (homeNow().getMonth() === 11 ? 1 : 0);
let wishSaid = '';
const renderWish = () => {
  const open = nyDay && wishes && wishes.open, them = otherName();
  // New Year's Day, but the wishes haven't come yet (just after midnight, or no signal): no writing
  // now, they're on their way.
  const waiting = nyDay && !open;
  wishDialog.classList.toggle('opened', Boolean(open || waiting));
  document.getElementById('wish-title').textContent = open || waiting ? `Wishes for ${nextYear()}` : `A wish for ${nextYear()}`;
  const slips = document.getElementById('wish-slips');
  if (open && (wishes.mine || wishes.theirs)) {
    const slip = (who, text) => `<div class="paper" style="--paper:${(PAPER[who] || PAPER.Ellis)[1]}"><p class="text">${text ? esc(text) : '<i>No wish this time</i>'}</p><p class="from">${esc(who)}</p></div>`;
    slips.innerHTML = slip(me, wishes.mine) + slip(them, wishes.theirs);
    wishNote.textContent = 'Happy New Year, you two 🎆';
  } else if (open) {
    slips.innerHTML = '';
    wishNote.textContent = 'No wishes this time. Happy New Year, you two 🎆';
  } else if (waiting) {
    slips.innerHTML = '';
    wishNote.textContent = 'Opening the wishes…';
  } else {
    slips.innerHTML = '';
    const theirs = wishes && wishes.theirs, mine = wishes && wishes.mine;
    wishNote.textContent = wishSaid || (theirs && mine ? `${them} has made one too ✨`
      : theirs ? `${them} has made a wish ✨ Your turn`
        : 'It stays folded till midnight on New Year’s Eve. Then you both see them.');
  }
  wishGo.textContent = open || waiting ? 'Close' : wishes && wishes.mine ? 'Change it' : 'Make a wish';
  document.getElementById('wish-later').hidden = Boolean(open || waiting);
};
const openWish = () => {
  if (!paired()) { openPair(); return; }
  if (wishDialog.open) return;
  wishSaid = '';
  if (!(wishes && wishes.open)) wishText.value = (wishes && wishes.mine) || wishText.value;
  renderWish();
  openPanel(wishDialog);
  if (nyDay) askForWishes();
};
document.getElementById('wish-later').addEventListener('click', () => wishDialog.close());
wishDialog.addEventListener('click', (e) => { if (e.target === wishDialog) wishDialog.close(); });
wishText.addEventListener('input', () => { if (wishSaid) { wishSaid = ''; renderWish(); } });
wishForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (wishDialog.classList.contains('opened')) { wishDialog.close(); return; }
  const text = wishText.value.replace(/\s+/g, ' ').trim();
  if (!text || [...text].length > WISH_MAX) {
    wishDialog.classList.remove('shake'); void wishDialog.offsetWidth; wishDialog.classList.add('shake');
    wishText.focus();
    return;
  }
  wishGo.disabled = true;
  try {
    await api('wish', { text });
    wishes = { ...(wishes || { year: nextYear(), open: false, theirs: false }), mine: text };
    wishDialog.close();
    const t = now();
    tapLantern(t);
    for (let i = 0; i < 4; i++) hearts.push({ ...viewAt(LANTERN, rand(-10, 10), -66), vx: rand(-10, 10), age: -i * 0.14 });
  } catch (err) {
    wishSaid = err.reason === 'offline' ? 'No signal just now. Try again in a bit' : 'That wish didn’t go. Try again';
    renderWish();
  }
  wishGo.disabled = false;
});

// ---- Your year together ----
// A scroll floating on a lily pad, tied with a ribbon. Tap it for the year in numbers.
const yearScrollHere = () => (nyEve || nyDay) && !party && !presentHere();
const yearScrollAt = (p, t) => yearScrollHere() && cakeAt(p, t);
const drawYearScroll = (t) => {
  if (!yearScrollHere()) return;
  const { x, y } = cakeSpot(t);
  softShadow(x + 10, y + 12, 44, 38, 0.7);
  ctx.save();
  ctx.translate(x, y);
  waterline(0, 36, 36, t, 1.9);
  const pad = ctx.createRadialGradient(-8, -8, 4, 0, 0, 40);
  pad.addColorStop(0, '#bfe6a4'); pad.addColorStop(1, '#86c470');
  ctx.fillStyle = pad;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 38, 2.2, 2.2 + TAU - 0.56); ctx.closePath(); ctx.fill();
  const hop = reduce ? 0 : Math.max(0, Math.sin(t * 2.2)) ** 10 * 3;
  ctx.translate(0, -hop);
  ctx.rotate(-0.12);
  ctx.fillStyle = 'rgba(60,90,50,.25)'; ellipse(ctx, 2, 2, 24, 5); ctx.fill();
  // A little of it unrolled, with a few lines of writing.
  ctx.fillStyle = '#fff6e2'; rrect(ctx, -17, -12, 34, 12, 2); ctx.fill();
  ctx.strokeStyle = 'rgba(150,110,120,.35)'; ctx.lineWidth = 1.2;
  for (const [x0, x1, yy] of [[-12, 10, -8], [-12, 6, -4.5]]) { ctx.beginPath(); ctx.moveTo(x0, yy); ctx.lineTo(x1, yy); ctx.stroke(); }
  // The roll, with wooden ends.
  const roll = ctx.createLinearGradient(0, -22, 0, -10);
  roll.addColorStop(0, '#fffaf0'); roll.addColorStop(0.6, '#f6e3c4'); roll.addColorStop(1, '#e2c79f');
  ctx.fillStyle = roll; rrect(ctx, -20, -22, 40, 12, 6); ctx.fill();
  ctx.fillStyle = '#9a6a48'; ellipse(ctx, -22, -16, 3.2, 5); ctx.fill(); ellipse(ctx, 22, -16, 3.2, 5); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.fillRect(-16, -20.5, 32, 1.6);
  // The ribbon round its middle, with a bow.
  ctx.fillStyle = '#ff8fb1'; ctx.fillRect(-2.5, -22, 5, 12);
  ctx.save(); ctx.translate(0, -21); giftBow('#ff8fb1'); ctx.restore();
  ctx.restore();
};
const yearDialog = document.getElementById('year');
const yearBody = document.getElementById('year-body');
const dayWords = (day) => { const [y, m, d] = day.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('en-AU', { day: 'numeric', month: 'long' }); };
// What the busiest day had in it: "5 paper boats and a bouquet".
const busyWords = (b) => {
  const some = (n, one, many) => (n === 1 ? one : `${n} ${many}`);
  const parts = [
    b.boats && some(b.boats, 'a paper boat', 'paper boats'),
    b.flowers && some(b.flowers, 'a bouquet', 'bouquets'),
    b.dishes && some(b.dishes, 'a dinner', 'dinners'),
  ].filter(Boolean);
  if (!parts.length) return `${b.count} things`;
  const words = parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}` : parts[0];
  return words.charAt(0).toUpperCase() + words.slice(1);
};
const renderYear = (r) => {
  const plus = r.partial ? '+' : '';
  const them = otherName();
  const each = (o, word) => `${esc(me)} ${word} ${o[me] || 0} · ${esc(them)} ${o[them] || 0}`;
  // Every day together so far, and how many of them were this year.
  const end = Math.min(Date.now(), new Date(r.year + 1, 0, 1).getTime());
  const days = Math.floor((end - TOGETHER_SINCE.getTime()) / 864e5);
  const thisYear = Math.floor((end - Math.max(TOGETHER_SINCE.getTime(), new Date(r.year, 0, 1).getTime())) / 864e5);
  const boats = (r.boats[me] || 0) + (r.boats[them] || 0), flowers = (r.flowers[me] || 0) + (r.flowers[them] || 0);
  const tiles = [];
  const tile = (icon, n, label, more) => tiles.push(`<li><span class="icon" aria-hidden="true">${icon}</span><b>${n}</b><span class="what">${label}</span>${more ? `<span class="more">${more}</span>` : ''}</li>`);
  if (days > 0) tile('💞', days, days === 1 ? 'day together' : 'days together', TOGETHER_SINCE.getFullYear() === r.year ? `since ${dayWords(dayString(TOGETHER_SINCE))}` : `${thisYear} of them this year`);
  if (boats) tile('⛵', boats + plus, boats === 1 ? 'paper boat' : 'paper boats', each(r.boats, 'sent'));
  if (flowers) tile('💐', flowers + plus, flowers === 1 ? 'bouquet' : 'bouquets', each(r.flowers, 'gave'));
  if (r.dishes) tile('🍳', r.dishes + plus, r.dishes === 1 ? 'dinner made together' : 'dinners made together', r.dish ? `${esc(recipeOf(r.dish.recipe)?.name || r.dish.name)} ×${r.dish.times}` : '');
  if (r.flower) tile('🌷', esc(flowerOf(r.flower.k).name), 'your flower', `${r.flower.n} picked`);
  if (r.hearts) {
    const n = (r.hearts[me] || 0) + (r.hearts[them] || 0);
    if (n) tile('💕', n, n === 1 ? 'heart' : 'hearts', each(r.hearts, 'sent'));
  }
  if (r.spins) {
    const n = (r.spins[me] || 0) + (r.spins[them] || 0);
    if (n) tile('🍊', n, n === 1 ? 'mandarin spin' : 'mandarin spins', `It picked ${esc(me)} ${r.won[me] || 0} · ${esc(them)} ${r.won[them] || 0}`);
  }
  if (r.paws) tile('🐾', r.paws, r.paws === 1 ? 'time you held paws' : 'times you held paws', 'both reaching out at once');
  if (r.busiest) tile('📅', esc(dayWords(r.busiest.day)), 'your busiest day', busyWords(r.busiest));
  const first = r.first
    ? `<div class="paper" style="--paper:${(PAPER[r.first.from] || PAPER.Ellis)[1]}"><span class="label">Your first paper boat</span><p class="text">${esc(r.first.text)}</p>`
      + `<p class="from">${esc(r.first.from)} · ${esc(dayWords(dayString(new Date(r.first.at))))}</p></div>`
    : '';
  const nothing = tiles.length <= 1 && !first ? '<p class="empty">This year’s only just begun for you two. Here’s to the next one 🥂</p>' : '';
  yearBody.innerHTML = `<ul class="tiles">${tiles.join('')}</ul>${first}${nothing}`;
};
const openYear = async () => {
  if (!paired()) { openPair(); return; }
  if (yearDialog.open) return;
  // On New Year's Day it's the year just gone (the server says for sure).
  const year = homeNow().getFullYear() - (nyDay && !dayAsked ? 1 : 0);
  document.getElementById('year-title').textContent = `${year} together`;
  yearBody.innerHTML = '<p class="empty">Unrolling…</p>';
  openPanel(yearDialog);
  try {
    const r = await api('yearTogether');
    document.getElementById('year-title').textContent = `${r.year} together`;
    renderYear(r);
  } catch {
    yearBody.innerHTML = '<p class="empty">Couldn’t unroll it just now</p>';
  }
};
document.getElementById('year-done').addEventListener('click', () => yearDialog.close());
yearDialog.addEventListener('click', (e) => { if (e.target === yearDialog) yearDialog.close(); });

checkNewYear();
