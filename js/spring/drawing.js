// ---------- Drawing ----------
const mandarinBody = () => {
  const g = ctx.createRadialGradient(-5, -6, 2, 0, 0, 16);
  g.addColorStop(0, '#ffd394'); g.addColorStop(1, '#f2893a');
  ctx.fillStyle = g; ellipse(ctx, 0, 0, 15, 15); ctx.fill();
  ctx.fillStyle = 'rgba(255,236,200,.4)';
  for (let i = 0; i < 6; i++) { ellipse(ctx, Math.cos(i * 2.2) * 8, Math.sin(i * 2.2) * 8, 0.9, 0.9); ctx.fill(); }
  ctx.fillStyle = '#8fcf72'; ellipse(ctx, 5, -6, 6, 3, -0.6); ctx.fill();
  ctx.fillStyle = '#5f9a4a'; ellipse(ctx, 1, -2, 1.8, 1.8); ctx.fill();
};

// Where something meets the water: a soft bright lip that hugs its outline and wobbles a little,
// and now and then a faint ring easing outward. Drawn around the origin of the current transform.
const waterline = (x, rx, ry, t, phase) => {
  ctx.save();
  ctx.translate(x, 0);
  ctx.scale(rx, ry);
  const g = ctx.createRadialGradient(0, 0, 0.82, 0, 0, 1.28);
  g.addColorStop(0, 'rgba(255,255,255,0)');
  g.addColorStop(0.3, 'rgba(255,255,255,.32)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  for (let i = 0; i <= 40; i++) {
    const a = (i / 40) * TAU;
    const w = 1.28 + 0.05 * Math.sin(a * 5 + t * 2.1 + phase) + 0.04 * Math.sin(a * 3 - t * 1.6);
    if (i) ctx.lineTo(Math.cos(a) * w, Math.sin(a) * w); else ctx.moveTo(Math.cos(a) * w, Math.sin(a) * w);
  }
  ctx.fill();
  const k = (t * 0.32 + phase) % 1;
  ctx.strokeStyle = `rgba(255,255,255,${(0.2 * Math.sin(k * Math.PI)).toFixed(3)})`;
  ctx.lineWidth = 1.2 / rx;
  ellipse(ctx, 0, 0, 1.05 + k * 0.55, 1.05 + k * 0.55);
  ctx.stroke();
  ctx.restore();
};

// Each has their own coat: Jonny a deeper chestnut, Ellis a lighter golden brown.
const FUR = {
  Jonny: { main: '#a86f43', rgb: '168,111,67', muzzle: '#ba8255', ear: '#7a4c2c', tuft: '#84552f', deep: '120,76,44' },
  Ellis: { main: '#cc965f', rgb: '204,150,95', muzzle: '#dcaa74', ear: '#9c6a40', tuft: '#a87445', deep: '150,100,58' },
};
const furOf = (c) => FUR[c.name] || FUR.Jonny;

// The body, front at the origin and rump behind: narrow shoulders, round wide hips, like a pear.
const pearBody = (f) => {
  ctx.save();
  ctx.translate(-37, 0); ctx.scale(f, f); ctx.translate(37, 0);
  ctx.beginPath();
  ctx.moveTo(14, 0);
  ctx.bezierCurveTo(14, 17, -2, 22, -24, 28);
  ctx.bezierCurveTo(-52, 37, -91, 38, -91, 0);
  ctx.bezierCurveTo(-91, -38, -52, -37, -24, -28);
  ctx.bezierCurveTo(-2, -22, 14, -17, 14, 0);
  ctx.closePath();
  ctx.restore();
};

