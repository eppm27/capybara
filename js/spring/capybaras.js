// ---------- Jonny, Ellis and the things floating around them ----------
const capys = [
  { name: 'Jonny', tag: '#d6c8ff', tagInk: '#3d2f6b', x: 350, y: 320, a: 0.15, k: 1.6, eyes: 'closed', phase: 0.3, vx: 0, vy: 0, goal: null, wander: null, nextWander: 0, happy: 0, stack: [], squish: 0, toppleAt: 0, snug: false, zAt: 0, tagFrom: 0, tagUntil: 0 },
  { name: 'Ellis', tag: '#ffc2d5', tagInk: '#5a1d39', x: 560, y: 290, a: Math.PI - 0.2, k: 1.4, eyes: 'open', phase: 2.1, vx: 0, vy: 0, goal: null, wander: null, nextWander: 0, happy: 0, stack: [], squish: 0, toppleAt: 0, snug: false, zAt: 1.1, tagFrom: 0, tagUntil: 0 },
];
const MAX_STACK = 3;
// Once nobody has dropped a mandarin for this long, the two drift together and cuddle.
const CUDDLE_AFTER = 12;
// Worked out from the drawn sizes: at this gap and tilt their heads touch cheek to cheek
// while their bodies fan out behind them without overlapping.
const CUDDLE_GAP = 92;
const CUDDLE_TILT = 0.5;
// Side by side facing the same way (cooking, lifting) their bodies need a little more room.
const SIDE_GAP = 108;
let lastTouch = 0;
// Where the two settle together: a cuddle, or side by side in one of the corners.
let pair = null;
// The corner they're spending time in: 'nap', 'cook', 'gym', 'game' or null.
let activity = null;
const BOUNDS = onLayout({ x0: 160, x1: 740, y0: 150, y1: 450 }, ['x0', 'x1']);
const LETTER = onLayout({ x: 450, y: 140, r: 44 });
let mandarins = [];
// What floats on the water this season: flowers, frangipani or leaves. Whatever falls in joins them,
// and the oldest drift away once there are too many.
const newFloater = (x, y, i) => ({ x, y, rot: rand(0, TAU), vr: rand(-0.3, 0.3), size: rand(9, 13), color: season.colours[i % season.colours.length], alpha: 1, leaving: false });
let blossoms = Array.from({ length: 7 }, (_, i) => newFloater(rand(140, VW - 140), rand(130, 470), i));
const MAX_FLOATERS = 11;
// Falling through the air: petals and leaves land and float, snowflakes melt as they touch the water.
let falling = [], nextFall = 0;
// Sun glinting off the water: all summer, and on any sunny or hot day.
const glints = Array.from({ length: 9 }, () => ({ x: rand(140, VW - 140), y: rand(130, 470), phase: rand(0, 1), speed: rand(0.25, 0.45) }));
// Clouds passing over on a cloudy day: their shadows drift slowly across the spring.
const clouds = Array.from({ length: 3 }, (_, i) => ({ x: rand(-100, VW + 100), y: 140 + i * 160 + rand(-30, 30), s: rand(0.85, 1.25), v: rand(6, 10),
  puffs: Array.from({ length: 4 }, (_, j) => ({ x: (j - 1.5) * 70 + rand(-15, 15), y: rand(-28, 28), r: rand(85, 120) })) }));
// Mist rolling slowly over the rocks and water on a foggy day.
const mist = Array.from({ length: 7 }, () => ({ x: rand(0, VW), y: rand(60, 560), r: rand(170, 260), v: rand(4, 9), phase: rand(0, TAU) }));
// A little rubber duck paddling lazy circles round the spring on a hot day.
const duck = { a: rand(0, TAU), x: 0, y: 0, heading: 0, wake: 0 };
const steam = Array.from({ length: 22 }, () => newPuff(true));
let hearts = [], drops = [], ripples = [], zs = [], sweat = [], potPuffs = [], sparkles = [], pixels = [];
// Gaming: every few seconds a round ends and one of them wins.
let roundEndsAt = 0;
const PIXEL_COLOURS = ['#ffcf6e', '#7fd3b8', '#ff8fae', '#8fbaff', '#c9b6ff'];
// How far the cooking tray has faded in, 0 to 1, and where it was last laid out.
let tray = 0, trayAt = null;
// What they cook together: a different dish each time, in this order, remembered on this phone.
// Each is drawn by its entry in DISH, further down.
const DISHES = ['hotpot', 'ramen', 'dumplings', 'eggs', 'sushi', 'curry', 'friedrice', 'pumpkin', 'quesadilla', 'pizza'];
// The capsule machine's pick and what's been made together (see the machine, further down).
let gacha = { pick: null, done: null, made: {}, got: [] }, takeGacha = () => {};
// Lunch or dinner, what's picked (or what was made) is over at 4am where it was picked.
const tonight = (o) => (o && (!o.until || o.until > Date.now()) ? o : null);
const nextFourAm = () => {
  const d = new Date();
  d.setHours(4, 0, 0, 0);
  if (d.getTime() <= Date.now()) d.setDate(d.getDate() + 1);
  return d.getTime();
};
let dish = (() => { try { const d = localStorage.getItem('spring.dish'); return DISHES.includes(d) ? d : DISHES[0]; } catch { return DISHES[0]; } })();
// How many mandarins are sitting in the basket, and until when they stay before it's tidied.
let basketHeld = 0, basketUntil = 0;
// How long they've been together: since 17 October 2026, 4:11 am in Sydney (the same moment on both
// phones, wherever they are).
const TOGETHER_SINCE = new Date('2026-10-17T04:11:00+11:00');
const TOGETHER_DAY = { y: 2026, m: 9, d: 17 };
const timeTogether = () => {
  const minutes = Math.floor(Math.max(0, Date.now() - TOGETHER_SINCE.getTime()) / 60000);
  return { days: Math.floor(minutes / 1440), hours: Math.floor(minutes / 60) % 24, minutes: minutes % 60 };
};
// Tapping the sign shows the full count for a few seconds. On the 17th of each month, and every
// hundredth day, little hearts drift up from it all day.
const SIGN_SECONDS = 4.5;
let signUntil = 0, signHeartAt = 0, specialDay = false;
const bubbles = Array.from({ length: 7 }, () => ({ x: rand(-16, 16), y: rand(-13, 13), phase: rand(0, 1), speed: rand(0.6, 1.1) }));
const flies = Array.from({ length: 16 }, () => ({ x: rand(120, VW - 120), y: rand(110, 490), phase: rand(0, TAU), speed: rand(0.2, 0.5) }));
// Pond units per screen pixel, so the name tags stay readable at any size.
let pondPerPx = 1;

