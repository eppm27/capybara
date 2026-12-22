// ---------- The corners: nap, cook, gym and games ----------
const setActivity = (next, t) => {
  activity = activity === next ? null : next;
  pair = null;
  // Each time they start cooking, it's the next dish, unless the capsule machine has picked one.
  if (activity === 'cook') {
    const pick = tonight(gacha.pick), picked = pick && RECIPES.find((r) => r.key === pick.recipe);
    dish = picked && DISH[picked.look] ? picked.look : DISHES[(DISHES.indexOf(dish) + 1) % DISHES.length];
    saved.set('dish', dish);
  }
  for (const c of capys) c.goal = null;
  // Lifting needs a clear head, so any tower tumbles into the water.
  if (activity === 'gym') for (const c of capys) if (c.stack.length) topple(c, t);
  lastTouch = t;
  // A sparkle from the corner that was tapped, so it's clear something happened.
  const { prop } = CORNERS[next];
  for (let i = 0; !reduce && i < 8; i++) {
    const a = (i / 8) * TAU + rand(-0.2, 0.2), v = rand(70, 110);
    sparkles.push({ ...viewAt(prop, 0, 0), vx: Math.cos(a) * v, vy: Math.sin(a) * v, age: 0 });
  }
  for (const c of capys) {
    c.happy = 1;
    c.snug = false;
    c.biteAt = null;
    c.nextBite = t + 1 + (c === capys[0] ? 0 : 1.5);
  }
  roundEndsAt = t + rand(5, 7);
  if (reduce) cornerPlay.pose(t);
};
const cornerAt = (p) => Object.keys(CORNERS).find((k) => {
  const { prop, hit } = CORNERS[k];
  return Math.hypot(p.x - prop.x, p.y - prop.y) < hit;
});

// Where the two settle: idle and napping they cuddle in a V facing down the screen; cooking
// and at the gym they sit side by side, both facing their corner.
const makePair = (t = now()) => {
  const [a, b] = capys;
  let x, y, face, gap, tilt;
  if (activity && activity !== 'nap') {
    const { at, prop } = CORNERS[activity];
    x = at.x; y = at.y; face = Math.atan2(prop.y - at.y, prop.x - at.x); gap = SIDE_GAP; tilt = 0;
  } else {
    const at = activity === 'nap' ? CORNERS.nap.at : null;
    x = at ? at.x : clamp((a.x + b.x) / 2, BOUNDS.x0 + 80, BOUNDS.x1 - 80);
    y = at ? at.y : clamp((a.y + b.y) / 2, BOUNDS.y0 + 40, BOUNDS.y1 - 40);
    face = Math.PI / 2; gap = CUDDLE_GAP; tilt = CUDDLE_TILT;
    // Leave space for their backs as well as their noses. A pad can be a
    // long way from the midpoint and still push one swimmer out of the V.
    if (!at) {
      const pads = floaters(t), shape = [];
      const left = a.x <= b.x ? a : b;
      for (const c of capys) {
        const side = c === left ? -1 : 1;
        const angle = face + side * tilt;
        for (const [along, radius] of BODY) shape.push({
          x: side * gap / 2 + along * c.k * Math.cos(angle),
          y: along * c.k * Math.sin(angle), r: radius * c.k + 18,
        });
      }
      const fits = (cx, cy) => shape.every(p => clearOf(pads, cx + p.x, cy + p.y, p.r));
      if (!fits(x, y)) {
        let nearest = Infinity;
        const origin = { x, y };
        for (let cy = BOUNDS.y0 + 40; cy <= BOUNDS.y1 - 40; cy += 16) {
          for (let cx = BOUNDS.x0 + 80; cx <= BOUNDS.x1 - 80; cx += 16) {
            const d = (cx - origin.x) ** 2 + (cy - origin.y) ** 2;
            if (d < nearest && fits(cx, cy)) { nearest = d; x = cx; y = cy; }
          }
        }
      }
    }
  }
  // "Left" is the one on the left as they face their way.
  const across = { x: Math.cos(face - Math.PI / 2), y: Math.sin(face - Math.PI / 2) };
  const along = (c) => c.x * across.x + c.y * across.y;
  return { x, y, face, gap, tilt, across, left: along(a) <= along(b) ? a : b, heartAt: 0 };
};
const pairSpot = (c) => {
  const side = c === pair.left ? -1 : 1;
  return { x: pair.x + pair.across.x * side * pair.gap / 2, y: pair.y + pair.across.y * side * pair.gap / 2, face: pair.face + side * pair.tilt };
};
// A bite at the cooking tray: leans in and back over 0.7 seconds.
const biteLean = (c, t) => {
  const p = (t - (c.biteAt || -9)) / 0.7;
  return p >= 0 && p < 1 ? Math.sin(p * Math.PI) : 0;
};
// The tray floats just in front of the two of them, across from their noses.
const trayFrom = (p) => ({ x: p.x + Math.cos(p.face) * 110, y: p.y + Math.sin(p.face) * 110, face: p.face });
// Playing a game they both lean into the same turns, -1 to 1.
const gameLean = (t) => Math.sin(t * 1.15) * 0.7 + Math.sin(t * 2.9) * 0.3;
// Where a capybara's controller is held: in front of its nose.
const CONTROLLER_REACH = 54;
// One rep of a lift: 0 resting, 1 at the top. Each has their own rhythm.
const repLift = (c, t) => {
  const solo = .5 - .5 * Math.cos((t * .75 + c.phase * .4) * TAU);
  const age = cornerPlay.age(t);
  if (age < 0) return solo;
  // Ease into three lifts in time, then let them drift back to their own pace.
  const sync = clamp(Math.min(age, 3.6 - age) * 3, 0, 1);
  return solo + (.5 - .5 * Math.cos(age * TAU / 1.2) - solo) * sync;
};