// Pyjamas, swimwear, the Christmas jumper, the Lunar New Year top and qipao, the graduation gown and wedding clothes, worn on the back. Each is drawn over the fur, clipped to the body,
// with anything that trails (tails, a train, a veil) outside it.
const moon = (x, y, r, col, base) => {
  ctx.fillStyle = col; ellipse(ctx, x, y, r, r); ctx.fill();
  ctx.fillStyle = base; ellipse(ctx, x + r * 0.45, y - r * 0.35, r * 0.82, r * 0.82); ctx.fill();
};
// A little six-pointed snowflake, stroked in the current colour.
const snowflake = (x, y, r) => {
  ctx.beginPath();
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI + Math.PI / 2; ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); ctx.lineTo(x - Math.cos(a) * r, y - Math.sin(a) * r); }
  ctx.stroke();
};
// The Christmas jumpers: forest green with a red zigzag for Jonny, cherry with a green one for Ellis.
const JUMPER = {
  Jonny: { main: '#5e8a6a', band: '#f3ead9', zig: '#d1544a', flake: '#fffaf2', sleeve: 'rgba(94,138,106,.8)', cuff: 'rgba(243,234,217,.9)' },
  Ellis: { main: '#e3646f', band: '#fff4ec', zig: '#7fb08a', flake: '#fffaf2', sleeve: 'rgba(227,100,111,.8)', cuff: 'rgba(255,244,236,.9)' },
};
// For Lunar New Year: Jonny's top is red silk with gold and little gold plum blossoms; Ellis's
// qipao matches it, with big gold blossoms, gold piping and gold knots.
const LUNAR_TOP = { main: '#d9545b', deep: '#b13c45', gold: '#f2c94c', bloom: '#ffd98a', sleeve: 'rgba(217,84,91,.82)', cuff: 'rgba(242,201,76,.95)' };
// Ellis's qipao matches Jonny's top: the same red, gold trim and gold blossoms.
const QIPAO = { main: LUNAR_TOP.main, deep: LUNAR_TOP.deep, trim: LUNAR_TOP.gold, bloom: LUNAR_TOP.bloom, mid: LUNAR_TOP.gold, knot: LUNAR_TOP.gold, knotMid: LUNAR_TOP.deep, gold: '#ffe08a' };
// For Tết, an áo dài each, in soft silk: Jonny's periwinkle blue with gold brocade rings and gold
// trim, Ellis's sunny yellow with a branch of pink hoa đào (peach blossom), the northern Tết flower, and white trim.
const AODAI = {
  Jonny: { main: '#9db7f0', deep: '#6d8bd6', print: '#f2c94c', trim: '#f2c94c', sleeve: 'rgba(157,183,240,.88)', cuff: 'rgba(242,201,76,.95)' },
  Ellis: { main: '#ffd773', deep: '#e3aa3e', print: '#ffb3c8', mid: '#e0577c', bud: '#f48aa8', twig: '#a8774e', trim: '#fffaf0', sleeve: 'rgba(255,215,115,.88)', cuff: 'rgba(255,250,240,.95)' },
};
// Burmese dress. Jonny: a longyi (paso) checked in soft sea-green, under a crisp cream taikpon jacket.
// Ellis: a pink htamein woven with acheik waves, a fitted cream eingyi blouse and a sheer pink shawl.
const MYANMAR = {
  Jonny: { check: '#9fd2c2', band: 'rgba(78,150,130,.4)', line: 'rgba(255,255,255,.5)', jacket: '#fbf4e6', deep: '#dccbb0', sleeve: 'rgba(251,244,230,.92)', cuff: 'rgba(220,203,176,.95)', leg: 'rgba(159,210,194,.85)', legCuff: 'rgba(95,168,148,.9)' },
  Ellis: { main: '#ffb3c9', deep: '#ee7fa2', cream: '#fff4e6', gold: '#ffd36e', blouse: '#fff8f2', lace: '#efc9cf', shawl: 'rgba(255,205,222,.5)', shawlEdge: 'rgba(238,127,162,.75)', sleeve: 'rgba(255,248,242,.92)', cuff: 'rgba(239,201,207,.95)', leg: 'rgba(255,179,201,.85)', legCuff: 'rgba(238,127,162,.9)' },
};
// Jonny's brocade: a little gold ring with a dot in it.
const medallion = (x, y, r, col) => {
  ctx.strokeStyle = col; ctx.lineWidth = Math.max(0.9, r * 0.32); ellipse(ctx, x, y, r, r); ctx.stroke();
  ctx.fillStyle = col; ellipse(ctx, x, y, r * 0.32, r * 0.32); ctx.fill();
};
// Ellis's peach blossom branch: a thin twig with little sprigs, pink blossoms along it and a few buds.
const peachBranch = (pts, blooms, buds, A, w = 1.6) => {
  ctx.strokeStyle = A.twig; ctx.lineWidth = w; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); ctx.bezierCurveTo(pts[1][0], pts[1][1], pts[2][0], pts[2][1], pts[3][0], pts[3][1]); ctx.stroke();
  for (const [x, y, r] of blooms) plumBlossom(x, y, r, A.print, A.mid);
  ctx.fillStyle = A.bud; for (const [x, y] of buds) { ellipse(ctx, x, y, w > 1 ? 1.8 : 1.2, w > 1 ? 1.8 : 1.2); ctx.fill(); }
};
// A little plum blossom: five round petals and a middle.
const plumBlossom = (x, y, r, petal, mid) => {
  ctx.fillStyle = petal;
  for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU - Math.PI / 2; ellipse(ctx, x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.45, r * 0.45); ctx.fill(); }
  ctx.fillStyle = mid; ellipse(ctx, x, y, r * 0.3, r * 0.3); ctx.fill();
};
// The coil of a hair bun, seen from above: a soft spiral in from its edge.
const bunCoil = (x, y, r, col) => {
  ctx.strokeStyle = col; ctx.lineWidth = Math.max(0.8, r * 0.12); ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i <= 40; i++) { const th = (i / 40) * TAU * 1.6, rr = r * (0.82 - (i / 40) * 0.66); ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(th + 0.6) * rr, y + Math.sin(th + 0.6) * rr); }
  ctx.stroke();
};
// Swimwear: sea-green board shorts with sunny side stripes for Jonny, a coral bikini with white dots for Ellis.
const SWIM = {
  Jonny: { main: '#5fbfb6', deep: '#3f9f97', side: '#ffd36e', leg: 'rgba(95,191,182,.8)', cuff: 'rgba(255,211,110,.95)' },
  Ellis: { main: '#ff9a8b', deep: '#ee7d70' },
};
// A little white hibiscus with a yellow middle, for the board shorts.
const hibiscus = (x, y, r) => {
  ctx.fillStyle = '#fffaf2';
  for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU - Math.PI / 2; ellipse(ctx, x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.5, r * 0.5); ctx.fill(); }
  ctx.fillStyle = '#ffd36e'; ellipse(ctx, x, y, r * 0.3, r * 0.3); ctx.fill();
};
// A little rose in their colour with a leaf, for a buttonhole.
const buttonRose = (x, y, r, wc) => {
  ctx.fillStyle = '#8fcf72'; ellipse(ctx, x - r * 0.9, y + r * 0.7, r * 0.9, r * 0.45, -0.6); ctx.fill();
  ctx.fillStyle = 'rgba(60,40,30,.18)'; ellipse(ctx, x + 0.6, y + 0.8, r, r); ctx.fill();
  ctx.fillStyle = wc.main; ellipse(ctx, x, y, r, r); ctx.fill();
  ctx.strokeStyle = wc.deep; ctx.lineWidth = Math.max(0.8, r * 0.26);
  ctx.beginPath(); ctx.arc(x, y, r * 0.55, 0.4, 4.6); ctx.stroke();
  ctx.beginPath(); ctx.arc(x + r * 0.1, y - r * 0.05, r * 0.22, 2.4, 6.6); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.5)'; ellipse(ctx, x - r * 0.4, y - r * 0.45, r * 0.25, r * 0.18); ctx.fill();
};
// Matching sets have the same stitching in the picker and on their backs.
// Paint upright, with the collar at the top. The caller clips it to the silhouette.
const matchingFabric = (kind, her) => {
  const cream = '#fff4da';
  const band = (y, h, col) => { ctx.fillStyle = col; ctx.fillRect(-50, y, 100, h); };
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (kind === 'yukata') {
    band(-60, 120, her ? '#bb658c' : '#465da2');
    // Cherry blossoms and little scalloped waves on indigo.
    for (let row = -2; row <= 2; row++) {
      for (let col = -2; col <= 2; col++) {
        const x = col * 20 + (row % 2 ? 10 : 0), y = row * 17;
        if (her) flower(ctx, x, y, 6, '#ffe2df');
        else {
          ctx.strokeStyle = '#abcfee'; ctx.lineWidth = 1.5;
          for (const r of [4, 8]) { ctx.beginPath(); ctx.arc(x, y, r, Math.PI, TAU); ctx.stroke(); }
        }
      }
    }
    ctx.strokeStyle = cream; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-17, -38); ctx.lineTo(0, -11); ctx.lineTo(17, -38); ctx.stroke();
    band(-7, 17, '#db854e'); band(-7, 14, '#ffcb70'); band(-2, 2, cream);
    for (const side of [-1, 1]) {
      ctx.fillStyle = '#ffdf89'; ellipse(ctx, side * 8, 1, 10, 8, -side * .3); ctx.fill();
      ctx.fillStyle = '#ef995b'; ellipse(ctx, side * 8, 1, 6, 2, -side * .3); ctx.fill();
    }
    ctx.fillStyle = '#ffb158'; rrect(ctx, -4, -5, 8, 12, 3); ctx.fill();
  } else if (kind === 'overalls') {
    const denim = her ? '#4d998e' : '#517fb3';
    band(-62, 120, cream);
    for (let i = -42; i < 0; i += 9) band(i, 3, her ? '#ffb6a1' : '#e6b55f');
    band(11, 38, denim);
    ctx.fillStyle = denim; rrect(ctx, -22, -13, 44, 36, 6); ctx.fill();
    for (const side of [-1, 1]) {
      ctx.fillStyle = denim; rrect(ctx, side * 15 - 4, -42, 8, 40, 3); ctx.fill();
      ctx.fillStyle = '#ffda72'; ellipse(ctx, side * 15, -7, 3.2, 3.2); ctx.fill();
    }
    ctx.fillStyle = '#ffffff33'; rrect(ctx, -13, -3, 26, 22, 6); ctx.fill();
    ctx.strokeStyle = cream; ctx.lineWidth = 1.4; ctx.setLineDash([2, 3]); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#ff9ca9'; heartPath(ctx, 0, 10, 12); ctx.fill();
  } else {
    const team = her ? '#c94e66' : '#346e69';
    band(-60, 120, team);
    for (const side of [-1, 1]) {
      ctx.fillStyle = cream; ellipse(ctx, side * 36, -28, 14, 32, side * .24); ctx.fill();
    }
    for (const y of [-34, -28, 25, 31]) band(y, 3, cream);
    // Stitched initials, drawn as paths so the tiny jacket needs no font.
    ctx.beginPath();
    if (her) {
      ctx.moveTo(10,-14); ctx.lineTo(-9,-14); ctx.lineTo(-9,13); ctx.lineTo(10,13);
      ctx.moveTo(-8,0); ctx.lineTo(6,0);
    } else {
      ctx.moveTo(-5,-14); ctx.lineTo(12,-14); ctx.moveTo(6,-14); ctx.lineTo(6,5);
      ctx.bezierCurveTo(6,17,-11,17,-11,6);
    }
    ctx.strokeStyle = '#e6a552'; ctx.lineWidth = 10; ctx.stroke();
    ctx.strokeStyle = cream; ctx.lineWidth = 6; ctx.stroke();
  }
};
const wornOnBody = (kind, her, wc) => {
  const clipBody = () => { pearBody(0.97); ctx.clip(); };
  if (kind === 'yukata' || kind === 'overalls' || kind === 'varsity') {
    ctx.save(); clipBody();
    ctx.translate(-46, 0); ctx.rotate(Math.PI / 2);
    ctx.beginPath(); ctx.rect(-42, -54, 84, kind === 'varsity' ? 91 : 98); ctx.clip();
    matchingFabric(kind, her);
    const shade = ctx.createLinearGradient(-34, 0, 34, 0);
    shade.addColorStop(0, '#37284a55'); shade.addColorStop(.42, '#fff7e515'); shade.addColorStop(1, '#37284a55');
    ctx.fillStyle = shade; ctx.fillRect(-40, -54, 80, 100); ctx.restore();
  } else if (kind === 'pjs' && !her) {
    // Jonny's pyjama bottoms: long striped pants with little moons, and a drawstring at the waist.
    ctx.save(); clipBody();
    ctx.fillStyle = '#8e9be0'; ctx.fillRect(-112, -50, 64, 100);
    ctx.strokeStyle = 'rgba(255,255,255,.32)'; ctx.lineWidth = 2.2;
    for (let y = -42; y <= 42; y += 7) { ctx.beginPath(); ctx.moveTo(-112, y); ctx.lineTo(-48, y); ctx.stroke(); }
    for (const [x, y] of [[-60, -17], [-74, 5], [-62, 21], [-84, -9], [-82, 23], [-71, -29]]) moon(x, y, 3, '#ffe08a', '#8e9be0');
    ctx.fillStyle = '#6f7bc4'; ctx.fillRect(-53, -50, 5.5, 100);
    ctx.restore();
    ctx.strokeStyle = '#fffaf2'; ctx.lineWidth = 1.3; ctx.lineCap = 'round';
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(-50, s * 1.5); ctx.quadraticCurveTo(-56, s * 5, -60, s * 3); ctx.stroke(); }
  } else if (kind === 'pjs') {
    // Ellis's pyjamas: a pink top with white dots and buttons, and short pants with little hearts.
    ctx.save(); clipBody();
    ctx.fillStyle = '#ff9fc2'; ctx.fillRect(-112, -50, 64, 100);
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    for (const [x, y] of [[-62, -18], [-76, 4], [-64, 20], [-86, -10], [-84, 22], [-72, -30]]) heartPath(ctx, x, y + 2, 5.5), ctx.fill();
    ctx.fillStyle = '#ffc4da'; ctx.fillRect(-50, -50, 70, 100);
    ctx.fillStyle = 'rgba(255,255,255,.9)';
    for (let x = -46; x < 0; x += 8) for (let y = -36 + ((x / 8) % 2 ? 4 : 0); y <= 36; y += 8) { ellipse(ctx, x, y, 1.5, 1.5); ctx.fill(); }
    ctx.fillStyle = '#fff'; for (let y = -40; y <= 40; y += 5) { ellipse(ctx, -50, y, 2.6, 2.6); ctx.fill(); }
    ctx.restore();
    for (const x of [-24, -34, -44]) { ctx.fillStyle = '#fff'; ellipse(ctx, x, 0, 2.2, 2.2); ctx.fill(); ctx.fillStyle = wc.deep; ellipse(ctx, x, 0, 0.8, 0.8); ctx.fill(); }
  } else if (kind === 'jumper') {
    // A Christmas jumper over the back: knitted ribs down its length, a cream band with a zigzag
    // across the middle, snowflakes, a few dots in their colour, a ribbed hem and a collar.
    const j = JUMPER[her ? 'Ellis' : 'Jonny'];
    ctx.save(); clipBody();
    ctx.fillStyle = j.main; ctx.fillRect(-84, -50, 104, 100);
    ctx.strokeStyle = 'rgba(0,0,0,.06)'; ctx.lineWidth = 1;
    for (let y = -46; y <= 46; y += 4) { ctx.beginPath(); ctx.moveTo(-84, y); ctx.lineTo(20, y); ctx.stroke(); }
    ctx.fillStyle = j.band; ctx.fillRect(-64, -50, 13, 100);
    ctx.strokeStyle = j.zig; ctx.lineWidth = 2.2;
    ctx.beginPath(); for (let y = -50, k = 0; y <= 50; y += 4.5, k++) ctx.lineTo(k % 2 ? -61 : -54, y); ctx.stroke();
    ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fillRect(-84, -50, 7, 100);
    ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = 1;
    for (let y = -46; y <= 46; y += 3) { ctx.beginPath(); ctx.moveTo(-84, y); ctx.lineTo(-77, y); ctx.stroke(); }
    ctx.strokeStyle = j.flake; ctx.lineWidth = 1.5;
    for (const [x, y, r] of [[-38, -14, 5], [-28, 12, 4], [-44, 20, 3.6], [-72, -18, 4], [-72, 14, 4.4], [-34, -30, 3]]) snowflake(x, y, r);
    ctx.fillStyle = wc.main;
    for (const [x, y] of [[-24, -6], [-46, 4], [-36, 28], [-70, -2], [-30, -22]]) { ellipse(ctx, x, y, 1.6, 1.6); ctx.fill(); }
    const g = ctx.createRadialGradient(-44, -14, 2, -44, -14, 34);
    g.addColorStop(0, 'rgba(255,255,255,.16)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(-84, -50, 104, 100);
    ctx.restore();
    ctx.fillStyle = 'rgba(60,40,30,.14)'; rrect(ctx, -26, -18, 9, 38, 4.5); ctx.fill();
    ctx.fillStyle = j.main; rrect(ctx, -27, -19.5, 9, 39, 4.5); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.14)'; ctx.lineWidth = 1;
    for (let y = -16; y <= 16; y += 3) { ctx.beginPath(); ctx.moveTo(-26, y); ctx.lineTo(-19, y); ctx.stroke(); }
  } else if (kind === 'lunartop') {
    // A Lunar New Year top over the back: red silk with little plum blossoms, a gold band at the hem,
    // a soft sheen, gold knot buttons down the middle and a stand-up collar edged in gold.
    const L = LUNAR_TOP;
    ctx.save(); clipBody();
    ctx.fillStyle = L.main; ctx.fillRect(-84, -50, 104, 100);
    ctx.fillStyle = L.gold; ctx.fillRect(-84, -50, 6, 100);
    ctx.fillStyle = L.deep; ctx.fillRect(-78, -50, 1.6, 100);
    for (const [x, y, r] of [[-40, -24, 3.6], [-64, -30, 3.2], [-70, 14, 3.4], [-50, 27, 3.2], [-30, 20, 3], [-56, -10, 2.8], [-38, 36, 2.6]]) plumBlossom(x, y, r, L.bloom, L.gold);
    const g = ctx.createRadialGradient(-44, -14, 2, -44, -14, 34);
    g.addColorStop(0, 'rgba(255,255,255,.2)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(-84, -50, 104, 100);
    ctx.strokeStyle = L.deep; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-20, 0); ctx.lineTo(-78, 0); ctx.stroke();
    ctx.restore();
    ctx.lineCap = 'round';
    for (const x of [-34, -47, -60]) {
      ctx.strokeStyle = L.gold; ctx.lineWidth = 1.7; ctx.beginPath(); ctx.moveTo(x, -5); ctx.lineTo(x, 5); ctx.stroke();
      ctx.fillStyle = L.gold; ellipse(ctx, x, 0, 2, 2); ctx.fill();
      ctx.fillStyle = L.deep; ellipse(ctx, x, 0, 0.8, 0.8); ctx.fill();
    }
    ctx.fillStyle = 'rgba(60,40,30,.14)'; rrect(ctx, -26, -18, 9, 38, 4.5); ctx.fill();
    ctx.fillStyle = L.main; rrect(ctx, -27, -19.5, 9, 39, 4.5); ctx.fill();
    ctx.strokeStyle = L.gold; ctx.lineWidth = 1.5; rrect(ctx, -27, -19.5, 9, 39, 4.5); ctx.stroke();
  } else if (kind === 'qipao') {
    // Ellis's qipao, long over her whole back and matching Jonny's top: red with big gold plum
    // blossoms and little gold dots, piped in gold all round, a gold stand-up collar, and the curved
    // opening sweeping from the collar down to her side, closed with three gold knots.
    const Q = QIPAO;
    ctx.save(); clipBody();
    ctx.fillStyle = Q.main; ctx.fillRect(-112, -50, 132, 100);
    for (const [x, y, r] of [[-44, -18, 6.2], [-70, -8, 5.6], [-62, 20, 5], [-84, 14, 4], [-66, -28, 4.2], [-36, 0, 4]]) plumBlossom(x, y, r, Q.bloom, Q.mid);
    ctx.fillStyle = Q.gold; for (const [x, y] of [[-55, -26], [-80, -2], [-50, 6], [-86, -14], [-76, 28], [-32, -22]]) { ellipse(ctx, x, y, 1, 1); ctx.fill(); }
    const g = ctx.createRadialGradient(-44, -14, 2, -44, -14, 36);
    g.addColorStop(0, 'rgba(255,255,255,.24)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(-112, -50, 132, 100);
    ctx.restore();
    ctx.strokeStyle = Q.trim; ctx.lineWidth = 2.2; pearBody(0.94); ctx.stroke();
    ctx.lineWidth = 1.8; ctx.lineCap = 'round';
    const P = [[-26, 4], [-30, 18], [-40, 24], [-54, 29]];
    ctx.beginPath(); ctx.moveTo(...P[0]); ctx.bezierCurveTo(...P[1], ...P[2], ...P[3]); ctx.stroke();
    // Three round knot buttons spaced along the opening.
    for (const u of [0.22, 0.52, 0.82]) {
      const at = (i) => (1 - u) ** 3 * P[0][i] + 3 * (1 - u) ** 2 * u * P[1][i] + 3 * (1 - u) * u * u * P[2][i] + u ** 3 * P[3][i];
      const x = at(0), y = at(1);
      ctx.fillStyle = Q.deep; ellipse(ctx, x + 0.5, y + 0.7, 2.5, 2.5); ctx.fill();
      ctx.fillStyle = Q.knot; ellipse(ctx, x, y, 2.5, 2.5); ctx.fill();
      ctx.fillStyle = Q.knotMid; ellipse(ctx, x, y, 0.95, 0.95); ctx.fill();
    }
    ctx.fillStyle = 'rgba(60,40,30,.14)'; rrect(ctx, -26, -18, 9, 38, 4.5); ctx.fill();
    ctx.fillStyle = Q.trim; rrect(ctx, -27, -19.5, 9, 39, 4.5); ctx.fill();
    ctx.strokeStyle = Q.deep; ctx.lineWidth = 1.5; rrect(ctx, -27, -19.5, 9, 39, 4.5); ctx.stroke();
  } else if (kind === 'aodai') {
    // An áo dài in soft silk over the whole back (the white trousers show on the back feet): a side slit
    // curving in from each hip as a thin line in the same colour, with a light edge where the back panel
    // lies over it, a silky sheen, a stand-up collar and the opening from the collar across to the side,
    // trimmed in gold (Jonny) or white (Ellis).
    const A = AODAI[her ? 'Ellis' : 'Jonny'];
    ctx.save(); clipBody();
    ctx.fillStyle = A.main; ctx.fillRect(-112, -50, 132, 100);
    // Each slit starts just outside the body, so it comes in from the side with no corner.
    const slit = (k, d) => {
      ctx.moveTo(-30, k * (36 - d)); ctx.quadraticCurveTo(-44, k * (24 - d), -60, k * (23 - d));
      ctx.bezierCurveTo(-80, k * (23.2 - d), -96, k * (23 - d), -112, k * (22.5 - d));
    };
    ctx.lineCap = 'round';
    ctx.globalAlpha = 0.55; ctx.strokeStyle = A.deep; ctx.lineWidth = 1.1; ctx.beginPath(); slit(-1, 0); slit(1, 0); ctx.stroke();
    ctx.globalAlpha = 0.5; ctx.strokeStyle = '#fff'; ctx.lineWidth = 0.9; ctx.beginPath(); slit(-1, 1.3); slit(1, 1.3); ctx.stroke();
    ctx.globalAlpha = 1;
    if (her) {
      peachBranch([[-100, -14], [-82, -4], [-62, 8], [-30, 10]], [[-90, -9, 5.4], [-70, 4, 6.2], [-48, 10, 5.2], [-33, 9, 4.2], [-58, -10, 4.6], [-40, -22, 4.8]], [[-80, -14], [-62, 16], [-28, 2], [-46, 24]], A);
      ctx.strokeStyle = A.twig; ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.moveTo(-66, 6); ctx.quadraticCurveTo(-62, -4, -58, -10); ctx.moveTo(-46, 10); ctx.quadraticCurveTo(-42, -10, -40, -22); ctx.stroke();
      plumBlossom(-58, -10, 4.6, A.print, A.mid); plumBlossom(-40, -22, 4.8, A.print, A.mid);
    } else {
      for (const [x, y] of [[-34, -22], [-34, 22], [-46, 0], [-60, -14], [-60, 14], [-74, 0], [-88, -12], [-88, 12], [-100, 0]]) medallion(x, y, 3.2, A.print);
      ctx.fillStyle = A.print; for (const [x, y] of [[-40, -11], [-40, 11], [-53, -7], [-53, 7], [-67, -7], [-67, 7], [-81, -6], [-81, 6], [-94, -6], [-94, 6]]) { ellipse(ctx, x, y, 0.8, 0.8); ctx.fill(); }
    }
    const g = ctx.createLinearGradient(-90, -40, -30, 30);
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.45, 'rgba(255,255,255,.22)'); g.addColorStop(0.6, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(-112, -50, 132, 100);
    ctx.restore();
    ctx.lineCap = 'round'; ctx.strokeStyle = A.trim; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(-26, 6); ctx.quadraticCurveTo(-28, 16, -36, 24); ctx.stroke();
    for (const [x, y] of [[-27.4, 13], [-31.5, 20]]) { ctx.fillStyle = A.deep; ellipse(ctx, x, y, 1.5, 1.5); ctx.fill(); }
    ctx.fillStyle = 'rgba(60,40,30,.14)'; rrect(ctx, -26, -18, 9, 38, 4.5); ctx.fill();
    ctx.fillStyle = A.main; rrect(ctx, -27, -19.5, 9, 39, 4.5); ctx.fill();
    ctx.strokeStyle = A.trim; ctx.lineWidth = 1.6; rrect(ctx, -27, -19.5, 9, 39, 4.5); ctx.stroke();
  } else if (kind === 'longyi') {
    // Jonny's Burmese clothes: a longyi checked in soft sea-green wrapped round his hips, and a crisp
    // cream taikpon jacket over his shoulders and back, its hem rounded over the longyi, with a
    // stand-up collar.
    const M = MYANMAR.Jonny;
    ctx.save(); clipBody();
    ctx.fillStyle = M.check; ctx.fillRect(-112, -50, 70, 100);
    ctx.fillStyle = M.band;
    for (let x = -110; x < -42; x += 11) ctx.fillRect(x, -50, 4.5, 100);
    for (let y = -49; y < 50; y += 11) ctx.fillRect(-112, y, 70, 4.5);
    ctx.strokeStyle = M.line; ctx.lineWidth = 0.7; ctx.beginPath();
    for (let x = -102; x < -42; x += 11) { ctx.moveTo(x, -50); ctx.lineTo(x, 50); }
    for (let y = -41; y < 50; y += 11) { ctx.moveTo(-112, y); ctx.lineTo(-42, y); }
    ctx.stroke();
    const jacket = (dx) => { ctx.beginPath(); ctx.moveTo(20, -50); ctx.lineTo(-48 + dx, -50); ctx.quadraticCurveTo(-60 + dx, 0, -48 + dx, 50); ctx.lineTo(20, 50); ctx.closePath(); };
    ctx.fillStyle = 'rgba(60,40,30,.14)'; jacket(-2); ctx.fill();
    ctx.fillStyle = M.jacket; jacket(0); ctx.fill();
    ctx.strokeStyle = 'rgba(200,180,150,.4)'; ctx.lineWidth = 1.2;
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(-30, s * 15); ctx.quadraticCurveTo(-42, s * 19, -53, s * 16); ctx.stroke(); }
    ctx.strokeStyle = M.deep; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-26, 0); ctx.lineTo(-55, 0); ctx.stroke();
    const g = ctx.createRadialGradient(-38, -14, 2, -38, -14, 30);
    g.addColorStop(0, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; jacket(0); ctx.fill();
    ctx.strokeStyle = M.deep; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(-48, -50); ctx.quadraticCurveTo(-60, 0, -48, 50); ctx.stroke();
    ctx.restore();
    ctx.fillStyle = 'rgba(60,40,30,.14)'; rrect(ctx, -26, -18, 9, 38, 4.5); ctx.fill();
    ctx.fillStyle = M.jacket; rrect(ctx, -27, -19.5, 9, 39, 4.5); ctx.fill();
    ctx.strokeStyle = M.deep; ctx.lineWidth = 1.4; rrect(ctx, -27, -19.5, 9, 39, 4.5); ctx.stroke();
  } else if (kind === 'htamein') {
    // Ellis's Burmese clothes: a pink htamein wrapped round her hips, woven with acheik, the rippling
    // wave pattern, in cream, deep pink and gold; a fitted cream eingyi blouse with a lacy hem; and a
    // sheer pink shawl draped round her shoulders, its ends falling back along her sides.
    const M = MYANMAR.Ellis;
    ctx.save(); clipBody();
    ctx.fillStyle = M.main; ctx.fillRect(-112, -50, 132, 100);
    for (let i = 0; i < 5; i++) {
      const x0 = -104 + i * 9.5;
      for (const [col, w, off] of [[M.deep, 3.4, 0], [M.cream, 1.4, 0], [M.gold, 0.9, 3.4]]) {
        ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath();
        for (let y = -50; y <= 50; y += 2) { const x = x0 + off + Math.sin(y * 0.4 + i * 1.6) * 3.2; ctx[y === -50 ? 'moveTo' : 'lineTo'](x, y); }
        ctx.stroke();
      }
    }
    const blouse = (dx) => { ctx.beginPath(); ctx.moveTo(20, -50); ctx.lineTo(-44 + dx, -50); ctx.quadraticCurveTo(-53 + dx, 0, -44 + dx, 50); ctx.lineTo(20, 50); ctx.closePath(); };
    ctx.fillStyle = 'rgba(60,40,30,.12)'; blouse(-2); ctx.fill();
    ctx.fillStyle = M.blouse; blouse(0); ctx.fill();
    // The lacy hem: a scalloped edge and a row of little eyelets.
    ctx.strokeStyle = M.lace; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-44, -50); ctx.quadraticCurveTo(-53, 0, -44, 50); ctx.stroke();
    ctx.fillStyle = M.lace;
    for (let y = -40; y <= 40; y += 5) { const u = (y + 50) / 100; ellipse(ctx, -41 - 18 * u * (1 - u), y, 0.8, 0.8); ctx.fill(); }
    // The shawl, sheer over everything: across her shoulders and down along both sides.
    const shawl = () => {
      ctx.beginPath(); ctx.moveTo(-14, -50); ctx.quadraticCurveTo(-46, 0, -14, 50); ctx.lineTo(-30, 50);
      ctx.quadraticCurveTo(-36, 0, -30, -50); ctx.closePath();
      for (const s of [-1, 1]) { ctx.moveTo(-22, s * 50); ctx.quadraticCurveTo(-46, s * 36, -72, s * 46); ctx.lineTo(-72, s * 50); ctx.closePath(); }
    };
    ctx.fillStyle = M.shawl; shawl(); ctx.fill();
    ctx.strokeStyle = M.shawlEdge; ctx.lineWidth = 0.9; ctx.setLineDash([1.4, 2.4]);
    ctx.beginPath(); ctx.moveTo(-14, -50); ctx.quadraticCurveTo(-46, 0, -14, 50); ctx.stroke();
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(-22, s * 50); ctx.quadraticCurveTo(-46, s * 36, -72, s * 46); ctx.stroke(); }
    ctx.setLineDash([]);
    const g = ctx.createRadialGradient(-40, -14, 2, -40, -14, 30);
    g.addColorStop(0, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(-112, -50, 132, 100);
    ctx.restore();
    ctx.fillStyle = 'rgba(60,40,30,.14)'; rrect(ctx, -26, -18, 9, 38, 4.5); ctx.fill();
    ctx.fillStyle = M.blouse; rrect(ctx, -27, -19.5, 9, 39, 4.5); ctx.fill();
    ctx.strokeStyle = M.lace; ctx.lineWidth = 1.4; rrect(ctx, -27, -19.5, 9, 39, 4.5); ctx.stroke();
  } else if (kind === 'trunks') {
    // Jonny's board shorts: shorter than his pyjamas, sea-green with a sunny stripe down each side,
    // little white hibiscus flowers, a waistband and a lace-up tie in his colour.
    ctx.save(); clipBody();
    ctx.fillStyle = SWIM.Jonny.main; ctx.fillRect(-112, -50, 52, 100);
    ctx.fillStyle = SWIM.Jonny.side; ctx.fillRect(-112, -50, 52, 22); ctx.fillRect(-112, 28, 52, 22);
    ctx.fillStyle = '#fffaf2'; ctx.fillRect(-112, -28.8, 52, 1.6); ctx.fillRect(-112, 27.2, 52, 1.6);
    for (const [x, y] of [[-74, -14], [-92, -3], [-76, 13], [-97, 16], [-96, -19]]) hibiscus(x, y, 4.4);
    const g = ctx.createRadialGradient(-80, -12, 2, -80, -12, 28);
    g.addColorStop(0, 'rgba(255,255,255,.18)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(-112, -50, 52, 100);
    ctx.fillStyle = SWIM.Jonny.deep; ctx.fillRect(-64, -50, 5, 100);
    ctx.restore();
    ctx.strokeStyle = wc.main; ctx.lineWidth = 1.5; ctx.lineCap = 'round';
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(-60.5, s * 1.5); ctx.quadraticCurveTo(-67, s * 6, -71, s * 3.5); ctx.stroke(); }
  } else if (kind === 'swimsuit') {
    // Ellis's bikini: coral with white polka dots. The bottoms on her back end with a little bow at
    // each hip; the top's strap goes across her back, tied with a bow in her colour, and two halter
    // strings run up to her neck.
    ctx.save(); clipBody();
    ctx.beginPath();
    ctx.moveTo(-112, -50); ctx.lineTo(-72, -50); ctx.lineTo(-72, -24); ctx.quadraticCurveTo(-62, 0, -72, 24); ctx.lineTo(-72, 50); ctx.lineTo(-112, 50); ctx.closePath();
    ctx.fillStyle = SWIM.Ellis.main; ctx.fill();
    ctx.save(); ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,.9)';
    for (let x = -108, r = 0; x <= -62; x += 7, r++) for (let y = -42 + (r % 2) * 3.5; y <= 42; y += 7) { ellipse(ctx, x, y, 1.6, 1.6); ctx.fill(); }
    ctx.restore();
    ctx.strokeStyle = SWIM.Ellis.deep; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-72, -50); ctx.lineTo(-72, -24); ctx.quadraticCurveTo(-62, 0, -72, 24); ctx.lineTo(-72, 50); ctx.stroke();
    // The top's strap across the back.
    ctx.fillStyle = SWIM.Ellis.main; ctx.fillRect(-30, -50, 6, 100);
    ctx.fillStyle = 'rgba(255,255,255,.9)'; for (let y = -44; y <= 44; y += 6) { ellipse(ctx, -27, y, 1.1, 1.1); ctx.fill(); }
    ctx.restore();
    ctx.strokeStyle = SWIM.Ellis.deep; ctx.lineWidth = 1.3;
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(-26, s * 2); ctx.quadraticCurveTo(-18, s * 9, -11, s * 7); ctx.stroke(); }
    for (const [x, y, r] of [[-27, 0, 1], [-74, -30, 0.7], [-74, 30, 0.7]]) {
      ctx.fillStyle = wc.main; for (const s of [-1, 1]) { ellipse(ctx, x, y + s * 3.6 * r, 2.6 * r, 4 * r, s * 0.4); ctx.fill(); }
      ctx.fillStyle = wc.deep; ellipse(ctx, x, y, 1.8 * r, 1.8 * r); ctx.fill();
    }
  } else if (kind === 'gradgown') {
    // A graduation gown: black over the whole back with soft pleats down it, and a hood in their
    // colour lying down the back from the collar, trimmed in cream with a gold edge at its point.
    ctx.save(); clipBody();
    ctx.fillStyle = GRAD.gown; ctx.fillRect(-112, -50, 132, 100);
    ctx.strokeStyle = 'rgba(255,255,255,.07)'; ctx.lineWidth = 2.4;
    for (const y of [-26, -14, 14, 26]) { ctx.beginPath(); ctx.moveTo(-20, y * 0.8); ctx.quadraticCurveTo(-60, y * 1.05, -100, y * 1.2); ctx.stroke(); }
    const g = ctx.createRadialGradient(-44, -14, 2, -44, -14, 34);
    g.addColorStop(0, 'rgba(255,255,255,.14)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(-112, -50, 132, 100);
    ctx.restore();
    const hood = (dx, dy, w, tip) => {
      ctx.beginPath(); ctx.moveTo(-18 + dx, -w + dy); ctx.quadraticCurveTo(-44 + dx, -w * 1.05 + dy, tip + dx, dy);
      ctx.quadraticCurveTo(-44 + dx, w * 1.05 + dy, -18 + dx, w + dy); ctx.closePath();
    };
    ctx.fillStyle = 'rgba(30,20,40,.3)'; hood(2, 2.5, 17, -66); ctx.fill();
    ctx.fillStyle = wc.main; hood(0, 0, 17, -66); ctx.fill();
    ctx.strokeStyle = '#fffaf2'; ctx.lineWidth = 2; hood(0, 0, 14.5, -61); ctx.stroke();
    ctx.fillStyle = wc.deep; hood(0, 0, 8.5, -48); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.25)'; ellipse(ctx, -34, -9, 6, 2, -0.15); ctx.fill();
    ctx.fillStyle = '#f2c94c'; ellipse(ctx, -64, 0, 2.4, 2.4); ctx.fill();
    ctx.fillStyle = GRAD.fold; rrect(ctx, -27, -19.5, 8, 39, 4); ctx.fill();
  } else if (kind === 'tux') {
    // A black tailcoat: satin lapels, a white shirt with two studs at the collar, a little rose in
    // his colour for a buttonhole, and two soft swallowtails floating out over the back.
    for (const s of [-1, 1]) {
      const tail = (dx, dy) => {
        ctx.beginPath(); ctx.moveTo(-72 + dx, s * 1 + dy);
        ctx.bezierCurveTo(-84 + dx, s * 3 + dy, -98 + dx, s * 5 + dy, -109 + dx, s * 10 + dy);
        ctx.quadraticCurveTo(-106 + dx, s * 16 + dy, -97 + dx, s * 17 + dy);
        ctx.quadraticCurveTo(-84 + dx, s * 18 + dy, -72 + dx, s * 15 + dy); ctx.closePath();
      };
      ctx.fillStyle = 'rgba(30,20,40,.25)'; tail(2, 2.5); ctx.fill();
      ctx.fillStyle = '#2b2733'; tail(0, 0); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.14)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(-76, s * 3); ctx.bezierCurveTo(-86, s * 5, -97, s * 7, -106, s * 11); ctx.stroke();
    }
    ctx.save(); clipBody();
    ctx.fillStyle = '#2b2733'; ctx.fillRect(-80, -50, 100, 100);
    const g = ctx.createRadialGradient(-44, -14, 2, -44, -14, 34);
    g.addColorStop(0, 'rgba(255,255,255,.16)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(-80, -50, 100, 100);
    ctx.strokeStyle = '#17141d'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(-46, 0); ctx.lineTo(-80, 0); ctx.stroke();
    ctx.restore();
    ctx.fillStyle = '#fffaf5'; ctx.beginPath(); ctx.moveTo(-12, -10); ctx.lineTo(-36, 0); ctx.lineTo(-12, 10); ctx.closePath(); ctx.fill();
    for (const s of [-1, 1]) { ctx.fillStyle = '#4a4555'; ctx.beginPath(); ctx.moveTo(-12, s * 10); ctx.lineTo(-36, 0); ctx.lineTo(-28, s * 15); ctx.lineTo(-12, s * 19); ctx.closePath(); ctx.fill(); }
    ctx.fillStyle = '#3a3544'; for (const x of [-19, -25]) { ellipse(ctx, x, 0, 1.2, 1.2); ctx.fill(); }
    buttonRose(-24, 13, 3.2, wc);
  } else if (kind === 'gown') {
    // A wedding dress. A full skirt floats out on the water behind her, with soft folds and a
    // scalloped lace hem; over it a fitted bodice with a little row of pearls down the back, a satin
    // sash in her colour tied in a bow with long tails, and a sheer veil from a pearl comb at the
    // back of her head, drifting very gently.
    const sway = Math.sin(performance.now() / 1100) * 1.4;
    const scallop = (cx, rx, ry, out, n) => {
      ctx.beginPath();
      for (let i = 0; i <= 96; i++) { const a = (i / 96) * TAU, w = Math.abs(Math.sin(a * n / 2)) * out; ctx.lineTo(cx + Math.cos(a) * (rx + w), Math.sin(a) * (ry + w)); }
      ctx.closePath();
    };
    // The skirt.
    ctx.save(); ctx.translate(2, 3); ctx.fillStyle = 'rgba(60,40,50,.13)'; scallop(-80, 43, 45, 2.2, 22); ctx.fill(); ctx.restore();
    const sk = ctx.createRadialGradient(-62, -8, 4, -78, 0, 48);
    sk.addColorStop(0, '#fffefc'); sk.addColorStop(0.65, '#fdf7f6'); sk.addColorStop(1, '#f1e3ea');
    ctx.fillStyle = sk; scallop(-80, 43, 45, 2.2, 22); ctx.fill();
    // Folds fanning out from the waist.
    ctx.lineCap = 'round';
    for (const [a, w] of [[-1.05, 2.6], [-0.62, 2.2], [-0.22, 2.4], [0.22, 2.4], [0.62, 2.2], [1.05, 2.6]]) {
      const ex = -80 - Math.cos(a) * 40, ey = Math.sin(a) * 42;
      ctx.strokeStyle = 'rgba(214,190,204,.38)'; ctx.lineWidth = w;
      ctx.beginPath(); ctx.moveTo(-50, ey * 0.25); ctx.quadraticCurveTo(-66, ey * 0.7 + a * 3, ex, ey); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(-52, ey * 0.25 - 2); ctx.quadraticCurveTo(-68, ey * 0.7 + a * 3 - 2.5, ex + 1, ey - 2.5); ctx.stroke();
    }
    // A band of lace just inside the hem: a scalloped line and a row of little eyelets.
    ctx.strokeStyle = 'rgba(226,196,212,.9)'; ctx.lineWidth = 1.1; scallop(-80, 38.5, 40.5, 1.6, 22); ctx.stroke();
    ctx.fillStyle = 'rgba(226,196,212,.85)';
    for (let i = 0; i < 30; i++) { const a = (i / 30) * TAU; ellipse(ctx, -80 + Math.cos(a) * 41.2, Math.sin(a) * 43.2, 0.9, 0.9); ctx.fill(); }
    // The bodice, fitted over her back, with pearls down the middle.
    ctx.save(); clipBody(); ctx.beginPath(); ctx.rect(-50, -50, 70, 100); ctx.clip();
    const bd = ctx.createLinearGradient(0, -36, 0, 36);
    bd.addColorStop(0, '#f2e6ec'); bd.addColorStop(0.32, '#fffdfb'); bd.addColorStop(0.68, '#fffdfb'); bd.addColorStop(1, '#f2e6ec');
    ctx.fillStyle = bd; ctx.fillRect(-50, -50, 70, 100);
    ctx.strokeStyle = 'rgba(214,190,204,.5)'; ctx.lineWidth = 1.2;
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(-20, s * 8); ctx.quadraticCurveTo(-34, s * 15, -46, s * 13); ctx.stroke(); }
    ctx.restore();
    // A lacy edge where the bodice meets her shoulders.
    ctx.fillStyle = '#fffdfb';
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { ellipse(ctx, -21 - k * 1.2, s * (6 + k * 4.4), 2.6, 2.6); ctx.fill(); }
    for (let x = -24; x >= -42; x -= 4.5) {
      ctx.fillStyle = '#ebdfe6'; ellipse(ctx, x + 0.4, 0.6, 1.5, 1.5); ctx.fill();
      ctx.fillStyle = '#ffffff'; ellipse(ctx, x, 0, 1.5, 1.5); ctx.fill();
    }
    // The sash and its bow, with two tails trailing down the skirt.
    ctx.save(); clipBody();
    ctx.fillStyle = wc.main; ctx.fillRect(-51, -50, 6, 100);
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(-49.5, -50, 1.4, 100);
    ctx.restore();
    for (const s of [-1, 1]) {
      ctx.fillStyle = wc.deep;
      ctx.beginPath(); ctx.moveTo(-48, s * 2); ctx.quadraticCurveTo(-62, s * (6 + sway), -76, s * (9 + sway));
      ctx.lineTo(-73, s * (12.5 + sway)); ctx.lineTo(-78.5, s * (14 + sway)); ctx.quadraticCurveTo(-63, s * (11 + sway), -48, s * 6); ctx.closePath(); ctx.fill();
    }
    for (const s of [-1, 1]) {
      ctx.fillStyle = 'rgba(60,40,50,.14)'; ellipse(ctx, -46.5, s * 7 + 1, 5, 7.5, s * 0.35); ctx.fill();
      ctx.fillStyle = wc.main; ellipse(ctx, -47.5, s * 7, 5, 7.5, s * 0.35); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.ellipse(-47.5, s * 7, 2.8, 5, s * 0.35, s > 0 ? 3.6 : -0.6, s > 0 ? 5.4 : 1.2); ctx.stroke();
    }
    ctx.fillStyle = wc.deep; ellipse(ctx, -47.5, 0, 3, 3.4); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.5)'; ellipse(ctx, -48.5, -1, 1, 0.8); ctx.fill();
    // The veil: sheer tulle from the comb, over everything, its edge softly gathered.
    const veil = (grow) => {
      ctx.beginPath(); ctx.moveTo(-16, -11 * grow);
      ctx.bezierCurveTo(-40, -30 * grow - sway, -86, -36 * grow - sway, -104, -20 * grow);
      ctx.quadraticCurveTo(-114 - sway, 0, -104, 20 * grow);
      ctx.bezierCurveTo(-86, 36 * grow + sway, -40, 30 * grow + sway, -16, 11 * grow); ctx.closePath();
    };
    ctx.save(); ctx.translate(1, 1.6); ctx.strokeStyle = 'rgba(190,160,185,.32)'; ctx.lineWidth = 2.2; veil(1); ctx.stroke(); ctx.restore();
    ctx.fillStyle = 'rgba(250,246,255,.42)'; veil(1); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.2)'; veil(0.7); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = 1.3; veil(1); ctx.stroke();
    ctx.strokeStyle = 'rgba(214,190,210,.6)'; ctx.lineWidth = 0.9; ctx.setLineDash([1.2, 2.6]); veil(0.93); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(255,255,255,.95)';
    for (const [x, y, r] of [[-62, -22, 1.1], [-88, 10, 1], [-100, -8, 1.2], [-54, 20, 0.9], [-78, -28, 0.9], [-96, 24, 0.8]]) { ellipse(ctx, x, y, r, r); ctx.fill(); }
    // The pearl comb that holds it.
    for (const y of [-7, -3.5, 0, 3.5, 7]) {
      ctx.fillStyle = '#e8dce4'; ellipse(ctx, -16.4, y + 0.6, 1.9, 1.9); ctx.fill();
      ctx.fillStyle = '#fffaf5'; ellipse(ctx, -17, y, 1.9, 1.9); ctx.fill();
    }
  }
};
// Sleeves and trouser legs on the feet under the water.
const legWear = (kind, her, hind, side) => {
  const sleeve = (col, cuff, end) => {
    ctx.fillStyle = col; rrect(ctx, -7, side > 0 ? -8 : -end, 14, 8 + end, 5); ctx.fill();
    ctx.fillStyle = cuff; rrect(ctx, -7.4, side > 0 ? end - 2.5 : -end - 0.5, 14.8, 3, 1.5); ctx.fill();
  };
  if (kind === 'yukata' && !hind) sleeve(her ? '#bb658ccc' : '#465da2cc', '#ffe6ba', 7);
  else if (kind === 'varsity' && !hind) sleeve('#fff4daca', her ? '#c94e66' : '#346e69', 8);
  else if (kind === 'overalls' && hind) sleeve(her ? '#4d998ecc' : '#517fb3cc', '#d2eee7', 3);
  else if (kind === 'pjs' && !her && hind) sleeve('rgba(142,155,224,.8)', 'rgba(111,123,196,.9)', 8);
  else if (kind === 'pjs' && her) sleeve(hind ? 'rgba(255,159,194,.8)' : 'rgba(255,196,218,.8)', 'rgba(255,255,255,.85)', hind ? 1 : 0);
  else if (kind === 'tux') sleeve('rgba(43,39,51,.75)', hind ? 'rgba(43,39,51,.85)' : 'rgba(255,250,245,.9)', 8);
  else if (kind === 'trunks' && hind) sleeve(SWIM.Jonny.leg, SWIM.Jonny.cuff, 1);
  else if (kind === 'gradgown') sleeve('rgba(47,43,54,.78)', hind ? 'rgba(47,43,54,.85)' : 'rgba(58,53,68,.9)', 9);
  else if (kind === 'jumper' && !hind) { const j = JUMPER[her ? 'Ellis' : 'Jonny']; sleeve(j.sleeve, j.cuff, 8); }
  else if (kind === 'lunartop' && !hind) sleeve(LUNAR_TOP.sleeve, LUNAR_TOP.cuff, 8);
  else if (kind === 'aodai' && !hind) { const A = AODAI[her ? 'Ellis' : 'Jonny']; sleeve(A.sleeve, A.cuff, 9); }
  // Long jacket or blouse sleeves in front; behind, the longyi or htamein falls to the ankles.
  else if (kind === 'longyi' || kind === 'htamein') { const M = MYANMAR[her ? 'Ellis' : 'Jonny']; if (hind) sleeve(M.leg, M.legCuff, 6); else sleeve(M.sleeve, M.cuff, 9); }
  else if (kind === 'aodai') {
    // The áo dài's wide white silk trousers on the back feet: soft and rounded, with a curved hem
    // the toes peep out from, seen through the water like the feet are.
    const s = side;
    ctx.fillStyle = 'rgba(255,252,246,.62)';
    ctx.beginPath(); ctx.moveTo(-7.5, -s * 7);
    ctx.quadraticCurveTo(-10.5, s, -9, s * 7.6); ctx.quadraticCurveTo(-8.2, s * 10.2, -4.6, s * 10);
    ctx.quadraticCurveTo(0, s * 11.2, 4.6, s * 10); ctx.quadraticCurveTo(8.2, s * 10.2, 9, s * 7.6);
    ctx.quadraticCurveTo(10.5, s, 7.5, -s * 7); ctx.quadraticCurveTo(0, -s * 9.5, -7.5, -s * 7); ctx.fill();
    ctx.strokeStyle = 'rgba(226,210,190,.75)'; ctx.lineWidth = 1.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-6.6, s * 8.6); ctx.quadraticCurveTo(0, s * 10.2, 6.6, s * 8.6); ctx.stroke();
  }
};

