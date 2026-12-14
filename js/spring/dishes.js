// ---------- The dishes: what's in the pot, and what's served on the tray ----------
// Little things that turn up in more than one dish.
const steamBubbles = (t, n, r0, col) => {
  for (let i = 0; i < n; i++) {
    const k = (t * 1.3 + i * 0.37) % 1, r = Math.max(0, r0 * Math.sin(k * Math.PI));
    ctx.fillStyle = col; ellipse(ctx, Math.cos(i * 2.1) * 5, Math.sin(i * 2.1) * 5, r, r); ctx.fill();
  }
};
const tofu = (x, y, s, rot) => {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  ctx.fillStyle = '#fffaf0'; rrect(ctx, -s / 2, -s / 2, s, s, 1.6); ctx.fill();
  ctx.strokeStyle = 'rgba(200,170,130,.5)'; ctx.lineWidth = 0.8; rrect(ctx, -s / 2, -s / 2, s, s, 1.6); ctx.stroke();
  ctx.restore();
};
const shiitake = (x, y, r) => {
  ctx.fillStyle = '#9b6a45'; ellipse(ctx, x, y, r, r); ctx.fill();
  ctx.strokeStyle = '#f0d9bc'; ctx.lineWidth = 1.1; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - r * 0.55, y - r * 0.55); ctx.lineTo(x + r * 0.55, y + r * 0.55); ctx.moveTo(x + r * 0.55, y - r * 0.55); ctx.lineTo(x - r * 0.55, y + r * 0.55); ctx.stroke();
};
const greens = (x, y, rx, ry, rot) => {
  ctx.fillStyle = '#8fd07a'; ellipse(ctx, x, y, rx, ry, rot); ctx.fill();
  ctx.strokeStyle = '#e8f6d8'; ctx.lineWidth = 0.9;
  ctx.beginPath(); ctx.moveTo(x - Math.cos(rot) * rx * 0.8, y - Math.sin(rot) * rx * 0.8); ctx.lineTo(x + Math.cos(rot) * rx * 0.8, y + Math.sin(rot) * rx * 0.8); ctx.stroke();
};
const springOnion = (spots, r = 1.4) => {
  ctx.strokeStyle = '#7fc76a'; ctx.lineWidth = 0.9;
  for (const [x, y] of spots) { ellipse(ctx, x, y, r, r); ctx.stroke(); }
};
// A dumpling from above: a plump crescent with pleats along its top.
const dumpling = (x, y, s, rot) => {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  ctx.fillStyle = 'rgba(150,110,80,.18)'; ellipse(ctx, 0.8, 1.2, 7.4, 5.4); ctx.fill();
  ctx.fillStyle = '#fffaf2'; ctx.beginPath(); ctx.moveTo(-7, 1); ctx.quadraticCurveTo(0, -9, 7, 1); ctx.quadraticCurveTo(0, 6.5, -7, 1); ctx.fill();
  ctx.strokeStyle = 'rgba(196,160,124,.7)'; ctx.lineWidth = 0.9; ctx.stroke();
  ctx.strokeStyle = '#e6d6c2'; ctx.lineWidth = 1; ctx.lineCap = 'round';
  for (const px of [-3.5, 0, 3.5]) { ctx.beginPath(); ctx.moveTo(px - 1, -2.6); ctx.quadraticCurveTo(px, -0.4, px + 1, -2.8); ctx.stroke(); }
  ctx.restore();
};
const egg = (x, y, s, rot) => {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  ctx.fillStyle = 'rgba(120,90,70,.15)'; ellipse(ctx, 0.8, 1, 5.6 * s, 7 * s); ctx.fill();
  ctx.fillStyle = '#fbf1e0'; ellipse(ctx, 0, 0, 5.4 * s, 6.8 * s); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.75)'; ellipse(ctx, -1.6 * s, -2.2 * s, 1.8 * s, 2.4 * s); ctx.fill();
  ctx.restore();
};
const softEgg = (x, y, s) => {
  ctx.fillStyle = '#fffdf6'; ellipse(ctx, x, y, 8 * s, 6.8 * s); ctx.fill();
  ctx.fillStyle = '#ffb347'; ellipse(ctx, x + 0.5 * s, y + 0.4 * s, 4 * s, 3.6 * s); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.6)'; ellipse(ctx, x - 0.8 * s, y - 0.8 * s, 1.3 * s, 1 * s); ctx.fill();
};
const chopsticks = (y) => {
  for (const dy of [-1.8, 1.8]) {
    ctx.fillStyle = '#c98e5c'; rrect(ctx, -17, y + dy - 1.1, 34, 2.2, 1.1); ctx.fill();
    ctx.fillStyle = '#f28cb1'; rrect(ctx, 9, y + dy - 1.1, 8, 2.2, 1.1); ctx.fill();
  }
};
const soyDish = (x) => {
  ctx.fillStyle = '#ffffff'; ellipse(ctx, x, 0, 7.5, 7.5); ctx.fill();
  ctx.fillStyle = '#7a4636'; ellipse(ctx, x, 0, 5.2, 5.2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.35)'; ellipse(ctx, x - 1.6, -1.6, 1.6, 1.1); ctx.fill();
};
const spoon = (x, metal) => {
  ctx.fillStyle = metal ? '#cfc8d6' : '#ffffff'; ellipse(ctx, x - 6, 0, 5.4, 3.8); ctx.fill();
  rrect(ctx, x - 2, -1.3, 15, 2.6, 1.3); ctx.fill();
  ctx.fillStyle = metal ? 'rgba(255,255,255,.6)' : 'rgba(200,180,170,.4)'; ellipse(ctx, x - 7, -1, 2.2, 1.2); ctx.fill();
};
// Rice, and the bits mixed into fried rice: scattered once, so they hold still from frame to frame.
const RICE = Array.from({ length: 70 }, () => { const a = rand(0, TAU), d = Math.sqrt(Math.random()); return { x: Math.cos(a) * d, y: Math.sin(a) * d, r: rand(0, TAU) }; });
const FRIED_BITS = Array.from({ length: 26 }, (_, i) => { const a = rand(0, TAU), d = Math.sqrt(Math.random()) * 0.9; return { x: Math.cos(a) * d, y: Math.sin(a) * d, c: ['#ffd45c', '#7cc85e', '#f2884a'][i % 3] }; });
const rice = (rx, ry, n, col, s = 1) => {
  ctx.fillStyle = col;
  for (let i = 0; i < n; i++) { const g = RICE[i % RICE.length]; ellipse(ctx, g.x * rx, g.y * ry, 1.5 * s, 0.85 * s, g.r); ctx.fill(); }
};
const friedBits = (rx, ry, n, s = 1) => {
  for (let i = 0; i < n; i++) { const b = FRIED_BITS[i]; ctx.fillStyle = b.c; ellipse(ctx, b.x * rx, b.y * ry, 1.5 * s, 1.3 * s); ctx.fill(); }
};
const noodles = (x0, x1, ys, amp, col, width) => {
  ctx.strokeStyle = col; ctx.lineWidth = width; ctx.lineCap = 'round';
  ys.forEach((y, j) => {
    ctx.beginPath();
    for (let x = x0; x <= x1; x += 1.5) { const yy = y + Math.sin(x * 0.7 + j * 1.9) * amp; if (x === x0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy); }
    ctx.stroke();
  });
};
const narutomaki = (x, y, r) => {
  ctx.fillStyle = '#fffaf6'; ellipse(ctx, x, y, r, r); ctx.fill();
  ctx.strokeStyle = '#f28cb1'; ctx.lineWidth = r * 0.28; ctx.lineCap = 'round';
  ctx.beginPath();
  for (let a = 0; a < TAU * 1.6; a += 0.3) { const rr = (a / (TAU * 1.6)) * r * 0.72; if (!a) ctx.moveTo(x, y); else ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  ctx.stroke();
};
// A quesadilla folded in half: a golden half-moon (its fold along the top), with toasty spots and
// cheese and filling melting out of the fold.
const quesadilla = (x, y, r) => {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = '#ffd35c';
  for (const k of [-0.7, -0.28, 0.16, 0.6]) { ellipse(ctx, k * r, 0.5, r * 0.17, r * 0.13); ctx.fill(); }
  ctx.fillStyle = '#e0523f'; ellipse(ctx, -0.48 * r, 0, r * 0.07, r * 0.06); ctx.fill();
  ctx.fillStyle = '#8a5236'; ellipse(ctx, 0.38 * r, 0, r * 0.08, r * 0.06); ctx.fill();
  ctx.fillStyle = '#f2cf8c'; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#dca25c';
  for (const [u, v] of [[-0.45, 0.35], [0.12, 0.55], [0.5, 0.3], [-0.12, 0.22], [0.3, 0.75], [-0.5, 0.68]]) { ellipse(ctx, u * r, v * r, r * 0.08, r * 0.06); ctx.fill(); }
  ctx.strokeStyle = 'rgba(196,140,80,.6)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(0, 0, r - 0.5, 0.05, Math.PI - 0.05); ctx.stroke();
  ctx.restore();
};
// A wedge of quesadilla, its point at (x, y) and facing `a`, with cheese at its cut side.
const quesadillaWedge = (x, y, r, a) => {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a);
  ctx.fillStyle = 'rgba(120,80,40,.15)'; ctx.beginPath(); ctx.moveTo(0.8, 1); ctx.arc(0.8, 1, r, -0.62, 0.62); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd35c'; ellipse(ctx, r * 0.5, -r * 0.33, r * 0.17, r * 0.1, -0.62); ctx.fill();
  ctx.fillStyle = '#f2cf8c'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r, -0.62, 0.62); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#dca25c';
  for (const [u, v] of [[0.5, 0.08], [0.74, -0.2], [0.8, 0.3], [0.32, -0.08]]) { ellipse(ctx, u * r, v * r, r * 0.07, r * 0.055); ctx.fill(); }
  ctx.restore();
};
// A pizza on a chicken-mince base, from above, round (0, 0): a golden base, tomato, mozzarella that
// bubbles while it's in the oven (`bubble`, 0 to 1), beef pepperoni and a few basil leaves.
const PIZZA_CHEESE = [[-0.35, -0.1, 0.3], [0.25, -0.35, 0.28], [0.3, 0.3, 0.3], [-0.2, 0.42, 0.26], [0, 0, 0.3], [-0.5, -0.45, 0.2], [0.56, -0.05, 0.22]];
const PEPPERONI = [[-0.42, -0.32], [0.33, -0.46], [0.5, 0.2], [-0.1, 0.5], [-0.56, 0.22], [0.1, -0.06]];
const pizza = (r, t = 0, bubble = 0) => {
  ctx.fillStyle = '#e6b06a'; ellipse(ctx, 0, 0, r, r); ctx.fill();
  ctx.strokeStyle = 'rgba(176,112,50,.4)'; ctx.lineWidth = 1; ellipse(ctx, 0, 0, r - 0.8, r - 0.8); ctx.stroke();
  ctx.fillStyle = '#e2593f'; ellipse(ctx, 0, 0, r * 0.84, r * 0.84); ctx.fill();
  ctx.fillStyle = '#fff1c2';
  PIZZA_CHEESE.forEach(([u, v, z], i) => { const k = 1 + bubble * 0.08 * Math.sin(t * 3 + i * 1.7); ellipse(ctx, u * r, v * r, z * r * k, z * r * 0.85 * k); ctx.fill(); });
  for (const [u, v] of PEPPERONI) {
    ctx.fillStyle = '#c2412d'; ellipse(ctx, u * r, v * r, r * 0.16, r * 0.16); ctx.fill();
    ctx.fillStyle = '#9e2f22'; ellipse(ctx, u * r + r * 0.05, v * r + r * 0.04, r * 0.03, r * 0.03); ctx.fill(); ellipse(ctx, u * r - r * 0.05, v * r - r * 0.02, r * 0.025, r * 0.025); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.3)'; ellipse(ctx, u * r - r * 0.05, v * r - r * 0.06, r * 0.05, r * 0.03); ctx.fill();
  }
  ctx.fillStyle = '#5fae4f';
  for (const [u, v, a] of [[0.15, 0.32, 0.6], [-0.3, 0.12, -0.5], [0.42, -0.2, 1.2]]) { ellipse(ctx, u * r, v * r, r * 0.1, r * 0.05, a); ctx.fill(); }
};
// A slice of that pizza, its point at (x, y) and facing `a`.
const pizzaSlice = (x, y, r, a) => {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a);
  ctx.fillStyle = 'rgba(120,80,40,.15)'; ctx.beginPath(); ctx.moveTo(1, 1); ctx.arc(1, 1, r, -0.55, 0.55); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r, -0.55, 0.55); ctx.closePath(); ctx.clip();
  pizza(r);
  ctx.restore();
};
// A slice of maki from above: nori round the outside, rice, and a filling in the middle.
const maki = (x, y, r, riceCol, filling) => {
  ctx.fillStyle = '#2f4b3d'; ellipse(ctx, x, y, r, r); ctx.fill();
  ctx.fillStyle = riceCol; ellipse(ctx, x, y, r * 0.8, r * 0.8); ctx.fill();
  ctx.fillStyle = filling; ellipse(ctx, x, y, r * 0.34, r * 0.34); ctx.fill();
};
// A wedge of kabocha: green skin along its outside curve, orange inside, a few marks from the grill.
const pumpkin = (x, y, s, rot, flat) => {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s * flat);
  ctx.beginPath(); ctx.moveTo(-10, 2); ctx.quadraticCurveTo(0, -10, 10, 2); ctx.quadraticCurveTo(0, -1.5, -10, 2); ctx.closePath();
  ctx.fillStyle = '#f7a64b'; ctx.fill();
  ctx.strokeStyle = '#4f7a46'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(-10, 2); ctx.quadraticCurveTo(0, -10, 10, 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(140,75,30,.55)'; ctx.lineWidth = 1.1;
  for (const px of [-4, 1, 5.5]) { ctx.beginPath(); ctx.moveTo(px - 1.5, -3.5); ctx.lineTo(px + 1.5, 0.5); ctx.stroke(); }
  ctx.restore();
};
// Resting across the pot: what it's stirred, picked out or turned with.
const toolAcross = (draw) => { ctx.save(); ctx.translate(8, -5); ctx.rotate(-0.7); draw(); ctx.restore(); };
const LADLE = () => toolAcross(() => {
  ctx.fillStyle = '#d8a46c'; rrect(ctx, 0, -3, 54, 6, 3); ctx.fill();
  ctx.fillStyle = '#e8bb83'; ellipse(ctx, 0, 0, 8, 6.5); ctx.fill();
});
const CHOPSTICKS = () => toolAcross(() => chopsticks(0));
const CUTTER = () => toolAcross(() => {
  ctx.fillStyle = '#d8a46c'; rrect(ctx, 9, -2.5, 40, 5, 2.5); ctx.fill();
  ctx.fillStyle = '#b9b3c0'; rrect(ctx, 0, -1.5, 11, 3, 1.5); ctx.fill();
  ctx.fillStyle = '#d6d0de'; ellipse(ctx, 0, 0, 7.5, 7.5); ctx.fill();
  ctx.strokeStyle = '#9d96a8'; ctx.lineWidth = 1; ellipse(ctx, 0, 0, 7.5, 7.5); ctx.stroke();
  ctx.fillStyle = '#9d96a8'; ellipse(ctx, 0, 0, 1.6, 1.6); ctx.fill();
});
const SPATULA = () => toolAcross(() => {
  ctx.fillStyle = '#d8a46c'; rrect(ctx, 6, -2.5, 46, 5, 2.5); ctx.fill();
  ctx.fillStyle = '#b9b3c0'; rrect(ctx, -8, -7, 15, 14, 3); ctx.fill();
});
const TONGS = () => toolAcross(() => {
  ctx.strokeStyle = '#b9b3c0'; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-4, -3); ctx.lineTo(40, -1); ctx.moveTo(-4, 3); ctx.lineTo(40, 1); ctx.stroke();
  ctx.fillStyle = '#d8a46c'; rrect(ctx, 32, -3, 16, 6, 3); ctx.fill();
});
const NO_TOOL = () => {};
// How far through a toss or turn they are (0 to 1), or -1 if not tossing; set off every `every` seconds.
let tossAt = -9;
const tossing = (t, len) => { const f = (t - tossAt) / len; return f >= 0 && f < 1 ? f : -1; };
const broth = (inner, outer) => {
  const g = ctx.createRadialGradient(-4, -4, 2, 0, 0, 26);
  g.addColorStop(0, inner); g.addColorStop(1, outer);
  ctx.fillStyle = g; ellipse(ctx, 0, 0, 26, 22); ctx.fill();
};
const pan = (rim, inside) => {
  ctx.fillStyle = rim; ellipse(ctx, 0, 0, 27, 23); ctx.fill();
  ctx.fillStyle = inside; ellipse(ctx, 0, 0, 24, 20); ctx.fill();
};

