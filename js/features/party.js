// ---------- Special days: Jonny's and Ellis's birthdays, and the anniversary every month ----------
// The spring has bunting along the top, confetti in the air, party hats on both of them, and a
// cake floating on a lily pad with candles showing the age (or the months together, or the years on
// the big one). Tap the cake to blow the candles out. ?day=07-26 previews a date.
const BIRTHDAYS = { Jonny: [6, 26, 2002], Ellis: [9, 27, 2002] };
const dayAsked = new URLSearchParams(location.search).get('day');
const celebration = () => {
  const n = homeNow();
  let m = n.getMonth(), d = n.getDate();
  if (dayAsked && /^\d\d-\d\d$/.test(dayAsked)) { m = Number(dayAsked.slice(0, 2)) - 1; d = Number(dayAsked.slice(3)); }
  const y = n.getFullYear();
  for (const name of ['Jonny', 'Ellis']) {
    const [bm, bd, by] = BIRTHDAYS[name];
    if (bm === m && bd === d) return { kind: 'birthday', who: name, number: y - by };
  }
  // The anniversary comes round every month on the same date (or the last day of a shorter month).
  // Every twelfth one is a whole year, and counts years.
  const months = (y - TOGETHER_DAY.y) * 12 + m - TOGETHER_DAY.m;
  const onTheDay = d === Math.min(TOGETHER_DAY.d, new Date(y, m + 1, 0).getDate());
  if (onTheDay && (months > 0 || dayAsked)) {
    return months > 0 && months % 12 === 0 ? { kind: 'anniversary', number: months / 12 } : { kind: 'anniversary', number: Math.max(1, months), monthly: true };
  }
  return null;
};
let party = celebration();
let confetti = [], nextConfetti = 0, candlesOutUntil = 0, partyGreeted = false;
const CONFETTI_COLOURS = ['#ff8fb1', '#ffd36e', '#9fd8cb', '#c9b2f5', '#ff9f7e', '#ffffff'];
const throwConfetti = (n, x, y) => {
  for (let i = 0; i < n; i++) {
    const burst = x != null, v = burst ? toView({ x, y }) : null;
    confetti.push({
      x: burst ? v.x : rand(40, VW - 40), y: burst ? v.y : rand(-20, 20),
      vx: burst ? rand(-160, 160) : rand(-12, 12), vy: burst ? rand(-220, -60) : rand(40, 80),
      rot: rand(0, TAU), vr: rand(-6, 6), age: 0, life: burst ? rand(2.2, 3.4) : rand(5, 8),
      colour: CONFETTI_COLOURS[Math.floor(rand(0, CONFETTI_COLOURS.length))], w: rand(4, 7), h: rand(2.5, 4), round: Math.random() < 0.25,
    });
  }
  if (confetti.length > 260) confetti.splice(0, confetti.length - 260);
};
const CAKE = onLayout({ x: 332, y: 184, r: 49 });
const cakeSpot = (t) => ({ x: CAKE.x + Math.sin(t * 0.21) * 14, y: CAKE.y + Math.sin(t * 0.33 + 1) * 8 });
const cakeAt = (p, t) => { const c = cakeSpot(t); return Math.hypot(p.x - c.x, p.y - (c.y - 10)) < CAKE.r; };
const blowCandles = (t) => {
  if (t < candlesOutUntil) return;
  candlesOutUntil = t + 7;
  const c = cakeSpot(t);
  throwConfetti(70, c.x, c.y - 30);
  for (const cap of capys) {
    const h = headPoint(cap);
    cap.happy = 1;
    for (let i = 0; i < 4; i++) hearts.push({ ...viewAt(h, rand(-14, 14), -(8)), vx: rand(-12, 12), age: -i * 0.12 });
  }
  if (party.kind === 'birthday') { const b = capyNamed(party.who); b.tagFrom = t; b.tagUntil = t + TAG_SECONDS + 1.5; }
  if (navigator.vibrate) navigator.vibrate([15, 40, 15]);
  if (reduce) draw(t);
};
const updateParty = (t, dt) => {
  if (party && !partyGreeted && t > 1) { partyGreeted = true; throwConfetti(60); }
  if (party && t > nextConfetti && !reduce) { throwConfetti(1); nextConfetti = t + 0.18; }
  for (const f of confetti) {
    f.age += dt;
    f.vy = Math.min(f.vy + 260 * dt, 70);
    f.vx *= 1 - Math.min(1, dt * 1.6);
    f.x += (f.vx + Math.sin(f.age * 2.4 + f.rot) * 16) * dt; f.y += f.vy * dt; f.rot += f.vr * dt;
  }
  confetti = confetti.filter((f) => f.age < f.life && f.y < VH + 20);
};
const drawConfetti = () => {
  for (const f of confetti) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, (f.life - f.age) / 0.6, f.age * 4));
    ctx.translate(f.x, f.y); ctx.rotate(f.rot); ctx.scale(1, 0.35 + 0.65 * Math.abs(Math.cos(f.age * 6 + f.rot)));
    ctx.fillStyle = f.colour;
    if (f.round) { ellipse(ctx, 0, 0, f.w * 0.45, f.w * 0.45); ctx.fill(); } else ctx.fillRect(-f.w / 2, -f.h / 2, f.w, f.h);
    ctx.restore();
  }
};
const drawBunting = (t) => {
  if (!party && !festive) return;
  // A birthday or anniversary gets the bunting to itself, even in December.
  const who = party?.kind === 'birthday' ? capyNamed(party.who).tag : '#ff8fb1';
  const colours = party ? [who, '#fff7e6', '#ffd36e', who, '#9fd8cb'] : LIGHT_COLOURS;
  // Use the same gaps for December's lights. Leave the controls clear.
  let k = 0;
  for (const [a, b] of [[178, 254], [334, 400], [500, 556], [658, 730]]) {
    const x0 = lx(a), x1 = lx(b), n = Math.max(2, Math.round((x1 - x0) / 24));
    const rope = (u) => ({ x: x0 + (x1 - x0) * u, y: 22 + Math.sin(u * Math.PI) * 12 + Math.sin(t * 1.2 + u * 6 + a) * 0.8 });
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let i = 0; i <= 20; i++) { const p = rope(i / 20); if (i) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y); }
    ctx.stroke();
    for (const x of [x0, x1]) { ctx.fillStyle = '#fff7e6'; ellipse(ctx, x, 22, 2.2, 2.2); ctx.fill(); }
    for (let i = 0; i < n; i++, k++) {
      const u = (i + 0.5) / n, p = rope(u), sway = Math.sin(t * 1.8 + k) * 0.08;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(sway);
      ctx.fillStyle = colours[k % colours.length];
      if (!party) {
        ctx.fillStyle = '#608978'; rrect(ctx, -3, -1, 6, 6, 2); ctx.fill();
        ctx.fillStyle = colours[k % colours.length]; ellipse(ctx, 0, 9, 5.6, 6.5); ctx.fill();
        ctx.fillStyle = '#fff9eb'; ellipse(ctx, -1.5, 7, 1.7, 2.2); ctx.fill();
        if (light.glow > .01) {
          ctx.globalAlpha = light.glow * (reduce ? .72 : .68 + Math.sin(t * 2 + k) * .2);
          ctx.drawImage(glowSprite, -21, -12, 42, 42);
        }
      }
      else if (party.kind === 'anniversary' && k % 2) { heartPath(ctx, 0, 9, 6.2); ctx.fill(); }
      else { ctx.beginPath(); ctx.moveTo(-7, 0); ctx.lineTo(7, 0); ctx.lineTo(0, 14); ctx.closePath(); ctx.fill(); }
      ctx.restore();
    }
  }
};
const drawCake = (t) => {
  if (!party) return;
  const { x, y } = cakeSpot(t);
  softShadow(x + 10, y + 12, 44, 38, 0.7);
  ctx.save();
  ctx.translate(x, y);
  waterline(0, 36, 36, t, 1.9);
  const g = ctx.createRadialGradient(-8, -8, 4, 0, 0, 40);
  g.addColorStop(0, '#bfe6a4'); g.addColorStop(1, '#86c470');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 38, 2.2, 2.2 + TAU - 0.56); ctx.closePath(); ctx.fill();
  // The cake, seen from a little above like everything else: a plate, a vanilla tier with icing
  // dripping down its side and a string of sugar pearls, then a strawberry tier with cream drips,
  // whipped cream round its top, strawberries and sprinkles. A birthday ices it in their colour.
  const icing = party.kind === 'birthday' ? capyNamed(party.who).tag : '#ffb7cc';
  const tier = (top, h, rx, ry, side, edge) => {
    const g = ctx.createLinearGradient(-rx, 0, rx, 0);
    g.addColorStop(0, edge); g.addColorStop(0.35, side); g.addColorStop(1, edge);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(0, top + h, rx, ry, 0, 0, Math.PI); ctx.lineTo(-rx, top); ctx.lineTo(rx, top); ctx.closePath(); ctx.fill();
  };
  // Icing over a tier's top, a lip over its front edge, and drips of different lengths.
  const iced = (top, rx, ry, colour, shine, drips) => {
    ctx.fillStyle = colour;
    ctx.beginPath(); ctx.ellipse(0, top + 2.2, rx + 0.4, ry, 0, 0, Math.PI); ctx.lineTo(-rx - 0.4, top); ctx.lineTo(rx + 0.4, top); ctx.closePath(); ctx.fill();
    drips.forEach((len, i) => {
      const a = 0.25 + (i / (drips.length - 1)) * (Math.PI - 0.5), dx = Math.cos(a) * rx, dy = top + 2 + Math.sin(a) * ry;
      rrect(ctx, dx - 2.1, dy - 2, 4.2, len + 2, 2.1); ctx.fill();
    });
    ellipse(ctx, 0, top, rx, ry); ctx.fill();
    ctx.fillStyle = shine; ellipse(ctx, -rx * 0.3, top - ry * 0.3, rx * 0.45, ry * 0.35); ctx.fill();
  };
  ctx.fillStyle = 'rgba(80,40,70,.18)'; ellipse(ctx, 2.5, 17, 29, 8.5); ctx.fill();
  ctx.fillStyle = '#f3eef4'; ellipse(ctx, 0, 15.5, 28, 8.5); ctx.fill();
  ctx.fillStyle = '#ffffff'; ellipse(ctx, 0, 14.5, 26.5, 7.5); ctx.fill();
  tier(-1, 13, 21, 6.5, '#fff1e0', '#f1cfaa');
  iced(-1, 21, 6.5, icing, 'rgba(255,255,255,.35)', [3, 6, 2.5, 5, 3.5, 7, 3]);
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i <= 10; i++) { const a = 0.12 + (i / 10) * (Math.PI - 0.24); ellipse(ctx, Math.cos(a) * 21, 12 + Math.sin(a) * 6.5, 1.5, 1.5); ctx.fill(); }
  tier(-17, 14, 13.5, 4.4, '#ffdce6', '#f3b6c8');
  iced(-17, 13.5, 4.4, '#fffaf4', 'rgba(255,255,255,.6)', [2.5, 5, 3, 4.5, 2]);
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 9; i++) {
    const a = Math.PI + 0.1 + (i / 8) * (Math.PI - 0.2), dx = Math.cos(a) * 11.5, dy = -17 + Math.sin(a) * 3.6;
    ctx.fillStyle = '#efe6e9'; ellipse(ctx, dx + 0.5, dy + 0.8, 2.6, 2.1); ctx.fill();
    ctx.fillStyle = '#ffffff'; ellipse(ctx, dx, dy, 2.6, 2.1); ctx.fill();
  }
  for (const [sx, sy, r, c] of [[-4, -16, 0.4, '#7cc4b4'], [5, -18.2, 1.2, '#ffd36e'], [-7, -18.5, 2, '#c9b2f5'], [8, -15.5, 0.8, '#ff8fb1'], [2, -15, 2.4, '#7cc4b4']]) {
    ctx.fillStyle = c; ctx.save(); ctx.translate(sx, sy); ctx.rotate(r); rrect(ctx, -1.4, -0.5, 2.8, 1, 0.5); ctx.fill(); ctx.restore();
  }
  for (const [sx, sy] of [[-9.5, -14.5], [10, -14.5]]) {
    ctx.fillStyle = '#e8485f';
    ctx.beginPath(); ctx.moveTo(sx - 3, sy - 1.2); ctx.quadraticCurveTo(sx, sy - 3.4, sx + 3, sy - 1.2); ctx.quadraticCurveTo(sx + 2, sy + 3.2, sx, sy + 3.8); ctx.quadraticCurveTo(sx - 2, sy + 3.2, sx - 3, sy - 1.2); ctx.fill();
    ctx.fillStyle = '#ffd36e'; for (const [ox, oy] of [[-1, 0.5], [1, 0.8], [0, 2.2]]) { ellipse(ctx, sx + ox, sy + oy, 0.4, 0.5); ctx.fill(); }
    ctx.fillStyle = '#6dbb5a'; ellipse(ctx, sx, sy - 2.2, 2.2, 1); ctx.fill();
  }
  // On a birthday the age as number candles; on the anniversary a heart-shaped candle. Then their
  // flames (or, just blown out, wisps of smoke).
  const out = t < candlesOutUntil;
  let wicks = [0];
  if (party.kind === 'birthday') {
    const label = String(party.number);
    ctx.font = '700 15px Fredoka, Figtree, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.lineWidth = 3; ctx.strokeStyle = '#ffffff'; ctx.strokeText(label, 0, -20);
    ctx.fillStyle = capyNamed(party.who).tagInk; ctx.fillText(label, 0, -20);
    const w = ctx.measureText(label).width;
    if (label.length > 1) wicks = [-w / 4, w / 4];
  } else {
    ctx.lineWidth = 3; ctx.strokeStyle = '#ffffff'; heartPath(ctx, 0, -22, 10.5); ctx.stroke();
    ctx.fillStyle = '#f2648f'; heartPath(ctx, 0, -22, 10.5); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.55)'; ellipse(ctx, -4, -26.5, 2.2, 1.5, -0.5); ctx.fill();
  }
  for (const wx of wicks) {
    ctx.strokeStyle = '#5a3a26'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(wx, -32); ctx.lineTo(wx, -35); ctx.stroke();
    if (!out) {
      const fl = 1 + Math.sin(t * 17 + wx) * 0.12;
      ctx.fillStyle = 'rgba(255,214,110,.35)'; ellipse(ctx, wx, -40, 6 * fl, 7 * fl); ctx.fill();
      ctx.fillStyle = '#ffb347';
      ctx.beginPath(); ctx.moveTo(wx, -46 * fl + 6); ctx.quadraticCurveTo(wx + 3.6, -38, wx, -35.5); ctx.quadraticCurveTo(wx - 3.6, -38, wx, -46 * fl + 6); ctx.fill();
      ctx.fillStyle = '#fff3c4'; ellipse(ctx, wx, -38, 1.4, 2.4); ctx.fill();
    } else {
      const k = 1 - (candlesOutUntil - t) / 7;
      ctx.strokeStyle = `rgba(255,255,255,${(0.6 * (1 - k)).toFixed(3)})`; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(wx, -36);
      for (let i = 1; i <= 6; i++) ctx.lineTo(wx + Math.sin(t * 3 + i) * 2.5, -36 - i * 4 - k * 8);
      ctx.stroke();
    }
  }
  ctx.restore();
};
