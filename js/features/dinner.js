// ---------- Dinner: a capsule machine, opened from the Dinner card under the spring ----------
// Leave out what you don't feel like, turn the handle, and open the capsule that drops out: a recipe
// for two. Picking it tells the other phone what's for dinner, the card shows it on both, the
// capybaras cook it in the corner, and once it's made it's counted as made together. `look` is which
// of the corner's dishes it's drawn as; anything over 45 minutes (or left overnight) is `slow`.
const CAPSULE_COLOURS = ['#f7a8c4', '#ffd36e', '#9fd8cb', '#c9b2f5', '#ffb38a'];
const GACHA_TAGS = [['noodles', 'Noodles'], ['rice', 'Rice'], ['soup', 'Soupy'], ['bites', 'Little bites'], ['slow', 'Takes a while']];
const RECIPES = [
  {
    key: 'hotpot', name: 'Easy hotpot', look: 'hotpot', mins: 40, tags: ['soup'],
    need: ['1 L chicken stock or dashi', '2 tbsp miso, or a hotpot soup base', '200 g thinly sliced beef or pork', '1 block soft tofu', 'A handful of shiitake and enoki', 'A few leaves of wombok (Chinese cabbage)', '1 bunch bok choy', 'Sesame sauce or ponzu, for dipping', 'Udon or rice, to finish'],
    steps: ['Warm the stock with the miso or soup base in a wide pot.', 'Cut the tofu into cubes and the cabbage into chunks, and trim the mushrooms.', 'Put the cabbage and mushrooms in first, then the tofu, and simmer for 5 minutes.', 'Swish the meat through the broth until it’s just cooked, dip and eat as you go, adding more as you like.', 'When it’s nearly gone, cook the udon or rice in the last of the broth.'],
  },
  {
    key: 'kimchistew', name: 'Kimchi stew', look: 'hotpot', mins: 30, tags: ['soup'],
    need: ['1½ cups ripe kimchi, plus a splash of its juice', '150 g pork belly, sliced (or a tin of tuna)', '½ onion, sliced', '1 tbsp gochugaru (chilli flakes)', '1 tsp gochujang', '2½ cups water', '½ block tofu', '1 spring onion', 'Rice, to serve'],
    steps: ['Fry the pork in a pot for 3 minutes, until it browns a little.', 'Add the kimchi and onion and fry for 3 minutes more.', 'Stir in the gochugaru, gochujang, kimchi juice and water, and simmer for 15 minutes.', 'Slice the tofu in and simmer 5 minutes more.', 'Top with spring onion and eat with rice.'],
  },
  {
    key: 'misoramen', name: 'Miso ramen', look: 'ramen', mins: 25, tags: ['noodles', 'soup'],
    need: ['2 portions ramen noodles', '3 cups chicken stock', '2 tbsp miso', '1 tbsp soy sauce', '1 tsp sesame oil', '1 clove garlic, grated', '2 eggs', 'Corn, spring onion and nori, to top'],
    steps: ['Boil the eggs for 6½ minutes, cool them in cold water, then peel.', 'Warm the stock with the garlic, then whisk in the miso, soy sauce and sesame oil. Don’t let it boil after the miso goes in.', 'Cook the noodles as the packet says, and drain.', 'Noodles into bowls, broth over, then halved eggs, corn, spring onion and nori.'],
  },
  {
    key: 'udon', name: 'Udon in dashi', look: 'ramen', mins: 15, tags: ['noodles', 'soup'],
    need: ['2 packs frozen udon', '3 cups dashi (or water with 1 tsp dashi powder)', '2 tbsp soy sauce', '1 tbsp mirin', '1 tsp sugar', '1 spring onion', 'Tempura bits or a soft egg, to top'],
    steps: ['Simmer the dashi with the soy sauce, mirin and sugar.', 'Cook the udon in boiling water for a minute, then drain.', 'Udon into bowls, hot broth over, and top with spring onion and whatever you like.'],
  },
  {
    key: 'dumplings', name: 'Pan-fried dumplings', look: 'dumplings', mins: 60, tags: ['bites', 'slow'],
    need: ['250 g pork mince', '2 cups finely chopped cabbage', '1 tsp salt', '2 spring onions, chopped', '1 tbsp soy sauce', '1 tsp sesame oil', '1 tsp grated ginger', 'About 30 round dumpling wrappers', 'Soy sauce, black vinegar and chilli oil, for dipping'],
    steps: ['Mix the cabbage with the salt, leave it 10 minutes, then squeeze out the water.', 'Mix it with the pork, spring onion, soy sauce, sesame oil and ginger.', 'One of you spoons filling onto a wrapper, the other wets the edge, folds it over and pinches little pleats.', 'Fry them flat side down in a little oil until golden underneath, about 2 minutes.', 'Pour in ⅓ cup water, cover, and cook for 6 minutes until the water’s gone.', 'Mix a dipping sauce and eat them hot.'],
  },
  {
    key: 'dumplingsoup', name: 'Dumpling soup', look: 'dumplings', mins: 15, tags: ['soup'],
    need: ['16 frozen dumplings', '3 cups chicken stock', '1 tbsp soy sauce', 'A slice of ginger', '1 tsp sesame oil', 'A couple of bok choy, halved', 'Chilli oil and spring onion, to top'],
    steps: ['Simmer the stock with the ginger and soy sauce for 5 minutes.', 'Add the dumplings and cook them as the packet says, usually about 6 minutes.', 'Add the bok choy for the last minute.', 'Into bowls, with sesame oil, chilli oil and spring onion on top.'],
  },
  {
    key: 'takoyaki', name: 'Takoyaki', look: 'takoyaki', mins: 40, tags: ['bites'],
    need: ['A takoyaki pan', '1 cup plain flour', '2 eggs', '1½ cups dashi', '100 g cooked octopus (or prawns), in small pieces', '2 spring onions, chopped', 'Pickled ginger, chopped', 'Takoyaki sauce, Kewpie mayo, bonito flakes and aonori, to top'],
    steps: ['Whisk the flour, eggs and dashi into a thin batter.', 'Heat the pan, oil every hole well, and fill them right to the top.', 'Drop a piece of octopus, some spring onion and ginger into each.', 'After about 2 minutes, turn each ball with a skewer, tucking the edges in. Keep turning until they’re round and golden.', 'Top with sauce, mayo, bonito flakes and aonori.'],
  },
  {
    key: 'onseneggs', name: 'Onsen eggs on rice', look: 'eggs', mins: 20, tags: ['rice'],
    need: ['2 eggs, at room temperature', '2 bowls of hot rice', '2 tbsp soy sauce', '1 tbsp mirin', '2 tbsp water or dashi', 'Spring onion and furikake, to top'],
    steps: ['Boil 1 litre of water, take it off the heat and add 200 ml cold water.', 'Lower the eggs in, put a lid on and leave them for 13 minutes.', 'Warm the soy sauce, mirin and water together.', 'Crack an egg over each bowl of rice, spoon the sauce over and top with spring onion and furikake.'],
  },
  {
    key: 'soyeggs', name: 'Soy-marinated eggs', look: 'eggs', mins: 15, time: '15 min + overnight', tags: ['bites', 'slow'],
    need: ['4 eggs', '½ cup soy sauce', '½ cup water', '3 tbsp mirin', '1 tbsp sugar'],
    steps: ['Boil the eggs for 6½ minutes, then straight into iced water and peel.', 'Stir the soy sauce, water, mirin and sugar until the sugar’s gone.', 'Put the eggs and the marinade in a zip bag and leave them in the fridge overnight.', 'Halve them and have them on rice or ramen, or just as they are.'],
  },
  {
    key: 'handrolls', name: 'Hand rolls', look: 'sushi', mins: 40, tags: ['rice'],
    need: ['2 cups sushi rice', '3 tbsp rice vinegar', '1 tbsp sugar', '½ tsp salt', '6 sheets nori, cut in half', 'Sashimi salmon or tuna', 'Cucumber and avocado', 'Crab sticks and Kewpie mayo', 'Soy sauce and wasabi'],
    steps: ['Rinse the rice until the water runs clear, then cook it.', 'Stir the vinegar, sugar and salt together, fold it through the warm rice, and let it cool a little.', 'Cut the fillings into thin sticks and set everything out.', 'Each of you makes your own: a thin layer of rice on half a sheet of nori, fillings across it, and roll it into a cone.'],
  },
  {
    key: 'curry', name: 'Japanese curry', look: 'curry', mins: 50, tags: ['rice', 'slow'],
    need: ['300 g chicken thigh', '1 onion', '1 carrot', '2 potatoes', 'Half a box of curry roux (about 4 cubes)', '2½ cups water', 'Rice, to serve'],
    steps: ['Cut everything into bite-sized pieces.', 'Fry the chicken and onion for 5 minutes.', 'Add the carrot, potato and water, and simmer for 20 minutes.', 'Take it off the heat, stir in the roux until it melts, then simmer 5 minutes more until it’s thick.', 'Serve over rice.'],
  },
  {
    key: 'katsucurry', name: 'Katsu curry', look: 'curry', mins: 60, tags: ['rice', 'slow'],
    need: ['2 chicken breasts (or pork loin), flattened a little', 'Plain flour, 1 egg and 1 cup panko', 'Oil, for frying', '1 onion, sliced', '4 cubes curry roux', '2 cups water', 'Rice and shredded cabbage, to serve'],
    steps: ['Soften the onion in a pot, add the water and roux, and simmer until it’s a smooth sauce.', 'Coat the meat in flour, then egg, then panko.', 'Shallow-fry for about 4 minutes a side, until golden and cooked through.', 'Let it rest a minute, then slice.', 'Rice, sauce, katsu on top, and cabbage on the side.'],
  },
  {
    key: 'friedrice', name: 'Egg fried rice', look: 'friedrice', mins: 15, tags: ['rice'],
    need: ['2 cups cold cooked rice (yesterday’s is best)', '3 eggs', '½ cup frozen peas', '2 spring onions', '1 tbsp soy sauce', '1 tsp sesame oil', 'A pinch of white pepper'],
    steps: ['Beat the eggs. Scramble them softly in a hot, oiled wok, then take them out.', 'Fry the rice and peas for 3 minutes, breaking up any clumps.', 'Put the eggs back with the soy sauce, pepper and spring onion, and toss.', 'Finish with the sesame oil.'],
  },
  {
    key: 'kimchirice', name: 'Kimchi fried rice', look: 'friedrice', mins: 15, tags: ['rice'],
    need: ['2 cups cold cooked rice', '1 cup kimchi, chopped, plus 2 tbsp juice', '100 g bacon or spam, diced', '1 tbsp gochujang', '1 tsp sesame oil', '2 eggs', 'Nori and sesame seeds, to top'],
    steps: ['Fry the bacon for 2 minutes, then add the kimchi and fry 3 minutes more.', 'Add the rice, kimchi juice and gochujang, and fry until it’s all red and a little crispy.', 'Stir in the sesame oil.', 'Fry two eggs sunny side up and put one on each plate, with nori and sesame seeds.'],
  },
  {
    key: 'misopumpkin', name: 'Miso butter pumpkin', look: 'pumpkin', mins: 40, tags: ['bites'],
    need: ['¼ Kent pumpkin, in wedges, skin on', '1 tbsp oil', '1 tbsp miso', '1 tbsp butter, soft', '1 tsp honey', 'Sesame seeds and spring onion, to top'],
    steps: ['Heat the oven to 200°C.', 'Toss the wedges in the oil and roast for 30 minutes, turning once.', 'Mix the miso, butter and honey.', 'Brush it over the pumpkin and roast 5 minutes more.', 'Top with sesame seeds and spring onion.'],
  },
  {
    key: 'pumpkinsoup', name: 'Pumpkin soup', look: 'pumpkin', mins: 40, tags: ['soup'],
    need: ['½ butternut pumpkin, peeled and cubed', '1 onion, chopped', '1 clove garlic', '1 tbsp butter', '3 cups chicken or vegetable stock', '½ cup coconut milk or cream', 'Salt and pepper', 'Crusty bread, to serve'],
    steps: ['Soften the onion and garlic in the butter for 5 minutes.', 'Add the pumpkin and stock and simmer for 20 minutes, until it’s soft.', 'Blend it smooth, stir in the coconut milk, and season.', 'Into bowls with a swirl of coconut milk, and bread for dipping.'],
  },
];
const recipeOf = (key) => RECIPES.find((r) => r.key === key) || null;
const capsuleColour = (r) => CAPSULE_COLOURS[RECIPES.indexOf(r) % CAPSULE_COLOURS.length];