// Each dish: `pot` is what's cooking (drawn about the pot's middle; `busy` is 1 while they cook),
// `tool` rests across it, `served` is in the bowl at the top of the tray (about its middle, inside a
// radius of 15) and `side` goes with it below. `wet` dishes bubble; `every` sets off a toss or turn.
const DISH = {
  hotpot: {
    wet: true, tool: LADLE,
    pot: () => {
      broth('#ffc08c', '#ef8f5c');
      tofu(-12, -6, 8, 0.3); tofu(10, 8, 7.5, -0.2); tofu(-3, 11, 6.5, 0.6);
      shiitake(9, -9, 5); shiitake(-14, 7, 4.2);
      greens(-2, -12, 7, 3.6, 0.3); greens(16, 1, 6, 3.2, 1.4);
      springOnion([[2, 2], [-8, 2], [5, -3]]);
    },
    served: (t) => {
      ctx.fillStyle = '#f6a26c'; ellipse(ctx, 0, 0, 11.5, 11.5); ctx.fill();
      tofu(-3.5, -3, 5, 0.3); shiitake(4, 3.5, 3); greens(3, -4.5, 4, 2, 0.4);
      steamBubbles(t, 2, 1.8, 'rgba(255,240,220,.9)');
    },
    side: () => chopsticks(0),
  },
  ramen: {
    wet: true, tool: LADLE,
    pot: () => {
      broth('#fde6bf', '#efc285');
      noodles(-17, 13, [-9, -4, 1, 6, 11], 1.4, '#fff1b8', 2);
      softEgg(-12, -6, 0.75); softEgg(-6, 11, 0.75);
      ctx.save(); ctx.translate(13, -8); ctx.rotate(0.25); ctx.fillStyle = '#2e4a3c'; rrect(ctx, -4.5, -6.5, 9, 13, 1.5); ctx.fill(); ctx.restore();
      narutomaki(10, 9, 4.6);
      springOnion([[-1, -2], [4, 3], [-3, 6], [6, -3]]);
    },
    served: () => {
      ctx.fillStyle = '#f6d39e'; ellipse(ctx, 0, 0, 11.5, 11.5); ctx.fill();
      noodles(-8, 7, [-3, 1, 5], 1, '#fff1b8', 1.5);
      softEgg(-4, -5, 0.5);
      ctx.fillStyle = '#2e4a3c'; rrect(ctx, 4, -8, 5, 7, 1); ctx.fill();
      narutomaki(5, 5, 2.8);
      springOnion([[-5, 5], [0, -2]], 1);
    },
    // Chopsticks lifting a few noodles out.
    side: () => {
      chopsticks(-3);
      ctx.strokeStyle = '#fbe7a6'; ctx.lineWidth = 1.5; ctx.lineCap = 'round';
      for (const x of [-4, -1, 2]) { ctx.beginPath(); ctx.moveTo(x, -3); ctx.quadraticCurveTo(x + 2, 1, x, 4); ctx.quadraticCurveTo(x - 2, 6.5, x + 0.5, 8); ctx.stroke(); }
    },
  },
  dumplings: {
    tool: CHOPSTICKS,
    // A bamboo steamer sitting in the pot.
    pot: (t, busy) => {
      ctx.fillStyle = '#e2bd84'; ellipse(ctx, 0, 0, 27, 23); ctx.fill();
      ctx.strokeStyle = '#c39457'; ctx.lineWidth = 2; ellipse(ctx, 0, 0, 25.5, 21.5); ctx.stroke();
      ctx.fillStyle = '#fff4de'; ellipse(ctx, 0, 0, 22, 18); ctx.fill();
      ctx.strokeStyle = 'rgba(195,148,87,.35)'; ctx.lineWidth = 0.8;
      for (const y of [-9, -3, 3, 9]) { ctx.beginPath(); ctx.moveTo(-20, y); ctx.lineTo(20, y); ctx.stroke(); }
      const puff = 1 + busy * Math.sin(t * 2.2) * 0.04;
      for (const [x, y, r] of [[-9, -7, 0.3], [8, -8, -0.4], [-10, 7, -0.2], [9, 7, 0.4], [0, 0, 0]]) dumpling(x, y, puff, r);
    },
    served: () => { dumpling(-4.5, -3, 0.72, 0.3); dumpling(4.5, -2.5, 0.72, -0.3); dumpling(0, 5, 0.72, 0); },
    side: () => {
      soyDish(-6);
      ctx.save(); ctx.translate(9, 0); ctx.rotate(Math.PI / 2); ctx.scale(0.42, 1); chopsticks(0); ctx.restore();
    },
  },
  eggs: {
    wet: true, tool: LADLE,
    // Onsen eggs: eggs in their shells, bobbing in milky spring water.
    pot: (t, busy) => {
      broth('#eefaf6', '#bfe2d8');
      [[-9, -6, 0.4], [8, -7, -0.3], [-7, 8, -0.5], [10, 6, 0.6]].forEach(([x, y, r], i) => egg(x, y + Math.sin(t * 1.6 + i * 1.7) * (0.6 + busy * 0.8), 1, r));
    },
    served: () => {
      ctx.fillStyle = '#f7e2bb'; ellipse(ctx, 0, 0, 11.5, 11.5); ctx.fill();
      softEgg(0, 0, 1);
      springOnion([[-6, -5], [6, 5], [-5, 6]]);
    },
    side: () => { egg(-7, 0, 0.9, 0.3); egg(7, 0, 0.9, -0.3); },
  },
  sushi: {
    tool: NO_TOOL,
    // A bamboo mat over the pot, and a roll being rolled up it, over and over while they cook.
    pot: (t, busy) => {
      ctx.fillStyle = '#d8be86'; rrect(ctx, -24, -19, 48, 38, 4); ctx.fill();
      ctx.strokeStyle = 'rgba(160,125,70,.45)'; ctx.lineWidth = 0.9;
      for (let x = -21; x <= 21; x += 3.5) { ctx.beginPath(); ctx.moveTo(x, -18); ctx.lineTo(x, 18); ctx.stroke(); }
      const p = busy ? (t * 0.22) % 1 : 0.25, rollY = 13 - p * 24;
      ctx.fillStyle = '#2f4b3d'; rrect(ctx, -16, -14, 32, 28, 2); ctx.fill();
      ctx.fillStyle = '#fffdf7'; rrect(ctx, -15, -13, 30, rollY - (-13), 2); ctx.fill();
      if (rollY > -6) {
        ctx.fillStyle = '#ff9fb2'; rrect(ctx, -13, -9, 26, 2.6, 1.3); ctx.fill();
        ctx.fillStyle = '#9fd88a'; rrect(ctx, -13, -6, 26, 2, 1); ctx.fill();
      }
      ctx.fillStyle = '#2a4436'; rrect(ctx, -17, rollY - 4.5, 34, 9, 4.5); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.18)'; rrect(ctx, -15, rollY - 3.4, 30, 2.4, 1.2); ctx.fill();
    },
    // Pastel rolls: white, pink and mint rice round salmon, cucumber and tamago.
    served: () => {
      maki(0, 0, 4.8, '#fffdf7', '#ff9fb2');
      [['#ffe3ec', '#9fd88a'], ['#e6f6df', '#ffb36b'], ['#fffdf7', '#9fd88a'], ['#ffe3ec', '#ffb36b']].forEach(([r, f], i) => {
        const a = (i / 4) * TAU + 0.6; maki(Math.cos(a) * 8.5, Math.sin(a) * 8.5, 4.4, r, f);
      });
    },
    side: () => {
      soyDish(-7);
      ctx.fillStyle = '#9fd36c'; ellipse(ctx, 6, -2, 2.6, 2.2); ctx.fill();
      ctx.fillStyle = '#ffb3c4'; for (const [x, y, r] of [[10, 1, 0.4], [12, -1, -0.3], [9, 3, 1]]) { ellipse(ctx, x, y, 3, 1.8, r); ctx.fill(); }
    },
  },
  curry: {
    wet: true, tool: LADLE,
    pot: () => {
      broth('#eeaa45', '#c9741f');
      for (const [x, y, r] of [[-11, -7, 0.3], [9, 8, -0.4], [-2, 10, 0.8]]) { ctx.save(); ctx.translate(x, y); ctx.rotate(r); ctx.fillStyle = '#f7d98f'; rrect(ctx, -3.5, -3.5, 7, 7, 1.8); ctx.fill(); ctx.restore(); }
      for (const [x, y] of [[8, -9], [-14, 6], [2, -2]]) { ctx.fillStyle = '#f2843c'; ellipse(ctx, x, y, 3.4, 3.4); ctx.fill(); ctx.fillStyle = '#ffb072'; ellipse(ctx, x, y, 1.5, 1.5); ctx.fill(); }
      for (const [x, y, r] of [[-5, -12, 0.2], [14, -1, -0.5]]) { ctx.save(); ctx.translate(x, y); ctx.rotate(r); ctx.fillStyle = '#93593a'; rrect(ctx, -3.5, -3, 7, 6, 2); ctx.fill(); ctx.restore(); }
    },
    // Rice on one side of the plate and curry on the other.
    served: () => {
      ctx.save(); ctx.beginPath(); ctx.arc(0, 0, 13, 0, TAU); ctx.clip();
      ctx.fillStyle = '#e39a3a'; ellipse(ctx, 5, 0, 10, 12); ctx.fill();
      ctx.fillStyle = '#f7d98f'; rrect(ctx, 5, -6, 4.5, 4.5, 1.2); ctx.fill();
      ctx.fillStyle = '#f2843c'; ellipse(ctx, 8, 4, 2.2, 2.2); ctx.fill();
      ctx.restore();
      ctx.fillStyle = '#fffdf6'; ellipse(ctx, -4, 0, 7.5, 9.5); ctx.fill();
      ctx.save(); ctx.translate(-4, 0); rice(6, 8, 18, 'rgba(225,215,195,.8)', 0.8); ctx.restore();
    },
    side: () => {
      spoon(-2, true);
      ctx.fillStyle = '#ffffff'; ellipse(ctx, 11, 0, 4.6, 4.6); ctx.fill();
      ctx.fillStyle = '#e0525e'; ellipse(ctx, 11, 0, 3.2, 3.2); ctx.fill();
    },
  },
  friedrice: {
    tool: SPATULA, every: 1.9,
    // A wok, everything in it tossed up now and then while they cook.
    pot: (t) => {
      pan('#3a3540', '#2f2a35');
      const f = tossing(t, 0.5), lift = f < 0 ? 0 : Math.sin(f * Math.PI) * 7;
      ctx.fillStyle = 'rgba(0,0,0,.18)'; ellipse(ctx, 0, 2, 17, 14); ctx.fill();
      ctx.save(); ctx.translate(0, -lift); ctx.rotate(lift * 0.02); ctx.scale(1 + lift * 0.025, 1 + lift * 0.025);
      ctx.fillStyle = '#f6dca6'; ellipse(ctx, 0, 0, 17, 14); ctx.fill();
      rice(16, 13, 70, '#fffaf0');
      friedBits(15, 12, 26);
      ctx.restore();
    },
    served: () => {
      ctx.fillStyle = '#f6dca6'; ellipse(ctx, 0, 0, 11.5, 11.5); ctx.fill();
      rice(10.5, 10.5, 40, '#fffaf0', 0.8);
      friedBits(10, 10, 16, 0.75);
      springOnion([[-3, -3], [4, 2]], 1);
    },
    side: () => spoon(0, false),
  },
  pumpkin: {
    tool: TONGS, every: 2.6,
    // Wedges of kabocha over little glowing coals, turned now and then.
    pot: (t) => {
      ctx.fillStyle = '#3a3440'; ellipse(ctx, 0, 0, 27, 23); ctx.fill();
      [[-12, -8], [6, -12], [14, 4], [-4, 10], [-15, 6], [3, 0], [10, 13]].forEach(([x, y], i) => {
        const glow = 0.55 + 0.45 * Math.sin(t * 2.3 + i * 1.9);
        ctx.fillStyle = `rgba(255,${120 + Math.round(glow * 60)},70,${(0.5 + glow * 0.4).toFixed(2)})`; ellipse(ctx, x, y, 3.6, 3); ctx.fill();
      });
      ctx.save(); ctx.beginPath(); ctx.ellipse(0, 0, 25, 21, 0, 0, TAU); ctx.clip();
      ctx.strokeStyle = '#7a7183'; ctx.lineWidth = 1.5;
      for (let y = -18; y <= 18; y += 5) { ctx.beginPath(); ctx.moveTo(-26, y); ctx.lineTo(26, y); ctx.stroke(); }
      ctx.restore();
      const f = tossing(t, 0.6), flat = f < 0 ? 1 : Math.max(0.1, Math.abs(Math.cos(f * Math.PI)));
      pumpkin(-8, -6, 1.3, -0.3, flat); pumpkin(9, -3, 1.3, 0.5, flat); pumpkin(-1, 10, 1.3, 0.1, flat);
    },
    served: () => {
      pumpkin(-3, -3, 0.75, -0.4, 1); pumpkin(4, 0, 0.75, 0.6, 1); pumpkin(-1, 6, 0.75, 0.1, 1);
      ctx.fillStyle = 'rgba(255,240,160,.7)'; ellipse(ctx, 1, 1, 4.2, 3.2); ctx.fill();
      ctx.fillStyle = '#fff3a8'; rrect(ctx, -1.5, -1.5, 4.5, 4, 1); ctx.fill();
    },
    side: () => {
      ctx.fillStyle = '#ffffff'; ellipse(ctx, -6, 0, 7, 6); ctx.fill();
      ctx.fillStyle = '#fff3a8'; rrect(ctx, -9.5, -3, 7, 6, 1.5); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.6)'; rrect(ctx, -9, -2.6, 6, 1.6, 0.8); ctx.fill();
      spoon(9, true);
    },
  },
  quesadilla: {
    tool: SPATULA, every: 2.4,
    // In a pan, flipped over now and then while they cook.
    pot: (t) => {
      pan('#3a3540', '#2f2a35');
      const f = tossing(t, 0.6), flat = f < 0 ? 1 : Math.max(0.12, Math.abs(Math.cos(f * Math.PI)));
      ctx.save(); ctx.translate(0, 1.5); ctx.scale(1, flat); quesadilla(0, -9.5, 19); ctx.restore();
    },
    // Wedges round a little dollop of sour cream, with salsa and avocado.
    served: () => {
      for (const a of [-0.3, 1.8, 3.9]) quesadillaWedge(Math.cos(a) * 1.2, Math.sin(a) * 1.2, 13.5, a);
      ctx.fillStyle = '#fffdf6'; ellipse(ctx, 0, 0, 3.6, 3.2); ctx.fill();
      ctx.fillStyle = '#e0523f'; for (const [x, y] of [[-1.2, -0.6], [1.4, 0.8]]) { ellipse(ctx, x, y, 0.9, 0.8); ctx.fill(); }
      ctx.fillStyle = '#9fd36c'; ellipse(ctx, 0.6, -1.4, 1.1, 0.9); ctx.fill();
    },
    // Salsa and guacamole, to dip.
    side: () => {
      for (const [x, col, dot] of [[-7, '#e0523f', '#ffb3a3'], [7, '#9fd36c', '#e8f6d8']]) {
        ctx.fillStyle = '#ffffff'; ellipse(ctx, x, 0, 7, 7); ctx.fill();
        ctx.fillStyle = col; ellipse(ctx, x, 0, 5, 5); ctx.fill();
        ctx.fillStyle = dot; for (const [dx, dy] of [[-1.6, -1], [1.4, 0.6], [-0.2, 1.8]]) { ellipse(ctx, x + dx, dy, 0.8, 0.7); ctx.fill(); }
      }
    },
  },
  pizza: {
    tool: CUTTER,
    // On a round tray in the oven, the cheese bubbling while they cook.
    pot: (t, busy) => {
      pan('#b5aebf', '#cfc8d6');
      pizza(20, t, busy);
    },
    // Three slices, crusts outward.
    served: () => { for (const a of [-1.2, 0.9, 3.0]) pizzaSlice(Math.cos(a) * 1.2, Math.sin(a) * 1.2, 14, a); },
    // A folded napkin and a little dish of chilli flakes.
    side: () => {
      ctx.save(); ctx.translate(-7, 0); ctx.rotate(0.2);
      ctx.fillStyle = '#ffc8d8'; rrect(ctx, -6, -6, 12, 12, 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-6, 6); ctx.lineTo(6, -6); ctx.stroke();
      ctx.restore();
      ctx.fillStyle = '#ffffff'; ellipse(ctx, 8, 0, 5.4, 5.4); ctx.fill();
      ctx.fillStyle = '#d9472f'; for (const [x, y] of [[6.5, -1.5], [9.5, -0.5], [7.5, 1.8], [9.8, 2], [8, -2.6], [6.2, 1]]) { ellipse(ctx, x, y, 0.7, 0.5); ctx.fill(); }
    },
  },
};