const capyUnderwater = (c, t, look) => {
  const fur = furOf(c), dress = (look || outfitOf(c.name)).body, her = c.tag === '#ffc2d5', wc = wearColours(c.tag);
  ctx.save();
  ctx.translate(c.x, c.y); ctx.rotate(c.a); ctx.scale(c.k, c.k);
  // Four feet paddling under the water while they swim, front and back taking turns, and still at rest.
  // How hard (c.paddle) and how far through a stroke (c.stroke) are kept up to date as they move.
  const paddle = c.paddle || 0;
  [-62, -2].forEach((lx, i) => {
    for (const side of [-1, 1]) {
      const stroke = (c.stroke || 0) + c.phase + i * Math.PI + (side > 0 ? Math.PI / 2 : 0);
      const swing = Math.sin(stroke) * 7 * paddle;
      ctx.save();
      ctx.translate(lx + swing, side * (i ? 25 : 31));
      ctx.rotate(side * (0.35 + Math.cos(stroke) * 0.35 * paddle));
      ctx.fillStyle = `rgba(${fur.deep},.45)`; ellipse(ctx, 0, side * 4, 6.5, 8.5); ctx.fill();
      ctx.fillStyle = `rgba(${fur.deep},.32)`;
      for (const toe of [-3.6, 0, 3.6]) { ellipse(ctx, toe, side * 11.5, 2.3, 2.3); ctx.fill(); }
      if (dress) legWear(dress, her, i === 0, side);
      ctx.restore();
    }
  });
  // The part under the water, soft and blurred.
  ctx.fillStyle = `rgba(${fur.deep},.42)`; pearBody(1.06); ctx.fill();
  // Where the back meets the water.
  waterline(-38, 48, 25, t, c.phase + 1.3);
  // The back above the water: the same fur as the head, fading out into the water at its edges.
  for (let i = 0; i < 7; i++) { ctx.fillStyle = `rgba(${fur.rgb},${i < 6 ? 0.16 : 0.75})`; pearBody(0.97 - i * 0.022); ctx.fill(); }
  // A darker stripe down the spine, little strokes of fur, and soft light along the back.
  ctx.lineCap = 'round';
  for (const [w, a] of [[10, 0.08], [6, 0.1], [3, 0.12]]) {
    ctx.strokeStyle = `rgba(${fur.deep},${a})`; ctx.lineWidth = w;
    ctx.beginPath(); ctx.moveTo(-72, 0); ctx.quadraticCurveTo(-42, 1, -12, 0); ctx.stroke();
  }
  ctx.strokeStyle = `rgba(${fur.deep},.35)`; ctx.lineWidth = 1.5;
  for (const [x, y] of [[-72, -16], [-58, -22], [-44, -22], [-30, -18], [-66, 16], [-52, 22], [-38, 21], [-24, 16]]) {
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x - 3, y * 1.08, x - 6, y * 1.02); ctx.stroke();
  }
  const shine = ctx.createRadialGradient(-44, -13, 2, -44, -13, 30);
  shine.addColorStop(0, 'rgba(255,238,210,.42)'); shine.addColorStop(1, 'rgba(255,238,210,0)');
  ctx.fillStyle = shine; pearBody(0.82); ctx.fill();
  if (dress) wornOnBody(dress, her, wc);
  ctx.restore();
};

