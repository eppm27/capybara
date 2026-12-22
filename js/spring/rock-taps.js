// A tap here stays on this phone. Keep the spring clear between discoveries.
const rockTaps = (() => {
  const pressed = new Map();
  const bump = (spot, t) => { if (!reduce) pressed.set(spot, t); };
  // Applied around the object's own origin. The tap area stays on the rock.
  const wobble = (spot, t) => {
    const age = t - pressed.get(spot);
    if (!(age >= 0 && age < .58)) return;
    const u = age / .58, ease = (1 - u) ** 2;
    const tilt = Math.sin(u * Math.PI * 4) * ease;
    const lift = Math.sin(Math.min(1, u * 1.6) * Math.PI) * (1 - u);
    if (spot === SUITCASE) { ctx.translate(0, -16 * lift); ctx.rotate(-.26 * tilt); }
    else if (spot === WARDROBE) { ctx.translate(0, 23); ctx.rotate(.19 * tilt); ctx.translate(0, -23); }
    else { ctx.translate(0, -10 * lift); ctx.rotate(.22 * tilt); }
  };

  let rainbow = -10, heart = -10;
  const lit = [-10, -10];
  const touch = (p, t) => {
    if (Math.hypot(p.x - TUBE.x1, p.y - TUBE.y1) < 43) {
      rainbow = t;
      if (!reduce) addRipple(SPOUT.x, SPOUT.y, .8, t);
    } else {
      const i = LANTERNS.findIndex((l) => Math.hypot(p.x - l.x, p.y - l.y) < 45);
      if (i < 0) return false;
      lit[i] = t;
      if (t - lit[1 - i] < 4) heart = t;
    }
    if (reduce) {
      draw(t);
      setTimeout(() => { if (!document.hidden) draw(now()); }, 4000);
    }
    return true;
  };
  const spray = (age) => {
    const u = reduce ? 1 : Math.min(1, age * 2.3);
    ctx.save();
    ctx.translate(SPOUT.x - 15, SPOUT.y + 30);
    ctx.globalAlpha = reduce ? .95 : Math.min(1, age * 6, 3 - age);
    ctx.lineCap = 'round';
    ['#ff93ac','#ffca85','#fff1a6','#92e3c8','#9ed2ff','#d4b0ff'].forEach((colour, i) => {
      ctx.strokeStyle = colour; ctx.lineWidth = 4.5;
      ctx.beginPath(); ctx.arc(0, 0, 46 - i * 4, Math.PI, Math.PI * (1 + u)); ctx.stroke();
    });
    for (const s of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        const f = (age * 1.2 + i / 6) % 1;
        ctx.fillStyle = i % 2 ? '#fff9db' : '#d1f7ff';
        ellipse(ctx, s * (29 + 29 * f), 4 - 50 * f * (1 - f), 2.8, 3.6); ctx.fill();
      }
    }
    ctx.restore();
  };
  const firefly = (x, y, a) => {
    ctx.globalAlpha = a;
    ctx.drawImage(flySprite, x - 17, y - 17, 34, 34);
    ctx.fillStyle = '#ffface'; ellipse(ctx, x, y, 3, 3); ctx.fill();
  };
  const drawTaps = (t) => {
    if (t - rainbow < (reduce ? 4 : 3)) spray(t - rainbow);
    const together = t - heart;
    if (together >= 4 && lit.every((start) => t - start >= 4)) return;
    ctx.save();
    for (const [i, l] of LANTERNS.entries()) {
      const age = t - lit[i];
      if (age >= 4) continue;
      const a = reduce ? 1 : Math.min(1, 4 - age);
      ctx.globalAlpha = a;
      ctx.drawImage(glowSprite, l.x - 76, l.y - 76, 152, 152);
      if (together < 4) continue;
      for (let j = 0; j < 8; j++) {
        const r = reduce ? 47 : 22 + 34 * Math.min(1, age);
        const theta = j * TAU / 8 + age * .9;
        firefly(l.x + Math.cos(theta) * r, l.y + Math.sin(theta) * r, a);
      }
    }
    if (together < 4) {
      // Each lamp makes one half. Start at the lamps, then settle above the water.
      const u = reduce ? 1 : Math.min(1, together / 1.35), mix = u * u * (3 - 2 * u);
      for (let j = 0; j < 36; j++) {
        const v = TAU * j / 36, l = LANTERNS[j < 18 ? 1 : 0];
        const x = VW / 2 + 93 * Math.sin(v) ** 3;
        const y = 276 - 5.6 * (13 * Math.cos(v) - 5 * Math.cos(2*v) - 2 * Math.cos(3*v) - Math.cos(4*v));
        const flicker = reduce ? 1 : (.84 + .16 * Math.sin(j + t * 6)) * Math.min(1, 4 - together);
        firefly(l.x + (x - l.x) * mix, l.y + (y - l.y) * mix - 65 * Math.sin(u * Math.PI), flicker);
      }
    }
    ctx.restore();
  };
  return { bump, wobble, touch, draw: drawTaps };
})();
