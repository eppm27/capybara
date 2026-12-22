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
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + rand(-0.2, 0.2), v = rand(70, 110);
    sparkles.push({ ...viewAt(prop, 0, 0), vx: Math.cos(a) * v, vy: Math.sin(a) * v, age: 0 });
  }
  for (const c of capys) {
    c.happy = 1;
    c.nextBite = t + 1 + (c === capys[0] ? 0 : 1.5);
  }
  roundEndsAt = t + rand(5, 7);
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
const repLift = (c, t) => 0.5 - 0.5 * Math.cos((t * 0.75 + c.phase * 0.4) * TAU);
