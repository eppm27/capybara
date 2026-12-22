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
const LETTER = onLayout({ x: 450, y: 155, r: 50 });
let mandarins = [];
// What floats on the water this season: flowers, frangipani or leaves. Whatever falls in joins them,
// and the oldest drift away once there are too many.
const newFloater = (x, y, i) => ({ x, y, rot: rand(0, TAU), vr: rand(-0.3, 0.3), size: rand(9, 13), color: season.colours[i % season.colours.length], alpha: 1, leaving: false });
// Start in the quiet water near the banks, leaving the middle for the two swimmers.
const freshBlossoms = () => [[116, 234], [160, 384], [284, 466], [370, 118], [548, 151], [758, 184], [739, 392]]
  .map(([x, y], i) => newFloater(lx(x) + rand(-13, 13), y + rand(-12, 12), i));
let blossoms = freshBlossoms();
const MAX_FLOATERS = 9;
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

function newPuff(anyAge) {
  const life = rand(7, 12);
  return { x: rand(80, VW - 80), y: rand(120, 560), r: rand(70, 130), vx: rand(4, 10), vy: rand(-12, -6), gustX: 0, gustY: 0, life, age: anyAge ? rand(0, life) : 0 };
}

const addRipple = (x, y, s, t) => {
  ripples.push({ x, y, s, t });
  if (ripples.length > 8) ripples.shift();
};
