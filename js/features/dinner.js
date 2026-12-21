// The capsule machine's pick and what's been made together (see the machine, further down).
let gacha = { pick: null, done: null, made: {}, got: [] };
// Lunch or dinner, what's picked (or what was made) is over at 4am where it was picked.
const tonight = (o) => (o && (!o.until || o.until > Date.now()) ? o : null);
const nextFourAm = () => {
  const d = new Date();
  d.setHours(4, 0, 0, 0);
  if (d.getTime() <= Date.now()) d.setDate(d.getDate() + 1);
  return d.getTime();
};

// ---------- Dinner: a capsule machine, opened from the Dinner card under the spring ----------
// Pick what you feel like, turn the handle, and open the capsule that drops out: a recipe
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
    key: 'beefpho', name: 'Beef pho', look: 'pho', mins: 45, tags: ['noodles', 'soup'],
    need: ['1.5 L beef stock', '1 onion, halved', 'A thumb of ginger, halved', '2 star anise, 1 cinnamon stick and 3 cloves', '2 tbsp fish sauce', '1 tsp sugar', '200 g dried flat rice noodles', '150 g beef sirloin or eye fillet', '2 big handfuls bean sprouts', 'Thai basil, mint, lime and sliced chilli', 'Hoisin and sriracha, to serve'],
    steps: ['Pop the beef in the freezer for 20 minutes so it slices thinly.', 'Char the onion and ginger cut side down in a dry pot until blackened, about 5 minutes.', 'Toast the star anise, cinnamon and cloves for a minute, then add the stock and simmer for 25 minutes.', 'Meanwhile soak or cook the noodles as the packet says, and slice the beef as thin as you can.', 'Strain the broth and season with the fish sauce and sugar. Keep it at a rolling boil.', 'Noodles into bowls, raw beef on top, then ladle the boiling broth over: it cooks the beef.', 'Pile on the bean sprouts (they soften a little in the hot broth), then the herbs, lime and chilli, with hoisin and sriracha on the side.'],
  },
  {
    key: 'coldnoodles', name: 'Korean cold noodles', look: 'cold', mins: 30, tags: ['noodles', 'soup'],
    need: ['2 portions naengmyeon (buckwheat) noodles, with their broth packets', '200 g beef brisket or scotch fillet, thinly sliced', '1 tbsp soy sauce', '1 tsp sugar', '1 clove garlic, grated', '2 eggs', '½ Lebanese cucumber', '¼ nashi (Korean) pear', '1 tbsp rice vinegar', 'Korean mustard (in the packet, or a tube)', 'Toasted sesame seeds and a few ice cubes'],
    steps: ['Put the broth packets in the freezer while you cook, so they’re icy.', 'Boil the eggs for 9 minutes, cool them in cold water, peel and halve.', 'Fry the beef with the soy sauce, sugar and garlic for 3 to 4 minutes, then let it cool.', 'Cut the cucumber and pear into thin matchsticks.', 'Cook the noodles as the packet says (often under a minute), then rinse hard under cold water and squeeze dry.', 'Twist the noodles into bowls, pour the icy broth over with the vinegar and add the ice.', 'Top with the beef, cucumber, pear, half an egg and sesame. Add mustard and more vinegar to taste, and snip the noodles with scissors to eat.'],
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
    key: 'chickenrice', name: 'Hainanese chicken rice', look: 'chickenrice', mins: 60, tags: ['rice', 'slow'],
    need: ['4 chicken thighs, bone in and skin on', 'A thumb of ginger, sliced, plus 2 tbsp grated', '4 spring onions', '4 cloves garlic', '1½ cups jasmine rice', '2 pandan leaves, knotted (if you can find them)', '1 tsp sesame oil', '1 Lebanese cucumber and some coriander', '3 red chillies and 1 lime, for the chilli sauce', 'Kecap manis (sweet soy), to serve'],
    steps: ['Rub the chicken with salt. Boil a pot of water with the sliced ginger and 2 spring onions, add the chicken, then turn it right down, cover and poach very gently for 25 minutes.', 'Lift the chicken into iced water for 5 minutes so the skin goes silky, then rub it with the sesame oil. Keep the stock.', 'Fry 2 cloves of garlic, chopped, and a little grated ginger in a spoon of oil, add the rinsed rice and stir for a minute.', 'Cook the rice with 2 cups of the stock, the pandan and a pinch of salt.', 'Chilli sauce: blend the chillies, 2 cloves of garlic, a little grated ginger, the lime juice, a spoon of stock and a pinch of sugar.', 'Ginger sauce: mix the rest of the grated ginger with the other 2 spring onions, chopped, and a pinch of salt, then pour 2 tbsp hot oil over.', 'Slice the chicken onto the rice with cucumber and coriander, the sauces and sweet soy on the side, and a little bowl of the hot stock.'],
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
  {
    key: 'quesadilla', name: 'Kangaroo quesadillas', look: 'quesadilla', mins: 25, tags: [],
    need: ['400 g kangaroo mince', '1 onion, diced', '1 red capsicum, diced', '1 tsp ground cumin', '1 tsp smoked paprika', '½ tsp chilli flakes, if you like', '1 tin black beans, drained', '4 large tortillas', '1½ cups grated cheese', 'Sour cream, salsa and avocado, to serve'],
    steps: ['Fry the onion and capsicum in a little oil for 3 minutes.', 'Add the mince and break it up as it browns, about 5 minutes. Kangaroo is very lean, so don’t cook it longer or it dries out.', 'Stir in the cumin, paprika, chilli, beans and a splash of water, season with salt, and cook 2 minutes more.', 'Lay a tortilla in a dry pan. Cheese on one half, then the filling, then a little more cheese, and fold it over.', 'Cook 2 to 3 minutes a side, until it’s golden and the cheese has melted.', 'Cut into wedges and eat with sour cream, salsa and avocado.'],
  },
  {
    key: 'chickenpizza', name: 'Chicken-crust pepperoni pizza', look: 'pizza', mins: 45, tags: [],
    need: ['500 g chicken mince', '1 egg', '½ cup grated parmesan', '1 tsp dried oregano', '½ tsp garlic powder', 'Salt and pepper', '⅓ cup pizza sauce', '1 cup grated mozzarella', '60 g beef pepperoni, sliced', 'Basil or chilli flakes, to top'],
    steps: ['Heat the oven to 220°C and line a tray with baking paper.', 'Mix the mince, egg, parmesan, oregano, garlic powder, salt and pepper.', 'Press it out thin and even on the tray, about 5 mm thick. Wet hands help.', 'Bake the base for 15 to 20 minutes, until it’s golden and firm, and pour off any juices.', 'Spread on the sauce, then the mozzarella and pepperoni, and bake 8 to 10 minutes more, until it bubbles.', 'Let it sit 2 minutes, then slice, and top with basil or chilli flakes.'],
  },
];
// Recipes you've added yourselves (see js/features/recipes.js) join the machine's own. They're kept on
// the phone too, so the machine has them with no signal.
const takeCustom = (list) => {
  const clean = (Array.isArray(list) ? list : []).filter((r) => r && typeof r.key === 'string' && typeof r.name === 'string' && DISH[r.look]
    && Array.isArray(r.need) && Array.isArray(r.steps) && Number.isFinite(r.mins))
    .map((r) => ({ key: r.key, name: r.name, look: r.look, mins: r.mins, tags: Array.isArray(r.tags) ? r.tags : [], need: r.need, steps: r.steps,
      serves: r.serves || null, source: r.source || null, by: r.by || null, at: r.at || 0, custom: true }));
  for (let i = RECIPES.length - 1; i >= 0; i--) if (RECIPES[i].custom) RECIPES.splice(i, 1);
  RECIPES.push(...clean);
  saved.set('recipes', JSON.stringify(clean));
};
try { takeCustom(JSON.parse(saved.get('recipes') || '[]')); } catch {}
const recipeOf = (key) => RECIPES.find((r) => r.key === key) || null;
// By key, since an added recipe is a fresh copy each time the server sends them (and one just taken out
// keeps the first colour).
const capsuleColour = (r) => CAPSULE_COLOURS[Math.max(0, RECIPES.findIndex((x) => x.key === r.key)) % CAPSULE_COLOURS.length];