// Cooking: a little floating tray with what they've made to share.
const drawTray = (t) => {
  if (tray <= 0.01 || !trayAt) return;
  const bob = Math.sin(t * 1.5) * 1.5;
  ctx.save();
  ctx.globalAlpha = tray;
  ctx.translate(trayAt.x, trayAt.y + bob); ctx.rotate(trayAt.face); ctx.scale(1.2, 1.2);
  softShadow(6, 8, 40, 48, 0.7);
  waterline(0, 26, 40, t, 1.3);
  ctx.fillStyle = '#d9a46c'; rrect(ctx, -24, -38, 48, 76, 10); ctx.fill();
  ctx.fillStyle = '#ecc28d'; rrect(ctx, -20, -34, 40, 68, 8); ctx.fill();
  // A bowl or plate at the top of the tray, and something to go with it below.
  ctx.fillStyle = '#ffffff'; ellipse(ctx, 0, -12, 15, 15); ctx.fill();
  ctx.fillStyle = 'rgba(120,90,80,.1)'; ellipse(ctx, 0, -12, 15, 15); ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(160,120,100,.25)'; ctx.stroke();
  ctx.save(); ctx.translate(0, -12); DISH[dish].served(t); ctx.restore();
  ctx.save(); ctx.translate(0, 19); DISH[dish].side(t); ctx.restore();
  ctx.restore();
};