const capyHead = (c, t, look) => {
  ctx.save();
  ctx.translate(c.x, c.y);
  if (!look) idleSpring.lean(c);
  ctx.rotate(c.a); ctx.scale(c.k, c.k);
  // The water only meets the head round the front: behind it is the back.
  ctx.save(); ctx.beginPath(); ctx.rect(-4, -70, 120, 140); ctx.clip();
  waterline(10, 30, 24, t, c.phase);
  ctx.restore();
  // Cooking: a little sway, and now and then a lean forward to take a bite from the tray.
  if (activity === 'cook' && c.snug) ctx.translate(Math.sin(t * 3.2 + c.phase) * 1.5 + biteLean(c, t) * 13, 0);
  const gaming = activity === 'game' && c.snug;
  if (gaming) { ctx.translate(0, gameLean(t) * 3.5); ctx.rotate(gameLean(t) * 0.07); }
  // At the gym the head pushes up out of the water with every lift.
  const lift = activity === 'gym' && c.snug ? repLift(c, t) : 0;
  const boing = Math.sin(c.squish * Math.PI) * 0.08;
  // Asleep, each breathes slowly in and out.
  const breath = activity === 'nap' ? Math.sin(t * 1.4 + c.phase) * 0.025 * (c.rest || 0) : 0;
  ctx.scale((1 + boing) * (1 + lift * 0.05 + breath), (1 - boing) * (1 + lift * 0.05 + breath));
  const worn = look || outfitOf(c.name), fur = furOf(c);
  // At some festivals a bare neck wears something too (a garland of flowers at Songkran).
  wornAtNeck(look ? worn.neck : worn.neck || festivalNeck(), c.tag);
  for (const s of [-1, 1]) {
    ctx.fillStyle = fur.ear; ellipse(ctx, -12, s * 20, 6.5, 4.8); ctx.fill();
    ctx.fillStyle = '#f2a7b6'; ellipse(ctx, -12, s * 20, 3.4, 2.5); ctx.fill();
  }
  const puff = look ? 0 : springPlay.chew(c, t);
  if (puff) ctx.scale(1 - .04 * puff, 1 + .15 * puff);
  ctx.fillStyle = fur.main; rrect(ctx, -18, -21, 56, 42, 19); ctx.fill();
  ctx.fillStyle = fur.muzzle; ellipse(ctx, 27, 0, 13, 18); ctx.fill();
  // Soft light across the top of the head, fading out rather than a hard-edged patch.
  const sheen = ctx.createRadialGradient(2, -9, 2, 2, -9, 30);
  sheen.addColorStop(0, 'rgba(255,232,200,.3)'); sheen.addColorStop(1, 'rgba(255,232,200,0)');
  ctx.fillStyle = sheen; rrect(ctx, -18, -21, 56, 42, 19); ctx.fill();
  // A little tuft of hair on top.
  ctx.strokeStyle = fur.tuft; ctx.lineWidth = 2; ctx.lineCap = 'round';
  for (const s of [-1, 0, 1]) { ctx.beginPath(); ctx.moveTo(-9, s * 4); ctx.quadraticCurveTo(-3, s * 5.5, 0, s * 3); ctx.stroke(); }
  // Given a frangipani: it's tucked behind an ear while the flowers last.
  if (!look) earFlower(c);
  if (activity === 'gym' && c.snug) {
    // A sweatband in their colour.
    ctx.fillStyle = c.tag; rrect(ctx, -2, -22.5, 7.5, 45, 3.5); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(1.75, -20); ctx.lineTo(1.75, 20); ctx.stroke();
  }
  ctx.fillStyle = '#5a3a26'; rrect(ctx, 33, -10, 7, 20, 3.5); ctx.fill();
  // Closed while snuggled or napping, and squeezed shut at the top of a lift; open to watch the pot,
  // play a game or between reps. Jonny is the dreamy one: his are shut the rest of the time, except
  // for a moment when something nice happens (a tap, a heart), then they drift closed again.
  // How open they are eases toward that, quickly opening and gently closing (snapping shut for a lift),
  // so they never jump from one to the other.
  const busy = c.snug && (activity === 'cook' || activity === 'gym' || activity === 'game');
  const wake = c.eyes !== 'closed' || busy ? 1 : clamp((c.happy - 0.05) / 0.35, 0, 1);
  const want = lift >= 0.7 || (c.snug && !busy) ? 0 : wake;
  const since = clamp(t - (c.eyeAt ?? t), 0, 0.1); c.eyeAt = t;
  if (reduce || c.eyeOpen == null) c.eyeOpen = want;
  const speed = want > c.eyeOpen ? 8 : lift >= 0.7 ? 14 : 2.6;
  c.eyeOpen += (want - c.eyeOpen) * (1 - Math.exp(-speed * since));
  // The open eye fades in over the sleepy closed curve as it opens, and back out as it closes.
  const shown = clamp((c.eyeOpen - 0.08) / 0.32, 0, 1);
  // A quick, natural blink every seven seconds or so.
  const local = (t + c.phase) % 7;
  const blink = local < 0.16 ? 1 - Math.sin((local / 0.16) * Math.PI) * 0.9 : 1;
  for (const s of [-1, 1]) {
    ctx.fillStyle = `rgba(255,140,170,${0.5 + 0.4 * c.happy})`;
    ellipse(ctx, 19, s * 17, 5 + c.happy * 1.5, 3.2); ctx.fill();
    ctx.save();
    if (shown < 1) {
      ctx.globalAlpha *= 1 - shown;
      ctx.strokeStyle = '#3e2818'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(7, s * 13.5); ctx.quadraticCurveTo(11, s * 16.5, 15, s * 13.5); ctx.stroke();
      ctx.restore(); ctx.save();
    }
    if (shown > 0) {
      const open = Math.max(0.15, c.eyeOpen) * blink;
      ctx.globalAlpha *= shown;
      ctx.fillStyle = '#2e1d12'; ellipse(ctx, 11, s * 14.5, 2.8, 2.8 * open); ctx.fill();
      if (open > 0.45) { ctx.globalAlpha *= clamp((open - 0.45) / 0.3, 0, 1); ctx.fillStyle = '#fff'; ellipse(ctx, 12, s * 14.5 - 1, 0.9, 0.9); ctx.fill(); }
    }
    ctx.restore();
  }
  if (activity === 'gym' && c.snug) {
    // A little dumbbell held overhead: it looks bigger as it comes up toward us, and its shadow falls further away.
    const sc = 0.78 + lift * 0.42, off = 4 + lift * 10;
    ctx.save();
    ctx.rotate(-c.a);
    softShadow(off, off * 1.3, 20 * sc, 20 * sc, 0.55);
    ctx.restore();
    ctx.save();
    // Held back over the crown so their faces still show.
    ctx.translate(-12, 0); ctx.scale(sc, sc);
    ctx.fillStyle = '#a9a3b3'; rrect(ctx, -2.4, -18, 4.8, 36, 2.4); ctx.fill();
    for (const s of [-1, 1]) {
      ctx.fillStyle = c.tag; rrect(ctx, -8, s * 18 - 5, 16, 10, 3.5); ctx.fill();
      ctx.strokeStyle = 'rgba(80,60,110,.3)'; ctx.lineWidth = 1.4; rrect(ctx, -8, s * 18 - 5, 16, 10, 3.5); ctx.stroke();
    }
    ctx.restore();
  }
  if (gaming) {
    // The controller in their colour, tipped into the turns and jiggling as the buttons get mashed.
    ctx.save();
    ctx.translate(CONTROLLER_REACH + Math.sin(t * 31 + c.phase) * 0.5, Math.sin(t * 23 + c.phase * 2) * 0.5);
    softShadow(3, 4, 20, 13, 0.6);
    ctx.rotate(Math.PI / 2 + gameLean(t) * 0.3);
    ctx.scale(0.82, 0.82);
    gamepad(ctx, c.tag);
    ctx.restore();
  }
  // Something on their head, seen from above like the rest of them, so it turns with the head. On a
  // birthday it's a party hat whatever else is on. At Christmas a bare head gets a Christmas hat (and
  // at Easter bunny ears, at Halloween a witch's hat); on the anniversary it's a party hat, unless
  // it's one of those, which win (the cake and the bunting are still there for the anniversary). It
  // all comes off for the gym, where the dumbbell goes overhead.
  // Up in the air: flying goggles, whatever else is on.
  const face = !look && airborne(c.name) ? 'goggles' : worn.face;
  if (face) wornOnFace(face, c.tag);
  const seasonHat = festive ? 'santa' : festivalHat();
  const wear = look ? look.head : activity === 'gym' && c.snug ? null : party && (party.kind === 'birthday' || !seasonHat) ? 'party' : worn.head || seasonHat;
  if (wear) {
    // Which way is up the screen, in the head's own frame, for the tall hats to lean.
    hatUp = { x: -Math.sin(c.a), y: -Math.cos(c.a) };
    wornOnHead(wear, c.tag);
  }
  // The tower: each mandarin higher up sits closer to us, so it looks a little bigger, leans up the
  // screen whichever way the capybara faces (so every layer shows), and sways more.
  ctx.translate(-2, 0);
  const up = { x: -Math.sin(c.a), y: -Math.cos(c.a) };
  c.stack.forEach((item, i) => {
    const level = i + 1, lift = 1 - item.drop;
    const sway = Math.sin(t * 1.8 + level * 0.8 + c.phase) * level * (c.toppleAt ? 2.6 : 1.3);
    const rise = (level - 1) * 6.5;
    ctx.save();
    ctx.translate(up.x * rise + sway, up.y * rise + sway * 0.5);
    softShadow(3, 4, 13, 13, 0.8 * item.drop);
    ctx.globalAlpha = 0.35 + 0.65 * item.drop;
    const sc = (0.62 + level * 0.1) * (1 + lift * 0.9);
    ctx.rotate(item.rot);
    ctx.scale(sc, sc);
    mandarinBody();
    ctx.restore();
  });
  ctx.restore();
};

