// ---------- Moods: hold your own capybara to pick one; both phones show it ----------
// Each has its own soft colour behind the face, so they can be told apart at a glance.
const MOODS = [['sleepy', '#e9e2ff'], ['happy', '#fff1b8'], ['missing', '#d9efff'], ['hungry', '#ffe2c9'], ['gym', '#d6f5e4'], ['pooping', '#f3e5d3']].map(([key, tint]) => ({ key, tint }));
// Each mood is a little capybara face, drawn in the spring's own style, about 40 across.
const moodFace = (key, tag) => {
  const line = (w, color = '#3e2818') => { ctx.lineWidth = w; ctx.strokeStyle = color; };
  const drop = (x, y, h, color = '#6cc4ec') => {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.moveTo(x, y - h); ctx.quadraticCurveTo(x + h * 0.75, y + h * 0.15, x, y + h * 0.55);
    ctx.quadraticCurveTo(x - h * 0.75, y + h * 0.15, x, y - h); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.7)'; ellipse(ctx, x - h * 0.2, y, h * 0.14, h * 0.22); ctx.fill();
  };
  const outlinedText = (txt, x, y, size, color) => {
    ctx.font = `700 ${size}px Fredoka, Figtree, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.strokeText(txt, x, y);
    ctx.fillStyle = color; ctx.fillText(txt, x, y);
  };
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // Little ears set on the sides, a tall boxy head, and a wide blunt snout: a capybara, not a bear.
  for (const sx of [-1, 1]) {
    ctx.fillStyle = '#8a5a36'; ellipse(ctx, sx * 12.5, -12, 3.4, 2.6, sx * 0.5); ctx.fill();
    ctx.fillStyle = '#f2a7b6'; ellipse(ctx, sx * 12.5, -12, 1.7, 1.2, sx * 0.5); ctx.fill();
  }
  ctx.fillStyle = '#b98252'; rrect(ctx, -13.5, -16.5, 27, 32, 11); ctx.fill();
  ctx.fillStyle = 'rgba(255,232,200,.28)'; ellipse(ctx, -2, -11, 8, 3.6); ctx.fill();
  line(1.4, '#94623a');
  for (const sx of [-1, 0, 1]) { ctx.beginPath(); ctx.moveTo(sx * 2.6, -16); ctx.quadraticCurveTo(sx * 3.4 - 0.6, -19.5, sx * 2 + 1, -20); ctx.stroke(); }
  ctx.fillStyle = '#c99462'; rrect(ctx, -12, -1, 24, 16, 8); ctx.fill();
  ctx.fillStyle = '#5a3a26'; rrect(ctx, -5.5, 0.2, 11, 4.4, 2.2); ctx.fill();
  // Rosy cheeks, brighter when happy or missing someone.
  const blush = key === 'happy' || key === 'pooping' ? 1 : key === 'missing' || key === 'gym' ? 0.8 : 0.5;
  for (const sx of [-1, 1]) { ctx.fillStyle = `rgba(255,120,155,${blush})`; ellipse(ctx, sx * 10.2, -0.5, 3.6, 2.4); ctx.fill(); }
  const EY = -7.5;
  const bigEyes = (r, sparkle) => {
    for (const sx of [-1, 1]) {
      ctx.fillStyle = '#2e1d12'; ellipse(ctx, sx * 6.3, EY, r, r * 1.1); ctx.fill();
      ctx.fillStyle = '#fff'; ellipse(ctx, sx * 6.3 + r * 0.32, EY - r * 0.4, r * 0.38, r * 0.38); ctx.fill();
      ellipse(ctx, sx * 6.3 - r * 0.35, EY + r * 0.45, r * 0.18, r * 0.18); ctx.fill();
      if (sparkle) {
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, rr = i % 2 ? 0.35 : 1.3; ctx.lineTo(sx * 6.3 - 0.6 + Math.cos(a) * rr, EY + 0.6 + Math.sin(a) * rr); }
        ctx.closePath(); ctx.fill();
      }
    }
  };
  if (key === 'sleepy') {
    // Heavy, drooping eyes, a sleepy bubble from the nose, and big z's.
    line(2.6);
    for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sx * 6.3 - 3.8, EY + 0.4); ctx.quadraticCurveTo(sx * 6.3, EY + 4, sx * 6.3 + 3.8, EY + 0.4); ctx.stroke(); }
    line(1.6, 'rgba(62,40,24,.55)');
    for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sx * 6.3 - 3.6, EY - 1.6); ctx.lineTo(sx * 6.3 + 3.6, EY - 1.6); ctx.stroke(); }
    ctx.fillStyle = 'rgba(160,215,245,.75)'; ellipse(ctx, 5.5, 7.5, 4.6, 4.6); ctx.fill();
    line(1, 'rgba(110,170,210,.9)'); ellipse(ctx, 5.5, 7.5, 4.6, 4.6); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.9)'; ellipse(ctx, 4, 6, 1.3, 1.3); ctx.fill();
    ctx.fillStyle = '#7a3b2c'; ellipse(ctx, -2.5, 10.5, 2, 1.4); ctx.fill();
    outlinedText('Z', 14.5, -16, 11, '#8b78d8');
    outlinedText('z', 21, -23, 8, '#a898e6');
  } else if (key === 'happy') {
    // Squeezed-up smiling eyes, a big open grin, and hearts.
    line(2.8);
    for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sx * 6.3 - 3.8, EY + 1.6); ctx.quadraticCurveTo(sx * 6.3, EY - 4, sx * 6.3 + 3.8, EY + 1.6); ctx.stroke(); }
    ctx.fillStyle = '#7a3b2c';
    ctx.beginPath(); ctx.moveTo(-6, 7.2); ctx.quadraticCurveTo(0, 8.4, 6, 7.2); ctx.quadraticCurveTo(5, 15.5, 0, 15.5); ctx.quadraticCurveTo(-5, 15.5, -6, 7.2); ctx.fill();
    ctx.fillStyle = '#f28aa0'; ellipse(ctx, 0, 13.2, 3.4, 2); ctx.fill();
    heartPath(ctx, 16.5, -15, 6); ctx.fillStyle = '#f26e96'; ctx.fill();
    heartPath(ctx, -18, -9, 3.8); ctx.fillStyle = '#f9a0bd'; ctx.fill();
  } else if (key === 'missing') {
    // Big wet eyes with worried brows, tears running down, a wobbly frown.
    bigEyes(3.3, false);
    line(2, '#5e3d26');
    for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sx * 3, EY - 5.6); ctx.lineTo(sx * 9.4, EY - 3.4); ctx.stroke(); }
    for (const sx of [-1, 1]) {
      ctx.fillStyle = 'rgba(108,196,236,.85)'; rrect(ctx, sx * 6.3 - 1.4, EY + 2.6, 2.8, 8.5, 1.4); ctx.fill();
      drop(sx * 6.3, EY + 12.5, 3.2);
    }
    line(2.4);
    ctx.beginPath(); ctx.moveTo(-4.5, 12.5); ctx.quadraticCurveTo(-2.2, 9.6, 0, 11.4); ctx.quadraticCurveTo(2.2, 9.6, 4.5, 12.5); ctx.stroke();
    heartPath(ctx, 17, -15, 5.6); ctx.fillStyle = '#f9a8c0'; ctx.fill();
    line(1.2, '#fff');
    ctx.beginPath(); ctx.moveTo(17, -19.5); ctx.lineTo(15.8, -16.5); ctx.lineTo(18, -15); ctx.lineTo(16.8, -12.5); ctx.stroke();
  } else if (key === 'hungry') {
    // Sparkly eyes, a wide open mouth with drool, and a big mandarin to stare at.
    bigEyes(3.2, true);
    ctx.fillStyle = '#7a3b2c'; ellipse(ctx, 0, 10.8, 4.8, 4.4); ctx.fill();
    ctx.fillStyle = '#f28aa0'; ellipse(ctx, 0, 13, 3, 1.8); ctx.fill();
    drop(5.6, 15.5, 3.4);
    ctx.save(); ctx.translate(16.5, -15.5);
    ctx.fillStyle = '#f5a05a'; ellipse(ctx, 0, 0, 7, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,236,200,.55)'; ellipse(ctx, -2.3, -2.3, 2, 2); ctx.fill();
    ctx.fillStyle = '#5f9a4a'; ellipse(ctx, 0, -6.6, 1.2, 1.2); ctx.fill();
    ctx.fillStyle = '#8fcf72'; ellipse(ctx, 3.2, -6.6, 3.4, 1.7, -0.5); ctx.fill();
    ctx.restore();
  } else if (key === 'gym') {
    // A sweatband, fierce brows over > < eyes, gritted teeth, sweat flying, and a dumbbell.
    ctx.fillStyle = tag; rrect(ctx, -14, -16, 28, 6.4, 3.2); ctx.fill();
    line(1.2, 'rgba(255,255,255,.9)');
    ctx.beginPath(); ctx.moveTo(-12, -12.8); ctx.lineTo(12, -12.8); ctx.stroke();
    line(2.6);
    for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sx * 10, EY - 2.6); ctx.lineTo(sx * 4.6, EY + 0.2); ctx.lineTo(sx * 10, EY + 3); ctx.stroke(); }
    ctx.fillStyle = '#fff'; rrect(ctx, -5.5, 7.4, 11, 5.6, 2.2); ctx.fill();
    line(1, 'rgba(62,40,24,.6)'); rrect(ctx, -5.5, 7.4, 11, 5.6, 2.2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-5.5, 10.2); ctx.lineTo(5.5, 10.2);
    for (const x of [-2.2, 0, 2.2]) { ctx.moveTo(x, 7.4); ctx.lineTo(x, 13); }
    ctx.stroke();
    drop(-17.5, -5, 3.4); drop(-19, 3, 2.4);
    ctx.save(); ctx.translate(16.5, -17); ctx.rotate(-0.5);
    ctx.fillStyle = '#a9a3b3'; rrect(ctx, -6.5, -1.3, 13, 2.6, 1.3); ctx.fill();
    for (const sx of [-1, 1]) {
      ctx.fillStyle = tag; rrect(ctx, sx * 6.5 - 2.6, -4.8, 5.2, 9.6, 2); ctx.fill();
      line(1, 'rgba(80,60,110,.4)'); rrect(ctx, sx * 6.5 - 2.6, -4.8, 5.2, 9.6, 2); ctx.stroke();
    }
    ctx.restore();
  } else if (key === 'pooping') {
    // Eyes squeezed shut, a small "o" of effort, a bead of sweat, and a roll of loo paper.
    line(2.6);
    for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sx * 9.6, EY - 2.2); ctx.lineTo(sx * 4.4, EY); ctx.lineTo(sx * 9.6, EY + 2.2); ctx.stroke(); }
    ctx.fillStyle = '#7a3b2c'; ellipse(ctx, 0, 10.6, 2.6, 3); ctx.fill();
    drop(-16.5, -10, 3);
    ctx.save(); ctx.translate(15.5, -16); ctx.rotate(-0.25);
    ctx.fillStyle = '#fff'; rrect(ctx, -6.5, -4.5, 13, 9, 3.5); ctx.fill();
    ctx.beginPath(); ctx.moveTo(4, 4.5); ctx.lineTo(6.5, 13); ctx.lineTo(1.5, 14); ctx.lineTo(-1, 4.5); ctx.fill();
    line(1.1, 'rgba(120,100,140,.45)');
    rrect(ctx, -6.5, -4.5, 13, 9, 3.5); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-1, 4.5); ctx.lineTo(1.5, 14); ctx.lineTo(6.5, 13); ctx.lineTo(4, 4.5); ctx.stroke();
    ctx.fillStyle = '#ffffff'; ellipse(ctx, 6.5, 0, 2.6, 4.5); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#d9cbb8'; ellipse(ctx, 6.5, 0, 1.1, 2); ctx.fill();
    ctx.restore();
  }
};
// Most moods last half a day; pooping is over in 15 minutes.
const MOOD_MS = 1000 * 60 * 60 * 12;
const moodLasts = (key) => (key === 'pooping' ? 15 * 60e3 : MOOD_MS);
let moods = {};
try { moods = JSON.parse(saved.get('moods') || '{}') || {}; } catch {}
const moodPopAt = {};
// Pooping keeps the mood it covers (`under`), which shows again once pooping is over.
const moodNow = (m) => {
  if (!m) return null;
  if (Date.now() - m.at < moodLasts(m.mood)) return m;
  return m.under && m.under.mood !== 'pooping' && Date.now() - m.under.at < MOOD_MS ? m.under : null;
};
const moodOf = (name) => {
  const m = moodNow(moods[name]);
  return (m && MOODS.find((x) => x.key === m.mood)) || null;
};
const showMood = (name, m) => {
  const before = moodOf(name);
  moods[name] = m;
  const after = moodOf(name);
  if (after && (!before || before.key !== after.key)) moodPopAt[name] = now();
};
const takeMoods = (fresh) => {
  for (const name of ['Jonny', 'Ellis']) {
    // A mood picked here with no signal is newer than what the server has.
    if (name === me && outbox().mood) continue;
    showMood(name, fresh[name] || null);
  }
  saved.set('moods', JSON.stringify(moods));
};
const setMood = (key) => {
  const current = moodOf(me), was = moodNow(moods[me]);
  // Picking the face it already has takes it off.
  const mood = current && current.key === key ? null : key, at = Date.now();
  const under = was && (was.mood === 'pooping' ? was.under : was);
  const back = moodNow(under ? { ...under, under: null } : null);
  // Pooping goes over the mood there was, and taking it off brings that back.
  showMood(me, mood === 'pooping' ? { mood, at, ...(back ? { under: back } : {}) }
    : mood ? { mood, at }
    : was && was.mood === 'pooping' ? back : null);
  saved.set('moods', JSON.stringify(moods));
  const c = capyNamed(me);
  c.happy = 1;
  if (navigator.vibrate) navigator.vibrate(12);
  api('mood', { mood }).catch((err) => { if (err.reason === 'offline') queue('mood', { mood, at }); });
  if (reduce) draw(now());
};
const moodSize = () => clamp(25 * pondPerPx, 26, 46);
const backOut = (u) => 1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2;
// A little thought bubble above their head, with the face in it.
const moodBubble = (c, t) => {
  const m = moodOf(c.name);
  // While the picker is out, it gets the room; the one picked is marked among its choices.
  if (!m || picker) return;
  const h = toView(headPoint(c)), r = moodSize();
  const pop = moodPopAt[c.name] ? backOut(Math.min(1, (t - moodPopAt[c.name]) / 0.35)) : 1;
  const bob = Math.sin(t * 1.6 + c.phase) * 2;
  // Each leans away from the other, so they don't crowd when the two are cuddled up.
  const other = capys.find((o) => o !== c), side = other && toView(other).x > toView(c).x ? -1 : 1;
  const x = clamp(h.x + side * r * 1.35, r + 12, VW - r - 12), y = Math.max(r + 12, h.y - 30 * c.k - r * 0.75 + bob);
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,.9)';
  ctx.globalAlpha = Math.min(1, pop);
  for (const [f, d] of [[0.3, 0.13], [0.62, 0.22]]) {
    ellipse(ctx, h.x + (x - h.x) * f, h.y - 10 * c.k + (y - h.y + 10 * c.k) * f, r * d, r * d); ctx.fill();
  }
  ctx.translate(x, y); ctx.scale(pop, pop);
  ctx.shadowColor = 'rgba(60,40,70,.18)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 2;
  ellipse(ctx, 0, 0, r, r); ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = m.tint; ellipse(ctx, 0, 0, r - 2.5, r - 2.5); ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.scale(r / 22, r / 22);
  moodFace(m.key, c.tag);
  ctx.restore();
};
// The faces to pick from fan out above your capybara (below it, near the top edge).
let picker = null;
const pickerItems = () => MOODS;
const pickerSpots = () => {
  const items = pickerItems(), c = picker.capy, h = toView(headPoint(c));
  if (items.length > 6) {
    // All the way round the head, starting at the top, moved in from the edges to stay in view.
    const r = moodSize() * 1.05, R = (r * 1.16) / Math.sin(Math.PI / items.length);
    const cx = clamp(h.x, R + r + 8, VW - R - r - 8), cy = clamp(h.y, R + r + 8, VH - R - r - 8);
    return items.map((m, i) => {
      const a = -Math.PI / 2 + (i / items.length) * TAU;
      return { item: m, r, x: cx + Math.cos(a) * R, y: cy + Math.sin(a) * R };
    });
  }
  const r = moodSize() * 1.15, R = r * 4;
  const down = h.y - 12 * c.k - R - r < 40;
  return items.map((m, i) => {
    const a = (i - (items.length - 1) / 2) * 0.58;
    return {
      item: m, r,
      x: clamp(h.x + Math.sin(a) * R, r + 10, VW - r - 10),
      y: h.y + (down ? 1 : -1) * (12 * c.k + Math.cos(a) * R),
    };
  });
};
const openPicker = (capy) => {
  picker = { capy, at: now(), until: now() + 8 };
  if (navigator.vibrate) navigator.vibrate(15);
  if (reduce) draw(now());
};
const pickAt = (p) => (picker ? pickerSpots().find((s) => Math.hypot(p.x - s.x, p.y - s.y) < s.r * 1.3) : null);
const drawPicker = (t) => {
  if (!picker) return;
  if (t > picker.until) { picker = null; return; }
  const current = moodOf(me);
  pickerSpots().forEach((s, i) => {
    const u = backOut(Math.min(1, Math.max(0, (t - picker.at - i * 0.05) / 0.3)));
    if (u <= 0) return;
    ctx.save();
    ctx.translate(s.x, s.y); ctx.scale(u, u);
    ctx.shadowColor = 'rgba(60,40,70,.22)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 3;
    ctx.fillStyle = 'rgba(255,255,255,.95)';
    ellipse(ctx, 0, 0, s.r, s.r); ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = s.item.tint; ellipse(ctx, 0, 0, s.r - 2.5, s.r - 2.5); ctx.fill();
    const on = current && current.key === s.item.key;
    if (on) {
      ctx.lineWidth = 3; ctx.strokeStyle = picker.capy.tag;
      ellipse(ctx, 0, 0, s.r - 1.5, s.r - 1.5); ctx.stroke();
    }
    ctx.scale(s.r / 22, s.r / 22);
    moodFace(s.item.key, picker.capy.tag);
    ctx.restore();
  });
};