const sparkle = (s) => {
  const a = Math.max(0, 1 - s.age / 0.7), r = 7 * (0.5 + a * 0.5);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.translate(s.x, s.y); ctx.rotate(s.age * 3);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  for (let i = 0; i < 8; i++) { const ang = (i / 8) * TAU, rr = i % 2 ? r * 0.3 : r; ctx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr); }
  ctx.closePath(); ctx.fill();
  ctx.restore();
};

// A frangipani from above: five waxy petals turning like a pinwheel around a yellow heart.
const frangipani = (c, size, colour) => {
  for (let i = 0; i < 5; i++) {
    c.save();
    c.rotate((i / 5) * TAU);
    c.fillStyle = colour; ellipse(c, size * 0.55, size * 0.12, size * 0.62, size * 0.34, 0.45); c.fill();
    c.strokeStyle = 'rgba(214,170,120,.3)'; c.lineWidth = 0.8; c.stroke();
    c.restore();
  }
  const g = c.createRadialGradient(0, 0, 0, 0, 0, size * 0.55);
  g.addColorStop(0, '#ffc94d'); g.addColorStop(1, 'rgba(255,214,110,0)');
  c.fillStyle = g; ellipse(c, 0, 0, size * 0.55, size * 0.55); c.fill();
};
// An autumn leaf: a pointed oval with a pale vein and a little stem.
const leaf = (c, size, colour) => {
  c.fillStyle = colour;
  c.beginPath();
  c.moveTo(-size, 0);
  c.bezierCurveTo(-size * 0.5, -size * 0.85, size * 0.5, -size * 0.7, size, 0);
  c.bezierCurveTo(size * 0.5, size * 0.7, -size * 0.5, size * 0.85, -size, 0);
  c.fill();
  c.strokeStyle = 'rgba(255,240,210,.55)'; c.lineWidth = 1;
  c.beginPath(); c.moveTo(-size * 0.8, 0); c.lineTo(size * 0.75, 0); c.stroke();
  c.strokeStyle = colour; c.lineWidth = 1.6;
  c.beginPath(); c.moveTo(-size, 0); c.lineTo(-size * 1.3, size * 0.12); c.stroke();
};
const drawFloater = (kind, size, colour) => {
  if (kind === 'frangipani') frangipani(ctx, size, colour);
  else if (kind === 'leaf') leaf(ctx, size * 1.15, colour);
  else flower(ctx, 0, 0, size, colour);
};
const blossom = (b) => {
  ctx.save();
  ctx.globalAlpha = b.alpha;
  ctx.translate(b.x, b.y); ctx.rotate(b.rot);
  drawFloater(season.floater, b.size, b.color);
  ctx.restore();
};
// Something falling toward the water: bigger and further from its shadow the higher it still is.
const fallingThing = (f) => {
  const height = 1 - f.age / f.life, sc = 1 + height * 0.6;
  if (f.kind === 'snow') {
    ctx.globalAlpha = Math.min(1, f.age * 3) * (0.55 + 0.45 * height) * 0.9;
    if (f.size > 3.2) { ctx.fillStyle = 'rgba(120,140,175,.22)'; ellipse(ctx, f.x + 1.2, f.y + 1.6, f.size * sc, f.size * sc); ctx.fill(); }
    ctx.fillStyle = '#ffffff';
    ellipse(ctx, f.x, f.y, f.size * sc, f.size * sc); ctx.fill();
    ctx.globalAlpha = 1;
    return;
  }
  softShadow(f.x + 6 + height * 26, f.y + 8 + height * 34, f.size, f.size, 0.35 * (1 - height * 0.6));
  ctx.save();
  ctx.globalAlpha = Math.min(1, f.age * 2);
  ctx.translate(f.x, f.y); ctx.rotate(f.rot); ctx.scale(sc, sc * (0.75 + 0.25 * Math.cos(f.age * 3 + f.rot)));
  if (f.kind === 'leaf') leaf(ctx, f.size * 1.15, f.colour);
  else { ctx.fillStyle = f.colour; ellipse(ctx, 0, 0, f.size * 0.6, f.size * 0.38); ctx.fill(); }
  ctx.restore();
};
// The sun's out (or it's summer and not grey): glints on the water.
const glinting = () => !weather.kind && !sky.fog && (sky.sun || sky.hot || (seasonName === 'summer' && sky.cloud < 1));
// A rubber duck, from above: yellow, with a little wing, an orange beak and two dot eyes, bobbing.
const drawDuck = (t) => {
  if (!sky.hot) return;
  const bob = Math.sin(t * 2.2) * 0.06;
  softShadow(duck.x + 12, duck.y + 15, 34, 27, 0.6);
  ctx.save();
  ctx.translate(duck.x, duck.y); ctx.rotate(duck.heading + bob); ctx.scale(1.6, 1.6);
  ctx.fillStyle = '#ffd84d';
  ctx.beginPath(); ctx.moveTo(-20, 0); ctx.lineTo(-13, -6); ctx.lineTo(-13, 6); ctx.closePath(); ctx.fill();
  ellipse(ctx, -2, 0, 16, 12); ctx.fill();
  ctx.fillStyle = '#ffe98f'; ellipse(ctx, -4, 0, 9, 7.5); ctx.fill();
  ctx.fillStyle = '#ffd84d'; ellipse(ctx, 12, 0, 8.5, 8.5); ctx.fill();
  ctx.fillStyle = '#ff9a3c'; ellipse(ctx, 21, 0, 4.5, 3.4); ctx.fill();
  ctx.fillStyle = '#3e2818'; ellipse(ctx, 14, -4.2, 1.5, 1.5); ctx.fill(); ellipse(ctx, 14, 4.2, 1.5, 1.5); ctx.fill();
  ctx.fillStyle = 'rgba(255,150,170,.55)'; ellipse(ctx, 11, -6, 2, 1.4); ctx.fill(); ellipse(ctx, 11, 6, 2, 1.4); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.7)'; ellipse(ctx, 9, -3, 2.2, 1.4); ctx.fill();
  ctx.restore();
};
// Cloud shadows on a cloudy day, soft and slow, over the water, the rocks and everything on them.
const drawClouds = () => {
  if (sky.cloud <= 0) return;
  ctx.globalAlpha = 0.62 * sky.cloud;
  for (const c of clouds) for (const p of c.puffs) {
    const r = p.r * c.s;
    ctx.drawImage(cloudSprite, c.x + p.x * c.s - r, c.y + p.y * c.s - r * 0.7, r * 2, r * 1.4);
  }
  ctx.globalAlpha = 1;
};
// Fog: a soft white haze, and thicker mist drifting through it.
const drawMist = (t) => {
  if (!sky.fog) return;
  ctx.fillStyle = 'rgba(255,255,255,.14)'; ctx.fillRect(0, 0, VW, VH);
  for (const m of mist) {
    ctx.globalAlpha = 0.55 + Math.sin(t * 0.3 + m.phase) * 0.15;
    ctx.drawImage(steamSprite, m.x - m.r, m.y - m.r * 0.6, m.r * 2, m.r * 1.2);
  }
  ctx.globalAlpha = 1;
};
// A summer glint: a small four-pointed twinkle that comes and goes.
const glint = (g, t) => {
  const k = Math.sin(((t * g.speed + g.phase) % 1) * Math.PI);
  if (k < 0.05) return;
  const s = 3 + k * 5;
  ctx.globalAlpha = k * 0.85;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(g.x, g.y - s); ctx.lineTo(g.x + s * 0.22, g.y - s * 0.22); ctx.lineTo(g.x + s, g.y); ctx.lineTo(g.x + s * 0.22, g.y + s * 0.22);
  ctx.lineTo(g.x, g.y + s); ctx.lineTo(g.x - s * 0.22, g.y + s * 0.22); ctx.lineTo(g.x - s, g.y); ctx.lineTo(g.x - s * 0.22, g.y - s * 0.22);
  ctx.closePath(); ctx.fill();
  ctx.globalAlpha = 1;
};

