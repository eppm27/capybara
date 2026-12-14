// Home is Sydney. Things both phones share by the day (the day's meadow, special days) go by the date
// there, so they agree even when one of you is away in another time zone. This gives the time at home
// as a Date whose own year, month, day and hours read as Sydney's.
const HOME_ZONE = 'Australia/Sydney';
const homeClock = new Intl.DateTimeFormat('en-AU', { timeZone: HOME_ZONE, year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric', hourCycle: 'h23' });
const homeNow = (ms = Date.now()) => {
  const p = {};
  for (const { type, value } of homeClock.formatToParts(new Date(ms))) p[type] = Number(value);
  return new Date(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
};
// Everything in the spring is laid out in a fixed 900 x 600 "pond space" and scaled to the screen.
// The spring is VH tall and normally 900 wide. On a phone on its side it grows wider to fill the
// screen: things on the rocks keep their place along the edges, and everything in between spreads out.
let VW = 900;
const VH = 600;
// Where something laid out for a 900-wide spring goes in one VW wide: the left side stays put, the
// right side moves with the right edge, and the middle stretches between them. On a phone on its side,
// EDGE_L and EDGE_R keep them clear of a notch or camera hole at either end.
let EDGE_L = 0, EDGE_R = 0;
const lx = (x) => {
  const a = 150 + EDGE_L, b = VW - 150 - EDGE_R;
  return x <= 150 ? x + EDGE_L : x >= 750 ? x + VW - 900 - EDGE_R : a + ((x - 150) * (b - a)) / 600;
};
// Places on the rocks and in the water, laid out for 900 wide, moved whenever the width changes.
const laidOut = [];
const onLayout = (o, keys = ['x']) => { laidOut.push([o, keys, keys.map((k) => o[k])]); return o; };
// Hearts, name tags, rain and anything else that floats over everything are drawn last, in "view"
// space. It's the same as the pond's own now; the two names say which is meant where.
const toView = (p) => ({ x: p.x, y: p.y });
const toWorld = (v) => ({ x: v.x, y: v.y });
// A spot in view space, a little way from somewhere in the pond.
const viewAt = (p, dx = 0, dy = 0) => ({ x: p.x + dx, y: p.y + dy });
const worldTransform = (c, w, h) => c.setTransform(w / VW, 0, 0, h / VH, 0, 0);
const viewTransform = worldTransform;
const pond = document.getElementById('pond');
let water = document.getElementById('water');
const scene = document.getElementById('scene');
let ctx = scene.getContext('2d');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const TAU = Math.PI * 2;
let seed = 7;
const srnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

const ellipse = (c, x, y, rx, ry, rot = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); };
const rrect = (c, x, y, w, h, r) => {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
};
const heartPath = (c, x, y, s) => {
  c.beginPath();
  c.moveTo(x, y + s * 0.35);
  c.bezierCurveTo(x - s * 1.1, y - s * 0.5, x - s * 0.45, y - s * 1.2, x, y - s * 0.55);
  c.bezierCurveTo(x + s * 0.45, y - s * 1.2, x + s * 1.1, y - s * 0.5, x, y + s * 0.35);
};