// ---------- Light: follows the real clock ----------
const LIGHTS = {
  morning: { tint: [1, 0.95, 0.9], sun: 0.85, veil: [255, 196, 180, 0.08], glow: 0, flies: 0 },
  day: { tint: [1, 1, 1], sun: 1, veil: [255, 255, 255, 0], glow: 0, flies: 0 },
  sunset: { tint: [1.26, 0.92, 0.8], sun: 0.8, veil: [246, 140, 120, 0.16], glow: 0.55, flies: 0.3 },
  night: { tint: [0.4, 0.4, 0.66], sun: 0.3, veil: [34, 24, 70, 0.52], glow: 1, flies: 1 },
};
// The hour each light is at its fullest; in between, the light blends from one to the next.
const DAY = [[0, 'night'], [5, 'night'], [7, 'morning'], [10, 'day'], [16.5, 'day'], [18.5, 'sunset'], [20, 'night'], [24, 'night']];
const mixLight = (a, b, f) => {
  const mix = (x, y) => x + (y - x) * f;
  return { tint: a.tint.map((v, i) => mix(v, b.tint[i])), sun: mix(a.sun, b.sun), veil: a.veil.map((v, i) => mix(v, b.veil[i])), glow: mix(a.glow, b.glow), flies: mix(a.flies, b.flies) };
};
const clockLight = () => {
  const d = new Date(), h = d.getHours() + d.getMinutes() / 60;
  for (let i = 0; i < DAY.length - 1; i++) {
    const [h0, k0] = DAY[i], [h1, k1] = DAY[i + 1];
    if (h >= h0 && h < h1) {
      const f = (h - h0) / (h1 - h0);
      return mixLight(LIGHTS[k0], LIGHTS[k1], f * f * (3 - 2 * f));
    }
  }
  return LIGHTS.night;
};
// Adding ?light=night (or morning, day, sunset) to the address previews that time of day.
const preview = LIGHTS[new URLSearchParams(location.search).get('light')];
// Real weather where this phone is (worked out further down): rain or a storm greys the light.
let weather = { kind: null, strength: 0 };
// The rest of the sky, for the spring to show too: how cloudy (0 to 1), fog, wind (0 to 1), sun, and a
// hot day (30° or more). ?sky=cloudy (or fog, windy, hot) previews each.
const skyAsked = new URLSearchParams(location.search).get('sky');
let sky = { cloud: skyAsked === 'cloudy' ? 1 : 0, fog: skyAsked === 'fog', wind: skyAsked === 'windy' ? 1 : 0, sun: skyAsked === 'hot', hot: skyAsked === 'hot' };
// The temperature outside, for dressing; ?temp=30 previews it.
const tempAsked = new URLSearchParams(location.search).get('temp');
let airTemp = tempAsked !== null && Number.isFinite(Number(tempAsked)) ? Number(tempAsked) : null;
const GLOOM = { tint: [0.78, 0.83, 0.92], sun: 0.35, veil: [105, 118, 145, 0.24] };
const weathered = (l) => (weather.kind
  ? mixLight(l, { ...GLOOM, glow: l.glow, flies: 0 }, weather.kind === 'storm' ? 0.75 : (weather.kind === 'snow' ? 0.25 : 0.5) * weather.strength)
  : l);
const targetLight = () => weathered(preview || clockLight());
let light = targetLight(), goalLight = light, nextLightCheck = 0;

function newPuff(anyAge) {
  const life = rand(7, 12);
  return { x: rand(80, VW - 80), y: rand(120, 560), r: rand(70, 130), vx: rand(4, 10), vy: rand(-12, -6), life, age: anyAge ? rand(0, life) : 0 };
}

const addRipple = (x, y, s, t) => {
  ripples.push({ x, y, s, t });
  if (ripples.length > 8) ripples.shift();
};