const letterAt = (t) => ({ x: LETTER.x + Math.sin(t * 0.4) * 6, y: LETTER.y + Math.cos(t * 0.33) * 5, rot: Math.sin(t * 0.27) * 0.15 });
const drawLetter = (t) => {
  const p = letterAt(t);
  softShadow(p.x + 10, p.y + 12, 44, 40, 0.7);
  ctx.save();
  ctx.translate(p.x, p.y);
  waterline(0, 36, 36, t, 0.7);
  // The lily pad, with its notch.
  ctx.rotate(p.rot + 0.8);
  const g = ctx.createRadialGradient(-8, -8, 4, 0, 0, 40);
  g.addColorStop(0, '#bfe6a4'); g.addColorStop(1, '#86c470');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 38, 0.28, TAU - 0.28); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1.2;
  for (let i = 1; i < 8; i++) {
    const a = 0.28 + (i / 8) * (TAU - 0.56);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 32, Math.sin(a) * 32); ctx.stroke();
  }
  // The envelope, sealed with a heart.
  ctx.rotate(-0.8 - 0.2);
  ctx.fillStyle = 'rgba(80,40,70,.18)'; rrect(ctx, -19, -11, 42, 30, 5); ctx.fill();
  ctx.fillStyle = '#fff4f7'; rrect(ctx, -21, -15, 42, 30, 5); ctx.fill();
  ctx.strokeStyle = '#f3bfd0'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(-19, -13); ctx.lineTo(0, 2); ctx.lineTo(19, -13); ctx.stroke();
  ctx.fillStyle = '#f2729c'; heartPath(ctx, 0, 3, 7); ctx.fill();
  ctx.restore();
  // A twinkle so it gets noticed.
  const tw = Math.max(0, Math.sin(t * 2.2));
  if (tw > 0.05) {
    ctx.save();
    ctx.translate(p.x + 30, p.y - 26); ctx.scale(tw, tw);
    ctx.fillStyle = 'rgba(255,255,255,.95)';
    ctx.beginPath();
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, r = i % 2 ? 2 : 7; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
};