// A little extra once both have arrived. Tap a back to do it again. Keeping
// the timing on the pair also cancels it when they leave or change corners.
const cornerPlay = (() => {
  const lengths = { nap: 5, cook: 3, gym: 3.6, game: 3 };
  let dream = 0;
  const ready = () => activity && pair && capys.every(c => c.snug);
  const age = t => {
    if (!activity || pair?.moment == null) return -1;
    const a = t - pair.moment;
    if (a < 0 || a >= lengths[activity]) return -1;
    return reduce ? { nap: 2, cook: .57, gym: 3, game: 1.6 }[activity] : a;
  };
  const begin = (t, first = pair.left) => {
    pair.moment = t;
    pair.nextMoment = t + 18 + rand(0, 8);
    if (activity === 'nap') pair.dream = dream++ % 3;
    if (activity === 'game') roundEndsAt = t + 7;
    for (const c of capys) {
      c.happy = 1;
      if (activity === 'cook') {
        c.biteAt = t + .45 + (c === first ? 0 : 1.2);
        c.nextBite = t + (c === first ? 3.7 : 5);
      }
    }
    if (reduce) {
      const scenePair = pair;
      setTimeout(() => {
        if (pair !== scenePair || pair.moment !== t) return;
        pair.moment = null;
        if (!document.hidden) draw(now());
      }, lengths[activity] * 1000);
    }
  };
  const tick = t => {
    if (!ready()) return;
    if (pair.nextMoment == null) pair.nextMoment = t + 1.5;
    if (t >= pair.nextMoment && !hold && !picker) begin(t);
  };
  const tap = (c, t) => {
    if (!ready()) return false;
    if (reduce || pair.moment == null || t - pair.moment > .5) begin(t, c);
    return true;
  };
  // The still spring has no frame loop to take them to the corner or lay out a tray.
  const pose = t => {
    tray = 0;
    if (!activity) return;
    pair = makePair(t);
    for (const c of capys) {
      const spot = pairSpot(c);
      Object.assign(c, { x: spot.x, y: spot.y, a: spot.face, snug: true, eyeOpen: null });
    }
    if (activity === 'cook') { trayAt = trayFrom(pair); tray = 1; }
    begin(t);
  };
  const dreamCloud = a => {
    ctx.translate(pair.x, pair.y - 144 - 6 * Math.sin(a * 1.2));
    // Two trails of bubbles lead to one shared dream.
    for (const side of [-1, 1]) {
      ctx.fillStyle = '#fff9f3';
      ellipse(ctx, side * 34, 47, 4, 4); ctx.fill();
      ellipse(ctx, side * 24, 33, 7, 7); ctx.fill();
    }
    ctx.shadowColor = '#67528042'; ctx.shadowBlur = 5;
    ctx.fillStyle = '#fffaf6';
    ctx.beginPath();
    for (const [x,y,r] of [[-25,2,21],[-8,-9,22],[13,-6,20],[28,4,18],[3,6,21]]) {
      ctx.moveTo(x+r,y); ctx.arc(x,y,r,0,TAU);
    }
    ctx.fill(); ctx.shadowBlur = 0;
    if (pair.dream === 0) {
      moon(-6, -1, 18, '#ffbc59', '#fffaf6');
      paperStar(10, -6, 10, '#b59aea');
    } else if (pair.dream === 1) {
      ctx.scale(.85, .85); mandarinBody();
    } else {
      for (const side of [-1, 1]) {
        ctx.fillStyle = side < 0 ? '#b398e9' : '#ff8faa';
        heartPath(ctx, side * 12, 4, 20); ctx.fill();
      }
    }
  };
  const shareBites = t => {
    if (!trayAt) return;
    for (const c of capys) {
      const u = reduce ? .38 : (t - c.biteAt + .45) / .85;
      if (u < 0 || u > 1) continue;
      const side = c === pair.left ? -1 : 1;
      const x = trayAt.x + pair.across.x * side * 17, y = trayAt.y + pair.across.y * side * 17;
      const reach = (40 + biteLean(c, t) * 13) * c.k;
      const bx = x + u * (c.x + Math.cos(c.a) * reach - x);
      const by = y + u * (c.y + Math.sin(c.a) * reach - y) - Math.sin(Math.PI * u) * (reduce ? 8 : 24);
      ctx.save(); ctx.translate(bx, by); ctx.rotate(side * (u - .5));
      const s = Math.sin(Math.PI * u) ** .5;
      ctx.scale(s, s);
      ctx.fillStyle = '#fff8ed'; heartPath(ctx, 0, 3, 18); ctx.fill();
      ctx.fillStyle = '#fa7b87'; heartPath(ctx, 0, 2, 13); ctx.fill();
      ctx.restore();
    }
  };
  const teamWin = a => {
    // Two halves of a pixel heart slide together above the controllers.
    const join = Math.min(1, a / .85);
    ctx.translate(pair.x + 53, pair.y - 171 - 12 * join);
    const rows = ['01100110','11111111','11111111','01111110','00111100','00011000'];
    rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        if (row[x] !== '1') continue;
        const side = x < 4 ? -1 : 1;
        const px = (x-4)*8 + side * 55 * (1-join)**2, py = (y-3)*8;
        ctx.fillStyle = '#824e76'; ctx.fillRect(px, py+4, 8, 8);
        ctx.fillStyle = y === 1 && (x === 1 || x === 5) ? '#fff6ea' : side < 0 ? '#c5a5ff' : '#ff86ad';
        ctx.fillRect(px, py, 8, 8);
      }
    });
    if (join === 1) for (const side of [-1,1]) paperStar(side*48, -5, 10 + Math.sin(6*a)*3, '#ffdf77');
  };
  const drawMoment = t => {
    const a = age(t);
    if (a < 0 || !ready()) return;
    ctx.save();
    if (!reduce) ctx.globalAlpha = Math.min(1, a * 3, (lengths[activity] - a) * 3);
    if (activity === 'nap') dreamCloud(a);
    if (activity === 'cook') shareBites(t);
    if (activity === 'game') teamWin(a);
    if (activity === 'gym') {
      const lift = Math.sin(Math.PI * a / 1.2) ** 4;
      // Centre the cheer in the gap beyond their noses, even on a wider pond.
      ctx.translate(pair.x + 99 * Math.cos(pair.face), pair.y + 99 * Math.sin(pair.face));
      for (const side of [-1,1]) paperStar(side * 25, -4, 13 * lift, '#fff2a8');
      ctx.fillStyle = '#ff88a9'; heartPath(ctx, 0, 2, 21 * lift); ctx.fill();
    }
    ctx.restore();
  };
  return { tick, age, pose, tap, draw: drawMoment };
})();