// A capsule: a coloured top, a paler see-through bottom, a seam and a shine.
const capsule = (c, x, y, r, col, rot = 0) => {
  c.save(); c.translate(x, y); c.rotate(rot);
  c.fillStyle = col; ellipse(c, 0, 0, r, r); c.fill();
  c.fillStyle = 'rgba(255,252,248,.62)'; c.beginPath(); c.arc(0, 0, r, 0, Math.PI); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(90,60,80,.22)'; c.lineWidth = Math.max(0.4, r * 0.08);
  ellipse(c, 0, 0, r, r); c.stroke();
  c.beginPath(); c.moveTo(-r, 0); c.lineTo(r, 0); c.stroke();
  c.fillStyle = 'rgba(255,255,255,.75)'; ellipse(c, -r * 0.38, -r * 0.5, r * 0.3, r * 0.16, -0.5); c.fill();
  c.restore();
};
// Half a capsule, for when one opens: the coloured top or the paler bottom.
const capsuleHalf = (c, r, col, top) => {
  c.beginPath(); c.arc(0, 0, r, top ? Math.PI : 0, top ? TAU : Math.PI); c.closePath();
  c.fillStyle = col; c.fill();
  if (!top) { c.fillStyle = 'rgba(255,252,248,.62)'; c.fill(); }
  c.strokeStyle = 'rgba(90,60,80,.2)'; c.lineWidth = Math.max(0.5, r * 0.1); c.stroke();
};
// The machine, in its own units (about 44 wide and 72 tall, the dome's middle 16 above the origin): a
// glass dome of capsules on a pink stand, a big knob to turn and a chute the capsule rolls out of.
// `knob` turns the knob; `jiggle` shakes the capsules. Piled from the top row down, so the lower
// ones sit in front.
const DOME_BALLS = [[-3.5, -28], [4.5, -27.5], [-9, -20.5], [0, -21], [9, -20], [-12.5, -12.5], [-4, -13], [4.5, -12.5], [13, -12], [-9.5, -4.5], [-0.5, -4], [8.5, -4.5]];
const CHUTE = { x: 7, y: 18 };
const machine = (c, knob = 0, jiggle = 0, t = 0, swirl = 0) => {
  // A soft shadow, and little feet.
  c.fillStyle = 'rgba(30,15,30,.22)'; ellipse(c, 0, 33.5, 21, 2.6); c.fill();
  c.fillStyle = '#e48aad'; rrect(c, -16, 29, 6, 4, 2); c.fill(); rrect(c, 10, 29, 6, 4, 2); c.fill();
  // The stand: pink, a shade deeper at the bottom, with a shine along the top.
  c.fillStyle = '#ec97b8'; rrect(c, -19, 3, 38, 28, 8); c.fill();
  c.fillStyle = '#f6b3cb'; rrect(c, -19, 3, 38, 25, 8); c.fill();
  c.fillStyle = 'rgba(255,255,255,.35)'; rrect(c, -15, 5, 30, 2.4, 1.2); c.fill();
  // Its cream front, with the knob, the chute and a heart over the coin slot.
  c.fillStyle = '#fff6f1'; rrect(c, -14.5, 8.5, 29, 18, 6); c.fill();
  c.save(); c.translate(-5.5, 17.5);
  c.fillStyle = 'rgba(160,80,110,.22)'; ellipse(c, 0, 0.9, 5.6, 5.6); c.fill();
  c.fillStyle = '#ffffff'; ellipse(c, 0, 0, 5.6, 5.6); c.fill();
  c.strokeStyle = '#f3c1d3'; c.lineWidth = 0.8; ellipse(c, 0, 0, 5.6, 5.6); c.stroke();
  c.rotate(knob);
  c.fillStyle = '#ec97b8'; rrect(c, -4.4, -1.4, 8.8, 2.8, 1.4); c.fill();
  c.fillStyle = '#fff6f1'; ellipse(c, 0, 0, 1.2, 1.2); c.fill();
  c.restore();
  c.fillStyle = '#5e3f58'; rrect(c, CHUTE.x - 4.5, 15, 9, 8, 3.2); c.fill();
  c.fillStyle = 'rgba(255,255,255,.18)'; rrect(c, CHUTE.x - 3.5, 15.6, 7, 2, 1); c.fill();
  c.fillStyle = '#ff8fb1'; heartPath(c, CHUTE.x, 11.6, 2.3); c.fill();
  // The collar the dome sits in.
  c.fillStyle = '#ec97b8'; rrect(c, -17, -1.5, 34, 6, 3); c.fill();
  c.fillStyle = 'rgba(255,255,255,.3)'; rrect(c, -14, -0.8, 28, 1.6, 0.8); c.fill();
  // The glass dome and what's inside it.
  c.save(); ellipse(c, 0, -16, 18, 18); c.clip();
  c.fillStyle = 'rgba(232,242,255,.94)'; c.fillRect(-19, -35, 38, 36);
  // Turning, they tumble round the dome (some one way, some the other), squeezed in towards the
  // middle, and land back where they were once the turn is done.
  const e = swirl < 0.5 ? 2 * swirl * swirl : 1 - (-2 * swirl + 2) ** 2 / 2, squeeze = 1 - 0.3 * Math.sin(swirl * Math.PI);
  DOME_BALLS.forEach(([x, y], i) => {
    const j = jiggle ? Math.sin(t * 24 + i * 1.9) * jiggle : 0;
    const a = e * TAU * (i % 3 ? 1 : -1), dy = y + 16;
    const bx = (x * Math.cos(a) - dy * Math.sin(a)) * squeeze, by = (x * Math.sin(a) + dy * Math.cos(a)) * squeeze - 16;
    capsule(c, bx + j * 0.6, by + j, 5, CAPSULE_COLOURS[(i * 3) % CAPSULE_COLOURS.length], (i % 3 - 1) * 0.55 + j * 0.2 + a);
  });
  c.restore();
  c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 1.4; ellipse(c, 0, -16, 18, 18); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 2; c.lineCap = 'round';
  c.beginPath(); c.arc(0, -16, 14, Math.PI * 1.08, Math.PI * 1.38); c.stroke();
  c.fillStyle = 'rgba(255,255,255,.7)'; ellipse(c, 9.5, -26, 1.4, 1.4); c.fill();
  // A little cap on top.
  c.fillStyle = '#ec97b8'; rrect(c, -5.5, -36.5, 11, 4.5, 2.2); c.fill();
  c.fillStyle = '#f6b3cb'; ellipse(c, 0, -37, 2.6, 1.8); c.fill();
};
// The box that opens from the machine: first the machine, then the recipe that came out.
const gachaDialog = document.getElementById('gacha');
const gSpin = document.getElementById('gacha-spin'), gCard = document.getElementById('gacha-card');
const gTags = document.getElementById('gacha-tags'), gBox = document.getElementById('gacha-machine');
const gNote = document.getElementById('gacha-note');
const gDish = document.getElementById('gacha-dish'), gBy = document.getElementById('gacha-by');
const gName = document.getElementById('gacha-name'), gMeta = document.getElementById('gacha-meta');
const gNeed = document.getElementById('gacha-need'), gSteps = document.getElementById('gacha-steps');
const gBack = document.getElementById('gacha-back'), gGo = document.getElementById('gacha-go');
const gCardNote = document.getElementById('gacha-card-note'), gNeedN = document.getElementById('gacha-need-n');
// Pick the kinds you feel like (none picked: anything), and "Quick ones" to leave out the slow ones.
// A dish comes out if it's any of the kinds picked. What's picked stays picked on this phone.
const gPick = (() => { try { const v = JSON.parse(saved.get('gachaPick')) || {}; return { kinds: new Set(Array.isArray(v.kinds) ? v.kinds : []), quick: v.quick === true }; } catch { return { kinds: new Set(), quick: false }; } })();
const inMachine = () => RECIPES.filter((r) => (!gPick.kinds.size || r.tags.some((tag) => gPick.kinds.has(tag))) && !(gPick.quick && r.tags.includes('slow')));
// rest → wind (a finger turning the knob) or turn (it turns itself, after a tap or a half-done wind)
// → drop (a capsule tumbles out) → wait (tap it) → open. A wind let go too early goes back.
const gTurnFor = 1.1, gBackFor = 0.35, gDropFor = 0.75, gOpenFor = 0.55;
const gState = { phase: 'rest', start: 0, recipe: null, last: null, wind: 0, from: 0 };
let gLoop = 0, gShown = null;
// Only recipes still in the machine count (one taken out stays in the store, but not here).
const madeCount = () => Object.entries(gacha.made).filter(([k, m]) => m && m.n > 0 && recipeOf(k)).length;
const gCount = () => {
  const n = inMachine().length, made = madeCount();
  const busy = gState.phase !== 'rest';
  gTags.classList.toggle('busy', busy);
  gBox.setAttribute('aria-label', gState.phase === 'wait' ? 'Open the capsule' : 'Turn the capsule machine');
  if (busy) { gNote.textContent = gState.phase === 'wait' ? 'Tap the capsule to open it' : '\u00a0'; return; }
  gNote.textContent = !n ? 'Nothing in there fits that' : `Turn the knob · ${n} ${n === 1 ? 'dish' : 'dishes'} inside${made ? ` · ${made} made together` : ''}`;
};
const renderGachaTags = () => {
  gTags.replaceChildren(...GACHA_TAGS.map(([tag, label]) => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = tag === 'slow' ? 'Quick ones' : label; b.dataset.tag = tag;
    b.setAttribute('aria-pressed', String(tag === 'slow' ? gPick.quick : gPick.kinds.has(tag)));
    return b;
  }));
  gCount();
};
gTags.addEventListener('click', (e) => {
  const b = e.target.closest('button[data-tag]');
  if (!b || gState.phase !== 'rest') return;
  const tag = b.dataset.tag;
  if (tag === 'slow') gPick.quick = !gPick.quick;
  else if (gPick.kinds.has(tag)) gPick.kinds.delete(tag); else gPick.kinds.add(tag);
  saved.set('gachaPick', JSON.stringify({ kinds: [...gPick.kinds], quick: gPick.quick }));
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
// Where the capsule rests once it's out: rolled a little way out to the side of the stand.
const REST = { x: 25, y: 27, r: 7 };
// The knob's middle, in the machine's units (see machine()).
const KNOB = { x: -5.5, y: 17.5 };
const easeInOut = (u) => (u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2);
// How far round the knob is just now: one whole turn is TAU.
const knobAngle = (t) => {
  const u = t - gState.start, ph = gState.phase;
  if (ph === 'wind') return gState.wind;
  if (ph === 'turn') {
    const k = Math.min(1, u / (gTurnFor * (1 - gState.from / TAU) + 0.15));
    return gState.from + (TAU - gState.from) * (gState.from ? easeOut(k) : easeInOut(k));
  }
  if (ph === 'back') return gState.from * (1 - easeOut(Math.min(1, u / gBackFor)));
  return 0;
};
const drawGachaBox = (t) => {
  const c = sizeBox(gBox, 240, 236), u = t - gState.start, ph = gState.phase;
  c.translate(120, 118); c.scale(3, 3);
  const knob = knobAngle(t), turning = knob / TAU;
  machine(c, knob, turning ? 0.25 + 1.1 * Math.sin(turning * Math.PI) : 0, t, turning);
  // Resting, a soft ring breathes round the knob, to say it can be turned.
  if (ph === 'rest' && inMachine().length) {
    c.strokeStyle = `rgba(255,143,177,${(0.35 + 0.3 * Math.sin(t * 3)).toFixed(3)})`; c.lineWidth = 1;
    ellipse(c, KNOB.x, KNOB.y, 7.6 + Math.sin(t * 3) * 0.6, 7.6 + Math.sin(t * 3) * 0.6); c.stroke();
  }
  const col = gState.recipe ? capsuleColour(gState.recipe) : CAPSULE_COLOURS[0];
  const shadow = (x, r) => { if (r <= 0) return; c.fillStyle = 'rgba(30,15,30,.22)'; ellipse(c, x, REST.y + REST.r - 0.6, r, r * 0.22); c.fill(); };
  if (ph === 'drop') {
    // Out of the chute, down, and a little roll to the side.
    const d = Math.max(0, Math.min(1, u / gDropFor)), b = bounce(d), e = easeOut(d);
    const x = CHUTE.x + (REST.x - CHUTE.x) * e, y = CHUTE.y + (REST.y - CHUTE.y) * b, r = 3.5 + (REST.r - 3.5) * e;
    shadow(x, r * e);
    capsule(c, x, y, r, col, -0.4 + e * 2.2);
  } else if (ph === 'wait') {
    // It sits there with a little hop now and then, waiting to be tapped.
    const w = Math.sin(t * 3.2) * 0.12, hop = Math.max(0, Math.sin(t * 4)) ** 8 * 2.2;
    shadow(REST.x, REST.r * (1 - hop * 0.06));
    capsule(c, REST.x, REST.y - hop, REST.r, col, 1.8 + w);
  } else if (ph === 'open') {
    const o = Math.min(1, u / gOpenFor), e = easeOut(o);
    c.globalAlpha = 1 - o;
    c.save(); c.translate(REST.x - e * 6, REST.y - e * 9); c.rotate(-e * 0.9); capsuleHalf(c, REST.r, col, true); c.restore();
    c.save(); c.translate(REST.x + e * 5, REST.y + e * 2); c.rotate(e * 0.6); capsuleHalf(c, REST.r, col, false); c.restore();
    c.globalAlpha = 1 - o * 0.7;
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU, r = 5 + e * 13, s = 1.4 * (1 - o) + 0.5;
      const sx = REST.x + Math.cos(a) * r, sy = REST.y + Math.sin(a) * r;
      c.fillStyle = i % 2 ? '#ffd36e' : col;
      c.beginPath();
      c.moveTo(sx, sy - s * 1.6); c.lineTo(sx + s * 0.45, sy - s * 0.45); c.lineTo(sx + s * 1.6, sy); c.lineTo(sx + s * 0.45, sy + s * 0.45);
      c.lineTo(sx, sy + s * 1.6); c.lineTo(sx - s * 0.45, sy + s * 0.45); c.lineTo(sx - s * 1.6, sy); c.lineTo(sx - s * 0.45, sy - s * 0.45); c.closePath(); c.fill();
    }
    c.globalAlpha = 1;
  }
};
// The dish, drawn the way the corner serves it, on a big plate in front of its capsule's colour.
// The dish on its plate, in a canvas of the size given (the recipe box's, or the card's smaller one).
const paintDish = (canvas, r, t, size = 116) => {
  const c = sizeBox(canvas, size, size), k = size / 116;
  c.translate(size / 2, size / 2);
  c.scale(k, k);
  // A soft glow of the capsule's colour around the plate.
  const glow = c.createRadialGradient(0, 0, 40, 0, 0, 58);
  glow.addColorStop(0, `${capsuleColour(r)}aa`); glow.addColorStop(1, `${capsuleColour(r)}00`);
  c.fillStyle = glow; ellipse(c, 0, 0, 58, 58); c.fill();
  c.scale(2.9, 2.9);
  c.fillStyle = 'rgba(120,90,80,.12)'; ellipse(c, 0.8, 1.4, 16.5, 16.5); c.fill();
  c.fillStyle = '#ffffff'; ellipse(c, 0, 0, 16.5, 16.5); c.fill();
  c.strokeStyle = 'rgba(160,120,100,.25)'; c.lineWidth = 0.6; ellipse(c, 0, 0, 13.5, 13.5); c.stroke();
  const was = ctx;
  ctx = c;
  try { DISH[r.look].served(t); } finally { ctx = was; }
};
const drawDishBox = (r, t) => paintDish(gDish, r, t);
// How long it takes and how many it's for, as the recipe says.
const dishFacts = (r) => [r.time || `${r.mins} min`, r.serves ? `Serves ${r.serves}` : r.custom ? '' : 'Serves 2'].filter(Boolean).join(' · ');
const gachaFrame = () => {
  if (!gachaDialog.open) { gLoop = 0; return; }
  const t = now();
  if (!gSpin.hidden) {
    const u = t - gState.start;
    if (gState.phase === 'turn' && knobAngle(t) >= TAU - 1e-3) dropCapsule();
    else if (gState.phase === 'back' && u >= gBackFor) { gState.phase = 'rest'; gCount(); }
    else if (gState.phase === 'drop' && u >= gDropFor) { gState.phase = 'wait'; gState.start = t; gCount(); }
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
  renderGachaTags();
  drawGachaBox(now());
  gachaDialog.scrollTop = 0;
};
// What's in the capsule is picked as it drops: never the same one twice in a row, when there's
// anything else.
const pickRecipe = () => {
  const left = inMachine();
  const pool = left.length > 1 ? left.filter((r) => r.key !== gState.last) : left;
  gState.recipe = pool[Math.floor(Math.random() * pool.length)];
  gState.last = gState.recipe.key;
};
const dropCapsule = () => {
  pickRecipe();
  gState.phase = 'drop'; gState.start = now();
  try { navigator.vibrate?.(12); } catch {}
  gCount();
};
// Let go of the knob, or tap the machine: it finishes the turn itself (or, barely started, goes back).
const turnOn = (from) => {
  gState.from = from; gState.phase = 'turn'; gState.start = now();
  gCount();
};
const openCapsule = () => {
  gState.phase = 'open'; gState.start = now();
  gCount();
  if (reduce) showRecipe(gState.recipe);
};
// A tap, or Enter or Space on the machine.
const tapMachine = () => {
  if (gState.phase === 'wait') { openCapsule(); return; }
  if (gState.phase !== 'rest' || !inMachine().length) return;
  if (reduce) { pickRecipe(); showRecipe(gState.recipe); return; }
  turnOn(0);
};
// Turning the knob with a finger: it follows round, clockwise, and once it's gone all the way round,
// out comes a capsule.
const unitsAt = (e) => {
  const box = gBox.getBoundingClientRect();
  return { x: ((e.clientX - box.left) * (240 / box.width) - 120) / 3, y: ((e.clientY - box.top) * (236 / box.height) - 118) / 3 };
};
let held = null;
gBox.addEventListener('pointerdown', (e) => {
  const p = unitsAt(e);
  held = { x: e.clientX, y: e.clientY, moved: false, a: Math.atan2(p.y - KNOB.y, p.x - KNOB.x) };
  const onKnob = Math.hypot(p.x - KNOB.x, p.y - KNOB.y) < 13;
  if (onKnob && gState.phase === 'rest' && inMachine().length && !reduce) {
    gState.phase = 'wind'; gState.wind = 0; gState.start = now();
    gCount();
  }
  try { gBox.setPointerCapture(e.pointerId); } catch {}
});
gBox.addEventListener('pointermove', (e) => {
  if (!held) return;
  if (Math.hypot(e.clientX - held.x, e.clientY - held.y) > 6) held.moved = true;
  if (gState.phase !== 'wind') return;
  const p = unitsAt(e), a = Math.atan2(p.y - KNOB.y, p.x - KNOB.x);
  let d = a - held.a;
  if (d > Math.PI) d -= TAU; else if (d < -Math.PI) d += TAU;
  held.a = a;
  gState.wind = Math.max(0, Math.min(TAU, gState.wind + d));
  if (gState.wind >= TAU - 0.05) { held = null; dropCapsule(); }
});
const letGo = () => {
  if (!held) return;
  const tapped = !held.moved;
  held = null;
  if (gState.phase === 'wind') {
    if (tapped || gState.wind > 0.9) turnOn(gState.wind);
    else { gState.from = gState.wind; gState.phase = 'back'; gState.start = now(); }
    return;
  }
  if (tapped) tapMachine();
};
gBox.addEventListener('pointerup', letGo);
gBox.addEventListener('pointercancel', () => { held = null; if (gState.phase === 'wind') { gState.from = gState.wind; gState.phase = 'back'; gState.start = now(); } });
gBox.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tapMachine(); } });
const li = (text) => { const el = document.createElement('li'); el.textContent = text; return el; };
// Each thing you'll need can be ticked off while you gather it. For tonight's pick the list is shared:
// what one of you ticks is ticked on both phones. Any other recipe's ticks are just on this phone.
const needLi = (text, i) => {
  const el = document.createElement('li'), b = document.createElement('button'), label = document.createElement('span');
  b.type = 'button'; b.dataset.i = String(i); b.setAttribute('aria-pressed', 'false');
  label.textContent = text;
  b.append(document.createElement('i'), label);
  el.append(b);
  return el;
};
const isTonights = (r) => { const pick = tonight(gacha.pick); return Boolean(r && pick && pick.recipe === r.key); };
gNeed.addEventListener('click', (e) => {
  const b = e.target.closest('button[aria-pressed]');
  if (!b) return;
  const got = b.getAttribute('aria-pressed') !== 'true', r = gShown;
  b.setAttribute('aria-pressed', String(got));
  if (!isTonights(r)) return;
  tickNeed(r, Number(b.dataset.i), got, (why) => { gCardNote.textContent = why; });
});
// One thing on tonight's list ticked or unticked, from the box or the card: it shows at once on this
// phone, then goes to the other; if it can't, it's put back, with why.
const tickNeed = (r, i, got, say) => {
  const was = gacha.got;
  gacha.got = got ? [...new Set([...was, i])] : was.filter((x) => x !== i);
  renderRecipeRow(); renderDinner();
  api('tick', { recipe: r.key, i, got }).then((res) => { if (isTonights(r)) gacha.got = res.got; renderRecipeRow(); renderDinner(); })
    .catch((err) => {
      gacha.got = was; renderRecipeRow(); renderDinner();
      say(err.reason === 'offline' ? 'No signal, so that didn’t tick. Try again in a bit' : 'That didn’t tick. Try again');
    });
};
const renderRecipeRow = () => {
  const r = gShown;
  if (!r) return;
  const pick = tonight(gacha.pick), picked = Boolean(pick && pick.recipe === r.key);
  gBy.hidden = !picked;
  gBy.textContent = !picked ? '' : pick.by === me ? 'You picked this' : `${pick.by} picked this`;
  const n = (gacha.made[r.key] && gacha.made[r.key].n) || 0;
  gMeta.replaceChildren(...[r.time || `${r.mins} min`, r.serves ? `Serves ${r.serves}` : r.custom ? '' : 'Serves 2', n ? (n === 1 ? 'Made together once' : `Made together ${n} times`) : '']
    .filter(Boolean).map((text) => { const el = document.createElement('span'); el.textContent = text; return el; }));
  // Tonight's: the shared list, as ticked on either phone.
  if (picked) for (const b of gNeed.querySelectorAll('button[data-i]')) b.setAttribute('aria-pressed', String(gacha.got.includes(Number(b.dataset.i))));
  const got = picked ? gacha.got.filter((i) => i < r.need.length).length : 0;
  gNeedN.textContent = got ? `${got} of ${r.need.length} got` : `${r.need.length} things`;
  gBack.textContent = picked ? 'Pick another' : 'Again';
  gGo.textContent = picked ? 'We made it!' : 'Let’s cook this';
};
const showRecipe = (r) => {
  gShown = r;
  gState.phase = 'rest';
  gSpin.hidden = true; gCard.hidden = false;
  gName.textContent = r.name;
  gCard.style.setProperty('--cap', capsuleColour(r));
  gNeed.replaceChildren(...r.need.map(needLi));
  gSteps.replaceChildren(...r.steps.map(li));
  gCardNote.textContent = '';
  gGo.disabled = false;
  // One of your own: where it came from, and a way to take it back out.
  let host = '';
  try { host = r.source ? new URL(r.source).hostname.replace(/^www[.]/, '') : ''; } catch {}
  gSource.hidden = !host;
  if (host) { const a = gSource.querySelector('a'); a.href = r.source; a.textContent = host; }
  gRemove.hidden = !r.custom;
  gRemove.dataset.sure = '';
  gRemove.textContent = 'Take it out of the machine';
  renderRecipeRow();
  drawDishBox(r, now());
  gachaDialog.scrollTop = 0;
};
gBack.addEventListener('click', showMachine);
const gSource = document.getElementById('gacha-source'), gRemove = document.getElementById('gacha-remove');
gRemove.addEventListener('click', async () => {
  const r = gShown;
  if (!r || !r.custom) return;
  if (gRemove.dataset.sure !== '1') { gRemove.dataset.sure = '1'; gRemove.textContent = 'Tap again to take it out'; return; }
  gRemove.disabled = true;
  try {
    await api('recipeRemove', { key: r.key });
    takeCustom(RECIPES.filter((x) => x.custom && x.key !== r.key));
    if (gacha.pick && gacha.pick.recipe === r.key) gacha.pick = null;
    renderDinner();
    showMachine();
  } catch {
    gCardNote.textContent = 'That didn’t work. Try again';
  } finally {
    gRemove.disabled = false;
  }
});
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
      cheerMade();
    } else {
      renderRecipeRow();
    }
  } catch (err) {
    gCardNote.textContent = err.reason === 'offline' ? 'No signal right now. Try again in a bit' : 'That didn’t work. Try again';
  } finally {
    gGo.disabled = false;
  }
});
// Made it: sparkles over the pot and two happy capybaras, and the card folds away for the night.
const cheerMade = () => {
  setDinnerOpen(false);
  const t = now();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU, v = rand(70, 120);
    sparkles.push({ ...viewAt(POT, 0, 0), vx: Math.cos(a) * v, vy: Math.sin(a) * v, age: 0 });
  }
  for (const c of capys) c.happy = 1;
  if (reduce) draw(t);
};
gachaDialog.addEventListener('click', (e) => { if (e.target === gachaDialog) gachaDialog.close(); });
document.getElementById('gacha-later').addEventListener('click', () => gachaDialog.close());
gachaDialog.addEventListener('close', () => { gState.phase = 'rest'; held = null; if (gLoop) cancelAnimationFrame(gLoop); gLoop = 0; });
// Opens on tonight's pick if there is one (or the dish asked for, like the one just made), otherwise on
// the machine.
const openGacha = (dish = null) => {
  if (gachaDialog.open) return;
  if (!paired()) { openPair(); return; }
  const pick = tonight(gacha.pick), picked = dish || (pick && recipeOf(pick.recipe));
  if (picked) showRecipe(picked); else showMachine();
  openPanel(gachaDialog);
  runGacha();
};
// The Let's cook card: one line that folds open, like the others. Folded, it says what's picked (and how
// much of the shopping's got), what was made, or asks what we're having. Open, it has tonight's shopping
// list to tick right there (shared with the other phone), the way to the recipe and "We made it!"; after,
// what was made; before anything's picked, the little machine to turn (or a recipe of your own to add to
// it). It stays open as you left it until the night's over (4am), then starts the next evening folded;
// saying you made it folds it too. "We made it!" counts for good, so it takes two taps.
const dinnerBox = document.getElementById('dinner');
// A little capsule machine: at the start of the card's line in place of its dot, and by "Nothing picked
// yet" when it's open. It gives a wiggle now and then.
const MINI_MACHINE = `<span class="mini" aria-hidden="true"><svg viewBox="0 0 32 40">
  <ellipse cx="16" cy="38.2" rx="11" ry="1.5" fill="rgba(30,15,30,.25)"/>
  <rect x="5" y="20" width="22" height="17" rx="5" fill="#ec97b8"/><rect x="5" y="20" width="22" height="15" rx="5" fill="#f6b3cb"/>
  <rect x="8" y="24" width="16" height="9" rx="3" fill="#fff6f1"/>
  <circle cx="12.5" cy="28.5" r="2.7" fill="#fff" stroke="#f3c1d3" stroke-width=".6"/><rect x="10.5" y="27.8" width="4" height="1.4" rx=".7" fill="#ec97b8"/>
  <rect x="17.5" y="26.6" width="4.2" height="4" rx="1.5" fill="#5e3f58"/>
  <circle cx="16" cy="11.5" r="10" fill="#e8f2ff" stroke="#fff" stroke-width="1"/>
  <circle cx="11.5" cy="14" r="3.1" fill="#f7a8c4"/><circle cx="18.5" cy="15.2" r="3.1" fill="#9fd8cb"/><circle cx="14.5" cy="8.2" r="3.1" fill="#ffd36e"/><circle cx="20.5" cy="9.2" r="2.7" fill="#c9b2f5"/>
  <rect x="6" y="19" width="20" height="3.4" rx="1.7" fill="#ec97b8"/><rect x="13" y=".6" width="6" height="2.6" rx="1.3" fill="#ec97b8"/>
</svg></span>`;
// Nothing picked yet: an empty bowl waiting, chopsticks resting across it, so it isn't the machine twice.
const EMPTY_BOWL = `<span class="mini bowl" aria-hidden="true"><svg viewBox="0 0 44 40">
  <ellipse cx="22" cy="37.6" rx="13" ry="1.7" fill="rgba(30,15,30,.22)"/>
  <path d="M5 20h34c0 9.4-7.6 16-17 16S5 29.4 5 20z" fill="#f6b3cb"/>
  <path d="M5 20h34c-.3 2.2-.9 4.2-1.9 6H6.9C5.9 24.2 5.3 22.2 5 20z" fill="#ec97b8" opacity=".55"/>
  <path d="M11 30.6q2.8-2.2 5.5 0t5.5 0 5.5 0 5.5 0" fill="none" stroke="#fff6f1" stroke-width="1.5" stroke-linecap="round"/>
  <rect x="16" y="35" width="12" height="2.6" rx="1.3" fill="#ec97b8"/>
  <ellipse cx="22" cy="20" rx="17" ry="4.6" fill="#fff6f1" stroke="#fff" stroke-width="1"/>
  <ellipse cx="22" cy="20.6" rx="13.5" ry="2.8" fill="#f9e3ea"/>
  <g stroke-linecap="round"><path d="M9 15.5 35.5 11" stroke="#d9a87a" stroke-width="2.2"/><path d="M10 18.5 36.5 14.6" stroke="#e8bd8f" stroke-width="2.2"/></g>
  <circle cx="35.2" cy="11.1" r=".9" fill="#f7a8c4"/><circle cx="36.2" cy="14.6" r=".9" fill="#f7a8c4"/>
  <path d="M22 9.6c-1.6-1.2-3.2-2.3-3.2-3.9 0-1 .8-1.8 1.8-1.8.6 0 1.1.3 1.4.8.3-.5.8-.8 1.4-.8 1 0 1.8.8 1.8 1.8 0 1.6-1.6 2.7-3.2 3.9z" fill="#ff8fb1"/>
  <path d="M8.5 7.5v3M7 9h3M33.5 3.5v2.4M32.3 4.7h2.4" stroke="#ffd36e" stroke-width="1.2" stroke-linecap="round"/>
</svg></span>`;
let dinnerShown = null, dinnerNote = '', dinnerNoteAt = 0, dinnerSure = 0;
// Keep the phone’s choice across dinners. Older versions saved a 4am expiry.
let dinnerOpen = saved.get('dinner.open') === '1' || Number(saved.get('dinner.open')) > Date.now();
const setDinnerOpen = (open) => {
  dinnerOpen = open;
  saved.set('dinner.open', open ? '1' : '0');
  renderDinner();
};
const sayDinner = (text) => {
  const at = (dinnerNoteAt = Date.now());
  dinnerNote = text; renderDinner();
  setTimeout(() => { if (dinnerNoteAt === at) { dinnerNote = ''; renderDinner(); } }, 4000);
};
const renderDinner = () => {
  const pick = tonight(gacha.pick), r = pick && recipeOf(pick.recipe);
  const done = !r && tonight(gacha.done), d = done && recipeOf(done.recipe);
  const got = r ? gacha.got.filter((i) => i < r.need.length).length : 0;
  const by = !r ? '' : got ? `${got === r.need.length ? 'Got everything' : `${got} of ${r.need.length} got`}`
    : pick.by === me ? 'You picked' : `${esc(pick.by)} picked`;
  const open = dinnerOpen, shown = r || d, sure = dinnerSure > Date.now();
  const line = dinnerNote ? `<b>${esc(dinnerNote)}</b>`
    : !open && shown ? esc(shown.name) + (d ? ' · made' : got ? ' · ' + by : '')
    : r ? by
    : d ? `Made today<i class="love" aria-hidden="true"></i>`
    : 'What are we having?';
  // Open, the shopping list comes under the dish.
  const plate = (dish, words) => {
    const inner = `<canvas class="dishpic" data-dish="${esc(dish.key)}" aria-hidden="true"></canvas><span class="words"><b>${esc(dish.name)}</b><span>${esc(words)}</span></span>`;
    return `<div class="sill plate">${inner}</div>`;
  };
  const madeN = d ? (gacha.made[d.key] && gacha.made[d.key].n) || 0 : 0;
  let html = '';
  if (paired()) {
    html = `<article class="card brief dinner${open ? ' open' : ''}"><button type="button" class="strip" data-dinner-fold aria-expanded="${open}">`
      + `${MINI_MACHINE.replace('class="mini"', 'class="mini lead"')}<span class="title">Let’s cook</span><span class="detail">${line}</span>`
      + `<span class="side chev" aria-hidden="true"><span class="turn ${open ? 'up' : 'down'}">›</span></span></button>`;
    if (open && r) {
      html += plate(r, dishFacts(r))
        + `<ul class="shop" style="--cap:${capsuleColour(r)}">`
        + r.need.map((text, i) => `<li><button type="button" data-tick="${i}" aria-pressed="${gacha.got.includes(i)}"><i></i><span>${esc(text)}</span></button></li>`).join('')
        + '</ul><div class="more"><button type="button" class="book" data-dinner="recipe">Recipe ›</button>'
        + `<button type="button" class="book made${sure ? ' sure' : ''}" data-dinner="made">${sure ? 'Tap again to say you made it' : 'We made it!'}</button></div>`;
    } else if (open && d) {
      html += plate(d, madeN > 1 ? `Made together ${madeN} times` : 'Your first time making it')
        + '<div class="more"><button type="button" class="book" data-dinner="made-recipe">Recipe ›</button><button type="button" class="book" data-dinner="spin">Turn the knob ›</button></div>';
    } else if (open) {
      html += `<button type="button" class="sill machine" data-dinner="spin">${EMPTY_BOWL}<span class="words"><b>Nothing picked yet</b><span>Turn the knob and see what comes out</span></span></button>`;
      html += '<div class="more"><button type="button" class="book" data-dinner="spin">Turn the knob ›</button><button type="button" class="book" data-dinner="add">Add a recipe ›</button></div>';
    }
    html += '</article>';
  }
  if (html === dinnerShown) return;
  dinnerShown = html; dinnerBox.innerHTML = html; dinnerBox.hidden = !html;
  for (const cv of dinnerBox.querySelectorAll('canvas[data-dish]')) { const dish = recipeOf(cv.dataset.dish); if (dish) paintDish(cv, dish, now(), 76); }
};
// A meal still clears at 4am.
setInterval(() => { if (document.visibilityState === 'visible') renderDinner(); }, 60 * 1000);
renderDinner();
dinnerBox.addEventListener('click', async (e) => {
  if (e.target.closest('[data-dinner-fold]')) { dinnerSure = 0; setDinnerOpen(!dinnerOpen); return; }
  const tick = e.target.closest('[data-tick]');
  const pick = tonight(gacha.pick), r = pick && recipeOf(pick.recipe);
  if (tick && r) { tickNeed(r, Number(tick.dataset.tick), tick.getAttribute('aria-pressed') !== 'true', sayDinner); return; }
  const b = e.target.closest('[data-dinner]');
  if (!b) return;
  if (b.dataset.dinner === 'add') { openRecipe(); return; }
  if (b.dataset.dinner === 'made-recipe') { const done = tonight(gacha.done); openGacha(done && recipeOf(done.recipe)); return; }
  if (b.dataset.dinner !== 'made' || !r) { openGacha(); return; }
  // The first tap only asks; a second one within a few seconds says so.
  if (dinnerSure <= Date.now()) {
    const until = (dinnerSure = Date.now() + 4000);
    renderDinner();
    setTimeout(() => { if (dinnerSure === until) { dinnerSure = 0; renderDinner(); } }, 4000);
    return;
  }
  dinnerSure = 0;
  b.disabled = true;
  try {
    const data = await api('gacha', { recipe: r.key, made: true, until: nextFourAm() });
    takeGacha(data.gacha);
    cheerMade();
  } catch (err) {
    b.disabled = false;
    sayDinner(err.reason === 'offline' ? 'No signal right now. Try again in a bit' : 'That didn’t work. Try again');
  }
});
// What the server says: the pick, if there is one, and what's been made. While something's picked,
// it's what's in the pot.
const takeGacha = (g) => {
  if (!g || typeof g !== 'object') return;
  if (Array.isArray(g.custom)) takeCustom(g.custom);
  gacha = {
    pick: g.pick && recipeOf(g.pick.recipe) ? g.pick : null,
    done: g.done && recipeOf(g.done.recipe) ? g.done : null,
    made: g.made && typeof g.made === 'object' ? g.made : {},
    got: Array.isArray(g.got) ? g.got.filter(Number.isInteger) : [],
  };
  const pick = tonight(gacha.pick), picked = pick && recipeOf(pick.recipe);
  if (picked && DISH[picked.look] && activity !== 'cook') dish = picked.look;
  renderDinner();
  if (gachaDialog.open && !gCard.hidden) renderRecipeRow();
  if (gachaDialog.open && !gSpin.hidden) gCount();
};