// A capsule: a coloured top, a paler see-through bottom, a seam and a shine.
const capsule = (c, x, y, r, col, rot = 0) => {
  c.save(); c.translate(x, y); c.rotate(rot);
  c.fillStyle = col; ellipse(c, 0, 0, r, r); c.fill();
  c.fillStyle = 'rgba(255,252,248,.68)'; c.beginPath(); c.arc(0, 0, r, 0, Math.PI); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(90,70,90,.2)'; c.lineWidth = Math.max(0.4, r * 0.09);
  ellipse(c, 0, 0, r, r); c.stroke();
  c.beginPath(); c.moveTo(-r, 0); c.lineTo(r, 0); c.stroke();
  c.fillStyle = 'rgba(255,255,255,.6)'; ellipse(c, -r * 0.4, -r * 0.48, r * 0.32, r * 0.18, -0.5); c.fill();
  c.restore();
};
// Half a capsule, for when one opens: the coloured top or the white bottom.
const capsuleHalf = (c, r, col, top) => {
  c.beginPath(); c.arc(0, 0, r, top ? Math.PI : 0, top ? TAU : Math.PI); c.closePath();
  c.fillStyle = col; c.fill();
  if (!top) { c.fillStyle = 'rgba(255,252,248,.68)'; c.fill(); }
  c.strokeStyle = 'rgba(90,70,90,.18)'; c.lineWidth = Math.max(0.5, r * 0.12); c.stroke();
};
// The machine itself, about its middle, 32 wide: a glass dome of capsules on a pastel blue stand with
// a handle to turn and a chute for the capsule. `knob` turns the handle; `jiggle` shakes the capsules.
// Piled up from the bottom, drawn back to front.
const DOME_BALLS = [[-3, -25], [-8.5, -18.5], [0, -19], [8.5, -19.5], [-12.5, -11.5], [-4.5, -11], [4, -11.5], [12, -12], [-9, -3.5], [-0.5, -3], [8, -4]];
const machine = (c, knob = 0, jiggle = 0, t = 0) => {
  c.fillStyle = '#8ea8e3'; rrect(c, -16, 2, 32, 26, 6); c.fill();
  c.fillStyle = '#aec3f2'; rrect(c, -16, 0, 32, 25, 6); c.fill();
  c.fillStyle = 'rgba(255,255,255,.3)'; rrect(c, -13, 3, 26, 4, 2); c.fill();
  c.save(); ellipse(c, 0, -12, 16, 16); c.clip();
  c.fillStyle = 'rgba(232,244,255,.95)'; c.fillRect(-17, -29, 34, 34);
  DOME_BALLS.forEach(([x, y], i) => {
    const j = jiggle ? Math.sin(t * 24 + i * 1.9) * jiggle : 0;
    capsule(c, x + j * 0.6, y + j, 4.3, CAPSULE_COLOURS[(i * 2) % CAPSULE_COLOURS.length], (i % 3 - 1) * 0.5 + j * 0.2);
  });
  c.restore();
  c.strokeStyle = 'rgba(160,185,235,.8)'; c.lineWidth = 1.2; ellipse(c, 0, -12, 16, 16); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 1.6; c.lineCap = 'round';
  c.beginPath(); c.arc(0, -12, 12.5, Math.PI * 1.1, Math.PI * 1.4); c.stroke();
  c.fillStyle = '#f7a8c4'; rrect(c, -15, -2, 30, 5, 2.5); c.fill();
  c.fillStyle = '#f7a8c4'; rrect(c, -5, -30.5, 10, 4, 2); c.fill();
  // The handle, turned by `knob`.
  c.save(); c.translate(-6, 12); c.rotate(knob);
  c.fillStyle = '#ffffff'; ellipse(c, 0, 0, 6, 6); c.fill();
  c.fillStyle = '#f7a8c4'; rrect(c, -5.5, -1.6, 11, 3.2, 1.6); c.fill();
  c.restore();
  // The chute, and a heart over the coin slot.
  c.fillStyle = '#6f86c9'; rrect(c, 3, 14, 10, 8, 3.5); c.fill();
  c.fillStyle = '#ff8fb1'; heartPath(c, 8, 9.5, 3.2); c.fill();
};
// The box that opens from the machine: first the machine, then the recipe that came out.
const gachaDialog = document.getElementById('gacha');
const gSpin = document.getElementById('gacha-spin'), gCard = document.getElementById('gacha-card');
const gTags = document.getElementById('gacha-tags'), gBox = document.getElementById('gacha-machine');
const gNote = document.getElementById('gacha-note'), gTurn = document.getElementById('gacha-turn');
const gDish = document.getElementById('gacha-dish'), gBy = document.getElementById('gacha-by');
const gName = document.getElementById('gacha-name'), gMeta = document.getElementById('gacha-meta');
const gNeed = document.getElementById('gacha-need'), gSteps = document.getElementById('gacha-steps');
const gBack = document.getElementById('gacha-back'), gGo = document.getElementById('gacha-go');
const gCardNote = document.getElementById('gacha-card-note');
// What's left out stays left out on this phone.
const gOut = new Set((() => { try { return JSON.parse(saved.get('gachaOut')) || []; } catch { return []; } })());
const inMachine = () => RECIPES.filter((r) => !r.tags.some((tag) => gOut.has(tag)));
// rest → turn (the handle goes round) → drop (a capsule tumbles out) → wait (tap it) → open.
const gTurnFor = 0.9, gDropFor = 0.75, gOpenFor = 0.55;
const gState = { phase: 'rest', start: 0, recipe: null, last: null };
let gLoop = 0, gShown = null;
const madeCount = () => Object.values(gacha.made).filter((m) => m && m.n > 0).length;
const gCount = () => {
  const n = inMachine().length, made = madeCount();
  if (gState.phase === 'wait') { gNote.textContent = 'Tap the capsule'; return; }
  gNote.textContent = !n ? 'Nothing left in the machine' : `${n} ${n === 1 ? 'dish' : 'dishes'} in the machine${made ? ` · ${made} made together` : ''}`;
  gTurn.disabled = !n || (gState.phase !== 'rest' && gState.phase !== 'wait');
};
const renderGachaTags = () => {
  gTags.replaceChildren(...GACHA_TAGS.map(([tag, label]) => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = label; b.dataset.tag = tag;
    b.setAttribute('aria-pressed', String(!gOut.has(tag)));
    return b;
  }));
  gCount();
};
gTags.addEventListener('click', (e) => {
  const b = e.target.closest('button[data-tag]');
  if (!b || gState.phase !== 'rest') return;
  const tag = b.dataset.tag;
  if (gOut.has(tag)) gOut.delete(tag); else gOut.add(tag);
  saved.set('gachaOut', JSON.stringify([...gOut]));
  renderGachaTags();
});
const sizeBox = (canvas, w, h) => {
  const dpr = Math.min(3, devicePixelRatio || 1);
  if (canvas.width !== Math.round(w * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
  const c = canvas.getContext('2d');
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h);
  return c;
};
const easeOut = (u) => 1 - (1 - u) ** 3;
const bounce = (u) => {
  if (u < 0.6) return (u / 0.6) ** 2;
  const k = (u - 0.6) / 0.4;
  return 1 - Math.sin(k * Math.PI) * 0.18 * (1 - k);
};
const drawGachaBox = (t) => {
  const c = sizeBox(gBox, 200, 226), u = t - gState.start, ph = gState.phase;
  c.translate(100, 102); c.scale(2.9, 2.9);
  const k = ph === 'turn' ? Math.min(1, u / gTurnFor) : 0;
  machine(c, ph === 'turn' ? (k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2) * TAU : 0, ph === 'turn' ? 1.3 * Math.sin(k * Math.PI) : 0, t);
  const col = gState.recipe ? capsuleColour(gState.recipe) : CAPSULE_COLOURS[0];
  if (ph === 'drop') {
    const d = Math.min(1, u / gDropFor), b = bounce(d);
    capsule(c, 8 - 8 * d, 18 + 14 * b, 4.4 + 3.4 * easeOut(d), col, -0.3 + d * 1.2);
  } else if (ph === 'wait') {
    capsule(c, 0, 32, 7.8, col, 0.9 + Math.sin(t * 3) * 0.12);
  } else if (ph === 'open') {
    const o = Math.min(1, u / gOpenFor), e = easeOut(o);
    c.globalAlpha = 1 - o;
    c.save(); c.translate(-e * 7, 32 - e * 10); c.rotate(0.9 - e * 0.9); capsuleHalf(c, 7.8, col, true); c.restore();
    c.save(); c.translate(e * 6, 32 + e * 3); c.rotate(0.9 + e * 0.6); capsuleHalf(c, 7.8, col, false); c.restore();
    c.globalAlpha = 1 - o * 0.6;
    c.fillStyle = '#ffd36e';
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU, r = 4 + e * 14;
      c.beginPath();
      const sx = Math.cos(a) * r, sy = 32 + Math.sin(a) * r, s = 1.6 * (1 - o) + 0.6;
      c.moveTo(sx, sy - s * 1.6); c.lineTo(sx + s * 0.5, sy - s * 0.5); c.lineTo(sx + s * 1.6, sy); c.lineTo(sx + s * 0.5, sy + s * 0.5);
      c.lineTo(sx, sy + s * 1.6); c.lineTo(sx - s * 0.5, sy + s * 0.5); c.lineTo(sx - s * 1.6, sy); c.lineTo(sx - s * 0.5, sy - s * 0.5); c.closePath(); c.fill();
    }
    c.globalAlpha = 1;
  }
};
// The dish, drawn the way the corner serves it, on a big plate in front of its capsule's colour.
const drawDishBox = (r, t) => {
  const c = sizeBox(gDish, 132, 132);
  c.translate(66, 66);
  c.globalAlpha = 0.8; c.fillStyle = capsuleColour(r); ellipse(c, 0, 0, 64, 64); c.fill(); c.globalAlpha = 1;
  c.scale(3.4, 3.4);
  c.fillStyle = 'rgba(120,90,80,.12)'; ellipse(c, 0.8, 1.4, 16.5, 16.5); c.fill();
  c.fillStyle = '#ffffff'; ellipse(c, 0, 0, 16.5, 16.5); c.fill();
  c.strokeStyle = 'rgba(160,120,100,.25)'; c.lineWidth = 0.6; ellipse(c, 0, 0, 13.5, 13.5); c.stroke();
  const was = ctx;
  ctx = c;
  try { DISH[r.look].served(t); } finally { ctx = was; }
};
const gachaFrame = () => {
  if (!gachaDialog.open) { gLoop = 0; return; }
  const t = now();
  if (!gSpin.hidden) {
    const u = t - gState.start;
    if (gState.phase === 'turn' && u >= gTurnFor) { gState.phase = 'drop'; gState.start = t; }
    else if (gState.phase === 'drop' && u >= gDropFor) { gState.phase = 'wait'; gState.start = t; gTurn.textContent = 'Open it'; gCount(); gTurn.disabled = false; }
    else if (gState.phase === 'open' && u >= gOpenFor) { showRecipe(gState.recipe); }
    drawGachaBox(t);
  }
  if (!gCard.hidden && gShown) drawDishBox(gShown, t);
  gLoop = requestAnimationFrame(gachaFrame);
};
const runGacha = () => { if (!gLoop && !reduce) gLoop = requestAnimationFrame(gachaFrame); };
const showMachine = () => {
  gState.phase = 'rest'; gState.recipe = null;
  gCard.hidden = true; gSpin.hidden = false; gShown = null;
  gTurn.textContent = 'Turn';
  renderGachaTags();
  drawGachaBox(now());
  gachaDialog.scrollTop = 0;
};
// Turn the handle (or, once a capsule is out, open it).
const turnGacha = () => {
  if (gState.phase === 'wait') { gState.phase = 'open'; gState.start = now(); gTurn.disabled = true; if (reduce) showRecipe(gState.recipe); return; }
  if (gState.phase !== 'rest') return;
  const left = inMachine();
  if (!left.length) return;
  // Never the same one twice in a row, when there's anything else.
  const pool = left.length > 1 ? left.filter((r) => r.key !== gState.last) : left;
  gState.recipe = pool[Math.floor(Math.random() * pool.length)];
  gState.last = gState.recipe.key;
  if (reduce) { showRecipe(gState.recipe); return; }
  gState.phase = 'turn'; gState.start = now();
  gCount();
};
gTurn.addEventListener('click', turnGacha);
gBox.addEventListener('click', turnGacha);
const li = (text) => { const el = document.createElement('li'); el.textContent = text; return el; };
const renderRecipeRow = () => {
  const r = gShown;
  if (!r) return;
  const pick = tonight(gacha.pick), picked = Boolean(pick && pick.recipe === r.key);
  gBy.hidden = !picked;
  gBy.textContent = !picked ? '' : pick.by === me ? 'You picked this' : `${pick.by} picked this`;
  const n = (gacha.made[r.key] && gacha.made[r.key].n) || 0;
  gMeta.textContent = [r.time || `${r.mins} min`, 'serves 2', n ? (n === 1 ? 'made together once' : `made together ${n} times`) : ''].filter(Boolean).join(' · ');
  gBack.textContent = picked ? 'Pick another' : 'Again';
  gGo.textContent = picked ? 'We made it!' : 'Let’s cook this';
};
const showRecipe = (r) => {
  gShown = r;
  gState.phase = 'rest';
  gSpin.hidden = true; gCard.hidden = false;
  gName.textContent = r.name;
  gNeed.replaceChildren(...r.need.map(li));
  gSteps.replaceChildren(...r.steps.map(li));
  gCardNote.textContent = '';
  gGo.disabled = false;
  renderRecipeRow();
  drawDishBox(r, now());
  gachaDialog.scrollTop = 0;
};
gBack.addEventListener('click', showMachine);
gGo.addEventListener('click', async () => {
  const r = gShown;
  if (!r) return;
  const pick = tonight(gacha.pick), made = Boolean(pick && pick.recipe === r.key);
  gGo.disabled = true; gCardNote.textContent = '';
  try {
    const data = await api('gacha', { recipe: r.key, made: made || undefined, until: nextFourAm() });
    takeGacha(data.gacha);
    if (made) {
      gachaDialog.close();
      const t = now();
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * TAU, v = rand(70, 120);
        sparkles.push({ ...viewAt(POT, 0, 0), vx: Math.cos(a) * v, vy: Math.sin(a) * v, age: 0 });
      }
      for (const c of capys) c.happy = 1;
      if (reduce) draw(t);
    } else {
      renderRecipeRow();
    }
  } catch (err) {
    gCardNote.textContent = err.reason === 'offline' ? 'No signal right now. Try again in a bit' : 'That didn’t work. Try again';
  } finally {
    gGo.disabled = false;
  }
});
gachaDialog.addEventListener('click', (e) => { if (e.target === gachaDialog) gachaDialog.close(); });
document.getElementById('gacha-later').addEventListener('click', () => gachaDialog.close());
gachaDialog.addEventListener('close', () => { gState.phase = 'rest'; if (gLoop) cancelAnimationFrame(gLoop); gLoop = 0; });
const openGacha = () => {
  if (gachaDialog.open) return;
  if (!paired()) { openPair(); return; }
  const pick = tonight(gacha.pick), picked = pick && recipeOf(pick.recipe);
  if (picked) showRecipe(picked); else showMachine();
  openPanel(gachaDialog);
  runGacha();
};
// The Dinner card: what's been picked, on both phones; once it's made, that it was, until morning;
// otherwise a way to pick something.
const dinnerBox = document.getElementById('dinner');
let dinnerShown = null;
const renderDinner = () => {
  const pick = tonight(gacha.pick), r = pick && recipeOf(pick.recipe);
  const done = !r && tonight(gacha.done), d = done && recipeOf(done.recipe);
  const by = r ? (pick.by === me ? 'You picked' : `${esc(pick.by)} picked`) : '';
  const html = !paired() ? '' : r
    ? `<article class="card brief dinner"><button type="button" class="strip" data-dinner="pick">
          <i class="dot cap" style="--cap:${capsuleColour(r)}"></i><span class="title">Dinner</span>
          <span class="detail"><b>${esc(r.name)}</b> · ${by}</span><span class="side chev" aria-hidden="true">›</span>
        </button></article>`
    : d
    ? `<article class="card brief dinner"><button type="button" class="strip" data-dinner="done">
          <i class="dot cap" style="--cap:${capsuleColour(d)}"></i><span class="title">Dinner</span>
          <span class="detail">Made <b>${esc(d.name)}</b> tonight<i class="love" aria-label="with love"></i></span><span class="side chev" aria-hidden="true">›</span>
        </button></article>`
    : `<article class="card brief dinner"><div class="strip">
          <i class="dot cap"></i><span class="title">Dinner</span><span class="detail">What are we having?</span>
          <button type="button" class="go" data-dinner="in">Cook in</button>
        </div></article>`;
  if (html === dinnerShown) return;
  dinnerShown = html; dinnerBox.innerHTML = html; dinnerBox.hidden = !html;
};
dinnerBox.addEventListener('click', (e) => { if (e.target.closest('[data-dinner]')) openGacha(); });
// What the server says: the pick, if there is one, and what's been made. While something's picked,
// it's what's in the pot.
takeGacha = (g) => {
  if (!g || typeof g !== 'object') return;
  gacha = {
    pick: g.pick && recipeOf(g.pick.recipe) ? g.pick : null,
    done: g.done && recipeOf(g.done.recipe) ? g.done : null,
    made: g.made && typeof g.made === 'object' ? g.made : {},
  };
  const pick = tonight(gacha.pick), picked = pick && recipeOf(pick.recipe);
  if (picked && DISH[picked.look] && activity !== 'cook') dish = picked.look;
  renderDinner();
  if (gachaDialog.open && !gCard.hidden) renderRecipeRow();
  if (gachaDialog.open && !gSpin.hidden) gCount();
};