const heart = (h) => {
  const s = h.big ? 9 : 7, a = Math.min(1, h.age * 3) * Math.max(0, 1 - h.age / 1.8);
  ctx.fillStyle = h.grey ? `rgba(150,138,150,${a.toFixed(3)})` : `rgba(242,110,150,${a.toFixed(3)})`;
  heartPath(ctx, h.x, h.y, s);
  ctx.fill();
};

const sleepyZ = (z) => {
  const a = Math.min(1, z.age * 2) * Math.max(0, 1 - z.age / 2.4);
  const grow = 0.7 + 0.3 * Math.min(1, z.age * 2);
  ctx.font = `600 ${(26 * z.s * grow).toFixed(1)}px Fredoka, Figtree, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.globalAlpha = a;
  ctx.save();
  ctx.translate(z.x, z.y); ctx.rotate(z.side * 0.18 + Math.sin(z.age * 2) * 0.08);
  ctx.lineJoin = 'round';
  ctx.lineWidth = 4; ctx.strokeStyle = '#b9a6f0'; ctx.strokeText(z.s > 1 ? 'Z' : 'z', 0, 0);
  ctx.fillStyle = '#ffffff'; ctx.fillText(z.s > 1 ? 'Z' : 'z', 0, 0);
  ctx.restore();
  ctx.globalAlpha = 1;
};