const nameTag = (c, t) => {
  const left = c.tagUntil - t;
  if (left <= 0) return;
  // Pops in, then fades out over its last half second, however long it's up for.
  const shown = Math.max(0, t - c.tagFrom), pop = Math.min(1, shown / 0.18), fade = Math.min(1, left / 0.5);
  const h = toView(headPoint(c));
  const fs = Math.min(30, 12.5 * pondPerPx);
  ctx.font = `600 ${fs.toFixed(1)}px Fredoka, Figtree, sans-serif`;
  const w = ctx.measureText(c.name).width + fs * 1.1, hgt = fs * 1.55;
  const x = h.x - w / 2, y = h.y + 42 * c.k - (1 - pop) * 8;
  ctx.globalAlpha = 0.94 * fade * pop;
  ctx.fillStyle = c.tag;
  rrect(ctx, x, y, w, hgt, hgt / 2); ctx.fill();
  ctx.globalAlpha = fade * pop;
  ctx.fillStyle = c.tagInk;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(c.name, h.x, y + hgt / 2 + fs * 0.04);
  ctx.globalAlpha = 1;
};

// On my way, in the pond: whoever's on a train has a little ticket saying how long until they're
// in, floating over them on a string like a balloon. When the train gets in, it pops off in a sparkle.
const tickets = {};
const ticketPath = (x0, y0, w, h, stub) => {
  const r = h * 0.2, n = h * 0.16, xs = x0 + stub, x1 = x0 + w, y1 = y0 + h;
  ctx.beginPath();
  ctx.moveTo(x0 + r, y0); ctx.lineTo(xs - n, y0); ctx.arc(xs, y0, n, Math.PI, 0, true);
  ctx.lineTo(x1 - r, y0); ctx.arcTo(x1, y0, x1, y0 + r, r); ctx.lineTo(x1, y1 - r); ctx.arcTo(x1, y1, x1 - r, y1, r);
  ctx.lineTo(xs + n, y1); ctx.arc(xs, y1, n, 0, Math.PI, true);
  ctx.lineTo(x0 + r, y1); ctx.arcTo(x0, y1, x0, y1 - r, r); ctx.lineTo(x0, y0 + r); ctx.arcTo(x0, y0, x0 + r, y0, r);
  ctx.closePath();
};
// A flight's ticket: when it leaves (or "boarding"), how long is left in the air, then "landed!".
const airTicket = (name) => {
  const f = airNow(name);
  if (!f || f.phase === 'cancelled' || f.phase === 'diverted') return null;
  const now = Date.now();
  if (f.phase === 'landed') return now - f.arr.at < 20 * 60e3 ? { key: `${f.number}:${f.date}`, done: true, text: 'landed!' } : null;
  if (f.phase === 'flying') return { key: `${f.number}:${f.date}`, done: false, text: stayLeft(f.arr.at - now), far: clamp((now - f.dep.at) / Math.max(1, f.arr.at - f.dep.at), 0, 1) };
  if (f.dep.at - now > 6 * 3600e3) return null;
  return { key: `${f.number}:${f.date}`, done: false, text: f.phase === 'boarding' ? 'boarding' : f.dep.at - now < 60 * 60e3 ? `in ${Math.max(1, minsUntil(f.dep.at))} min` : flyClock(f.dep.at) };
};
// A little plane, nose to the right, r from the middle to the nose.
const planePath = (g, r) => {
  g.beginPath();
  g.moveTo(r, 0);
  g.quadraticCurveTo(r * 0.9, -r * 0.16, r * 0.55, -r * 0.16);
  g.lineTo(r * 0.12, -r * 0.16); g.lineTo(-r * 0.32, -r * 0.92); g.lineTo(-r * 0.56, -r * 0.92); g.lineTo(-r * 0.3, -r * 0.16);
  g.lineTo(-r * 0.7, -r * 0.16); g.lineTo(-r * 0.9, -r * 0.5); g.lineTo(-r * 1.04, -r * 0.5); g.lineTo(-r * 0.92, 0);
  g.lineTo(-r * 1.04, r * 0.5); g.lineTo(-r * 0.9, r * 0.5); g.lineTo(-r * 0.7, r * 0.16);
  g.lineTo(-r * 0.3, r * 0.16); g.lineTo(-r * 0.56, r * 0.92); g.lineTo(-r * 0.32, r * 0.92); g.lineTo(r * 0.12, r * 0.16);
  g.lineTo(r * 0.55, r * 0.16); g.quadraticCurveTo(r * 0.9, r * 0.16, r, 0);
  g.closePath();
};
const travelTicket = (c, t) => {
  const w = travel.way(c.name), st = tickets[c.name] || (tickets[c.name] = {});
  const air = airTicket(c.name);
  if (!air && (!w || !w.from)) { st.key = null; return; }
  const live = air ? null : liveWay(w);
  if (live?.cancelled) return;
  const key = air ? air.key : `${w.from}:${w.to}:${w.leaves}`, m = air ? (air.done ? 0 : 1) : minsUntil(live.arrives);
  // Already in when it's first seen (the app was opened after): nothing to pop.
  if (st.key !== key) Object.assign(st, { key, from: t, popAt: m <= 0 ? -1 : 0, burst: false });
  if (st.popAt === -1 || (st.popAt && t - st.popAt > 0.6)) return;
  const fs = Math.min(26, 11 * pondPerPx), text = air ? air.text : m >= 60 ? clock(live.arrives) : m > 0 ? `${m} min` : 'here!';
  ctx.font = `600 ${fs.toFixed(1)}px Fredoka, Figtree, sans-serif`;
  const stub = fs * 1.55, tw = stub + ctx.measureText(text).width + fs * 1.05, th = fs * (air && air.far !== undefined ? 2 : 1.75);
  // Floating just over her back on a little string, whichever way she's facing (or just under,
  // when she's up against the top of the pond). The middle of her, nose to tail, and how far she
  // reaches up or down the screen from there.
  const mid = toView({ x: c.x - Math.cos(c.a) * 25 * c.k, y: c.y - Math.sin(c.a) * 25 * c.k });
  const reach = Math.hypot(70 * Math.sin(c.a), 36 * Math.cos(c.a)) * c.k;
  const lift = reach + 9 * c.k + th / 2, bob = Math.sin(t * 1.8 + c.phase) * 1.6;
  const up = mid.y - lift > th / 2 + 6;
  const x = clamp(mid.x, tw / 2 + 8, VW - tw / 2 - 8);
  const y = (up ? mid.y - lift : Math.min(mid.y + lift, VH - th / 2 - 8)) + bob;
  if (m <= 0 && !st.popAt) st.popAt = t;
  if (st.popAt && !st.burst) {
    st.burst = true;
    for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + rand(-0.2, 0.2), v = rand(60, 100); sparkles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, age: 0 }); }
  }
  const pop = st.popAt ? (t - st.popAt) / 0.6 : 0;
  const scale = st.popAt ? 1 + pop * 0.5 : backOut(Math.min(1, (t - st.from) / 0.4));
  // The string, from her back up to the ticket.
  if (!st.popAt) {
    const end = up ? y + th / 2 : y - th / 2, start = up ? mid.y - reach + 2 * c.k : mid.y + reach - 2 * c.k;
    ctx.save();
    ctx.globalAlpha = Math.min(1, (t - st.from) / 0.4);
    ctx.strokeStyle = c.tagInk; ctx.lineWidth = Math.max(1, 1.2 * pondPerPx); ctx.lineCap = 'round'; ctx.setLineDash([2.5, 3]);
    ctx.beginPath(); ctx.moveTo(mid.x, start); ctx.quadraticCurveTo(mid.x + (x - mid.x) * 0.3 + Math.sin(t * 1.4 + c.phase) * 3, (start + end) / 2, x, end); ctx.stroke();
    ctx.restore();
  }
  ctx.save();
  ctx.translate(x, y); ctx.rotate(Math.sin(t * 1.2 + c.phase) * 0.06); ctx.scale(scale, scale);
  ctx.globalAlpha = 1 - pop;
  ctx.shadowColor = 'rgba(60,40,70,.2)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 2;
  ctx.fillStyle = 'rgba(255,255,255,.96)';
  ticketPath(-tw / 2, -th / 2, tw, th, stub); ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.save(); ctx.clip(); ctx.fillStyle = c.tag; ctx.fillRect(-tw / 2, -th / 2, stub, th); ctx.restore();
  // The tear line, and a little train on the stub.
  ctx.strokeStyle = 'rgba(90,60,100,.25)'; ctx.lineWidth = 1; ctx.setLineDash([2, 2]);
  ctx.beginPath(); ctx.moveTo(-tw / 2 + stub, -th / 2 + th * 0.2); ctx.lineTo(-tw / 2 + stub, th / 2 - th * 0.2); ctx.stroke();
  ctx.setLineDash([]);
  const u = fs / 13;
  if (air) {
    // A little plane on the stub instead of the train.
    ctx.save(); ctx.translate(-tw / 2 + stub / 2, 0); ctx.rotate(-Math.PI / 4); ctx.fillStyle = c.tagInk;
    planePath(ctx, 5.4 * u); ctx.fill();
    ctx.restore();
    ctx.fillStyle = c.tagInk; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, -tw / 2 + stub + (tw - stub) / 2, air.far !== undefined ? -fs * 0.16 : fs * 0.05);
    // In the air: a tiny line along the bottom, filling in their colour as the flight goes.
    if (air.far !== undefined) {
      const lx0 = -tw / 2 + stub + fs * 0.45, lx1 = tw / 2 - fs * 0.45, ly = th / 2 - fs * 0.3, lw = Math.max(1.5, fs * 0.13);
      ctx.lineCap = 'round'; ctx.lineWidth = lw;
      ctx.strokeStyle = 'rgba(90,60,100,.14)'; ctx.beginPath(); ctx.moveTo(lx0, ly); ctx.lineTo(lx1, ly); ctx.stroke();
      ctx.strokeStyle = c.tag; ctx.beginPath(); ctx.moveTo(lx0, ly); ctx.lineTo(lx0 + (lx1 - lx0) * Math.max(0.04, air.far), ly); ctx.stroke();
    }
    ctx.restore();
    return;
  }
  ctx.save(); ctx.translate(-tw / 2 + stub / 2, -u * 0.6);
  ctx.fillStyle = c.tagInk; rrect(ctx, -4.6 * u, -4.4 * u, 9.2 * u, 8 * u, 2.4 * u); ctx.fill();
  ctx.fillStyle = c.tag; rrect(ctx, -3.1 * u, -3 * u, 6.2 * u, 2.8 * u, 0.9 * u); ctx.fill();
  ctx.fillStyle = c.tagInk;
  ellipse(ctx, -2.4 * u, 4.6 * u, 1.2 * u, 1.2 * u); ctx.fill();
  ellipse(ctx, 2.4 * u, 4.6 * u, 1.2 * u, 1.2 * u); ctx.fill();
  ctx.restore();
  ctx.fillStyle = c.tagInk; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, -tw / 2 + stub + (tw - stub) / 2, fs * 0.05);
  ctx.restore();
};

const mandarin = (m, t) => {
  const lift = 1 - m.drop;
  const bob = Math.sin(t * 1.6 + m.bob) * 1.5;
  const sc = 1 + lift * 0.9;
  ctx.save();
  ctx.globalAlpha = m.alpha * (0.35 + 0.65 * m.drop);
  ctx.translate(m.x, m.y - lift * 46 + bob * 0.4);
  ctx.rotate(m.rot);
  ctx.scale(sc, sc);
  if (m.drop >= 1) waterline(0, 14.5, 14.5, t, m.bob);
  mandarinBody();
  ctx.restore();
};
