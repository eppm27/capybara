// Recipes of your own for the capsule machine: paste a link and the server reads the recipe off the
// page, or paste the words and the phone sorts them out; either way you check it over, and it goes in
// the machine on both phones. Most recipe sites put a tidy copy of the recipe in the page for search
// engines (schema.org's Recipe, as JSON-LD), so no AI is needed to read them.
import crypto from 'node:crypto';
import { lookup } from 'node:dns/promises';
import { otherOf, redis, reply, clip } from '../_lib/core.js';
import { notify } from '../_lib/push.js';

export const CUSTOM = 'recipes:custom';
// The corner's dishes a recipe can be drawn as (js/spring/dishes.js), and the machine's tags.
const LOOKS = ['hotpot', 'ramen', 'dumplings', 'eggs', 'sushi', 'curry', 'friedrice', 'pumpkin', 'quesadilla', 'pizza', 'salad', 'pancakes', 'burger', 'sweets', 'roast', 'bowl', 'pho', 'cold', 'chickenrice'];
const TAGS = ['noodles', 'rice', 'soup', 'bites', 'slow'];
const RECIPES_MAX = 100;
const PAGE_MAX_BYTES = 3 * 1024 * 1024;
const FETCH_MS = 9000;

// ---- Reading a page ----
const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', frac12: '½', frac14: '¼', frac34: '¾', deg: '°', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', hellip: '…' };
const decode = (s) => String(s)
  .replace(/<[^>]*>/g, ' ')
  .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
  .replace(/&([a-z]+\d*);/gi, (m, n) => ENTITIES[n.toLowerCase()] ?? m)
  .replace(/\s+/g, ' ')
  .replace(/\s+([.,;:!?)])/g, '$1')
  .trim();
const isType = (o, t) => o && typeof o === 'object' && [].concat(o['@type'] || []).some((x) => String(x).toLowerCase() === t);
// The Recipe in whatever a page wraps it in: a list, a @graph, a page's main entity.
const findRecipe = (o, depth = 0) => {
  if (!o || typeof o !== 'object' || depth > 6) return null;
  if (Array.isArray(o)) { for (const x of o) { const r = findRecipe(x, depth + 1); if (r) return r; } return null; }
  if (isType(o, 'recipe')) return o;
  for (const k of ['@graph', 'mainEntity', 'mainEntityOfPage', 'itemListElement', 'item']) {
    const r = findRecipe(o[k], depth + 1);
    if (r) return r;
  }
  return null;
};
// "PT1H15M" → 75.
const minutesOf = (iso) => {
  const m = /^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?/i.exec(String(iso || '').trim());
  if (!m) return null;
  const n = (Number(m[1]) || 0) * 1440 + (Number(m[2]) || 0) * 60 + (Number(m[3]) || 0);
  return n > 0 ? n : null;
};
// Steps come as text, a list of text, HowToSteps, or HowToSections of them.
const stepsOf = (v, out = []) => {
  if (!v) return out;
  if (typeof v === 'string') {
    for (const line of v.split(/\n+|(?<=\.)\s+(?=\d+\.\s)/)) { const t = decode(line).replace(/^\d+[.)]\s*/, ''); if (t) out.push(t); }
    return out;
  }
  if (Array.isArray(v)) { for (const x of v) stepsOf(x, out); return out; }
  if (typeof v === 'object') {
    if (v.itemListElement) return stepsOf(v.itemListElement, out);
    const t = decode(v.text || v.name || '');
    if (t) out.push(t);
  }
  return out;
};
const servesOf = (y) => {
  const n = Number(String([].concat(y || [])[0] || '').match(/\d+/)?.[0]);
  return n >= 1 && n <= 50 ? n : null;
};
// Which of the corner's dishes it looks most like, and which of the machine's tags fit.
// The name is tried first, alone, so a cake isn't called eggs for the eggs in it. In the rest, eggs
// don't count: half of everything has some.
const GUESS = [
  [/pancake|crepe|crêpe|waffle|hotcake|french toast|pikelet/, 'pancakes', []],
  [/burger|sandwich|sando|slider|toastie|panini|banh mi|bagel|hot ?dog|sub\b/, 'burger', []],
  [/cake|cookie|brownie|muffin|cupcake|dessert|pudding|mochi|ice cream|cheesecake|crumble|mousse|tiramisu|pavlova|custard|biscuit|slice\b/, 'sweets', []],
  [/salad|slaw|caesar|tabbouleh|fattoush/, 'salad', []],
  [/pumpkin|squash|sweet potato|roast veg/, 'pumpkin', []],
  [/pho\b|bun bo/, 'pho', ['noodles', 'soup']],
  [/naengmyeon|naengmyun|cold noodle|bibim ?guksu|zaru|chilled (?:soba|udon|noodle)/, 'cold', ['noodles']],
  [/ramen|noodle|udon|soba|laksa|pasta|spaghetti|linguine|penne|lo mein|pad thai|chow mein|japchae/, 'ramen', ['noodles']],
  [/curry|katsu|dal\b|dhal|masala|korma|vindaloo|rendang/, 'curry', ['rice']],
  [/dumpling|gyoza|wonton|bao\b|buns?\b|spring roll|mandu/, 'dumplings', ['bites']],
  [/sushi|hand ?roll|onigiri|poke|maki|temaki/, 'sushi', ['rice']],
  [/hainan|chicken rice\b(?! bowl)|khao man gai|com ga\b/, 'chickenrice', ['rice']],
  [/fried rice|risotto|bibimbap|donburi|rice bowl|paella|congee|jook/, 'friedrice', ['rice']],
  [/hot ?pot|stew|soup|chowder|broth|jjigae|casserole|nabe|shabu/, 'hotpot', ['soup']],
  [/egg|omelet|frittata|shakshuka|tamago/, 'eggs', []],
  [/taco|quesadilla|burrito|wrap|tortilla|enchilada|nacho|fajita/, 'quesadilla', []],
  [/pizza|flatbread|pie\b|tart\b|lasagn|bake\b|gratin/, 'pizza', []],
  [/roast|steak|grill|bbq|barbecue|drumstick|wings|schnitzel|chops?\b|meatball|meatloaf|lamb|pork belly|teriyaki|rotisserie/, 'roast', []],
  [/bowl|buddha|grain|quinoa|couscous/, 'bowl', []],
];
const guessIn = (text, skip) => {
  const t = String(text || '').toLowerCase();
  for (const [re, look, tags] of GUESS) if (look !== skip && re.test(t)) return { look, tags };
  return null;
};
export const guessLook = (name, more = '') => guessIn(name) || guessIn(more, 'eggs') || { look: 'bowl', tags: [] };
const fromJsonLd = (r) => {
  const name = decode(r.name || '');
  const need = [].concat(r.recipeIngredient || r.ingredients || []).map(decode).filter(Boolean);
  const steps = stepsOf(r.recipeInstructions);
  const mins = minutesOf(r.totalTime) || ((minutesOf(r.prepTime) || 0) + (minutesOf(r.cookTime) || 0)) || null;
  const words = [name, [].concat(r.recipeCategory || []).join(' '), [].concat(r.recipeCuisine || []).join(' '), [].concat(r.keywords || []).join(' ')].join(' ');
  const { look, tags } = guessLook(name, words);
  return { name, need, steps, mins, serves: servesOf(r.recipeYield), look, tags: mins > 45 ? [...tags, 'slow'] : tags };
};
// Only ordinary web addresses: nothing on this machine or a private network.
const linkOk = (s) => {
  let u;
  try { u = new URL(String(s).trim()); } catch { return null; }
  if (!['http:', 'https:'].includes(u.protocol) || u.username || u.password) return null;
  const h = u.hostname.toLowerCase();
  if (h === 'localhost' || h.endsWith('.localhost') || h.endsWith('.local') || h.endsWith('.internal') || /^[\d.]+$/.test(h) || h.includes(':') || !h.includes('.')) return null;
  return u;
};
// And not a name that leads to one: every address it has must be out on the internet.
const privateIp = (ip) => {
  const v4 = /^(?:::ffff:)?(\d+)\.(\d+)\.\d+\.\d+$/i.exec(ip);
  if (v4) {
    const a = Number(v4[1]), b = Number(v4[2]);
    return a === 0 || a === 10 || a === 127 || a >= 224 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31)
      || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127);
  }
  const v6 = ip.toLowerCase();
  return v6 === '::' || v6 === '::1' || /^f[cd]/.test(v6) || /^fe[89ab]/.test(v6);
};
const outThere = async (host) => {
  try { const all = await lookup(host, { all: true }); return all.length > 0 && !all.some((a) => privateIp(a.address)); } catch { return false; }
};
const HOPS_MAX = 5;
const readPage = async (url) => {
  const ctrl = new AbortController(), timer = setTimeout(() => ctrl.abort(), FETCH_MS);
  try {
    // It says plainly what it is. A site that turns readers like this away is left alone: for those,
    // the recipe's words can be pasted instead. A page that sends it on elsewhere is followed by
    // hand, so each address on the way is checked the same.
    let at = url, res;
    for (let hop = 0; ; hop++) {
      const u = linkOk(at);
      if (!u || !(await outThere(u.hostname))) return { why: 'link' };
      res = await fetch(u.href, { signal: ctrl.signal, redirect: 'manual', headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; HotSpringRecipeReader/1.0; reads one recipe page when someone pastes its link)',
        Accept: 'text/html,application/xhtml+xml', 'Accept-Language': 'en-AU,en;q=0.9' } });
      const next = res.status >= 300 && res.status < 400 && res.headers.get('location');
      if (!next) break;
      if (hop >= HOPS_MAX) return { why: 'page' };
      try { at = new URL(next, u).href; } catch { return { why: 'page' }; }
    }
    if (!res.ok) return { why: 'page' };
    const reader = res.body.getReader(), chunks = [];
    let size = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length; chunks.push(value);
      if (size > PAGE_MAX_BYTES) { try { await reader.cancel(); } catch {} break; }
    }
    return { html: Buffer.concat(chunks).toString('utf8') };
  } catch {
    return { why: 'page' };
  } finally {
    clearTimeout(timer);
  }
};
export const recipeFromHtml = (html) => {
  for (const m of html.matchAll(/<script[^>]*type=["']?application\/ld\+json["']?[^>]*>([\s\S]*?)<\/script>/gi)) {
    let data;
    try { data = JSON.parse(m[1].trim()); } catch { try { data = JSON.parse(m[1].trim().replace(/[\u0000-\u001f]+/g, ' ')); } catch { continue; } }
    const r = findRecipe(data);
    if (r) { const out = fromJsonLd(r); if (out.name && (out.need.length || out.steps.length)) return out; }
  }
  return null;
};

// ---- Reading pasted words ----
// A best guess, to be checked over: the first line is the name, and headings like "Ingredients" and
// "Method" split the rest. Without headings, lines that start with an amount are things you'll need.
const NEED_HEAD = /^(ingredients?|you(’|')?ll need|what you(’|')?ll need|what you need|shopping list)\b/i;
const STEP_HEAD = /^(method|steps?|directions|instructions|preparation|how to make( it)?|to make)\b/i;
const OTHER_HEAD = /^(notes?|tips?|serving suggestions?|nutrition|equipment)\b/i;
const AMOUNT = /^(\d|[½¼¾⅓⅔⅛]|a (few|handful|pinch|bunch|little|splash|dash|can|tin|block|clove|knob)|an? \w+ (of|for)\b|one |two |half )/i;
const BULLET = /^\s*(?:[-*•▢☐◦·▪–]|\d+[.)]|step\s*\d+[:.)]?)\s*/i;
export const recipeFromText = (text) => {
  const rows = String(text).replace(/\r\n?/g, '\n').split('\n').map((l) => l.trim()).filter(Boolean);
  let name = '', mode = null;
  const need = [], steps = [];
  // With headings, anything between the name and the first of them is a blurb, and left out.
  const headed = rows.some((r) => r.length < 40 && (NEED_HEAD.test(r) || STEP_HEAD.test(r)));
  const META = /^(total|prep|cook(ing)?|ready|serves|makes|yield|servings)\b/i;
  for (const raw of rows) {
    const head = raw.replace(/[:：]\s*$/, '');
    if (head.length < 40 && NEED_HEAD.test(head)) { mode = 'need'; continue; }
    if (head.length < 40 && STEP_HEAD.test(head)) { mode = 'steps'; continue; }
    if (head.length < 40 && OTHER_HEAD.test(head)) { mode = 'skip'; continue; }
    const line = raw.replace(BULLET, '').trim();
    if (!line) continue;
    if (!name && !mode) { name = line.replace(/\s*recipe$/i, ''); continue; }
    if (mode === 'skip' || (!mode && headed) || META.test(line)) continue;
    if (mode === 'need') need.push(line);
    else if (mode === 'steps') steps.push(line);
    else if (AMOUNT.test(line) && line.length < 90) need.push(line);
    else steps.push(line);
  }
  // A time it says, if any ("Total time: 1 hr 10 mins", "ready in 25 minutes").
  // The total if it gives one, otherwise the first time in it.
  const t = String(text).toLowerCase(), from = /total(?: time)?[^\d\n]{0,12}\d/.exec(t);
  const time = /(\d+)\s*h(?:ou)?rs?\b\.?\s*(?:and\s*)?(?:(\d+)\s*m)?|(\d+)\s*(?:-\s*\d+\s*)?min/.exec(from ? t.slice(from.index) : t);
  const mins = !time ? null : time[1] ? Number(time[1]) * 60 + (Number(time[2]) || 0) : Number(time[3]);
  const serves = servesOf(/serves\s*(\d+)|(\d+)\s*serv/i.exec(String(text))?.slice(1).find(Boolean));
  const { look, tags } = guessLook(name, need.join(' '));
  return { name: name.slice(0, 60), need: need.slice(0, 40), steps: steps.slice(0, 30), mins: mins && mins <= 1440 ? mins : null, serves, look, tags: mins > 45 ? [...tags, 'slow'] : tags };
};

// ---- Checking one over before it's kept ----
const lines = (v, most, len) => (Array.isArray(v) ? v : []).map((x) => clip(typeof x === 'string' ? x.replace(/\s+/g, ' ') : null, len)).filter(Boolean).slice(0, most);
const cleanRecipe = (b) => {
  const name = clip(typeof b.name === 'string' ? b.name.replace(/\s+/g, ' ') : null, 60);
  const mins = Number.isInteger(b.mins) && b.mins >= 1 && b.mins <= 1440 ? b.mins : null;
  const need = lines(b.need, 40, 160), steps = lines(b.steps, 30, 600);
  if (!name || !mins || !need.length || !steps.length || !LOOKS.includes(b.look)) return null;
  const tags = [...new Set((Array.isArray(b.tags) ? b.tags : []).filter((t) => TAGS.includes(t) && t !== 'slow'))];
  if (mins > 45) tags.push('slow');
  const serves = Number.isInteger(b.serves) && b.serves >= 1 && b.serves <= 50 ? b.serves : null;
  const source = b.source && linkOk(b.source) ? String(b.source).slice(0, 500) : null;
  return { name, mins, look: b.look, tags, need, steps, serves, source };
};

export const actions = {
  // A link: the recipe on that page, to check over (nothing's kept yet).
  recipeLink: async ({ body, who, req, res }) => {
    const url = typeof body.url === 'string' && body.url.length <= 1000 ? linkOk(body.url) : null;
    if (!url) return reply(res, 400, { error: 'link' });
    const [fresh] = await redis(['SET', `cool:recipe:${who}`, 1, 'EX', 3, 'NX']);
    if (fresh !== 'OK') return reply(res, 429, { error: 'wait' });
    const page = await readPage(url.href);
    if (!page.html) return reply(res, 422, { error: page.why });
    const recipe = recipeFromHtml(page.html);
    if (!recipe) return reply(res, 422, { error: 'none' });
    return reply(res, 200, { ok: true, recipe: { ...recipe, source: url.href } });
  },

  // Pasted words: the best guess at the recipe in them, to check over.
  recipeText: async ({ body, who, req, res }) => {
    if (typeof body.text !== 'string' || !body.text.trim() || body.text.length > 20000) return reply(res, 400, { error: 'text' });
    const recipe = recipeFromText(body.text);
    if (!recipe.name || (!recipe.need.length && !recipe.steps.length)) return reply(res, 422, { error: 'none' });
    return reply(res, 200, { ok: true, recipe });
  },

  // Checked over: into the machine, on both phones.
  recipeAdd: async ({ body, who, req, res }) => {
    const r = cleanRecipe(body.recipe || {});
    if (!r) return reply(res, 400, { error: 'recipe' });
    const [count] = await redis(['HLEN', CUSTOM]);
    if (count >= RECIPES_MAX) return reply(res, 409, { error: 'full' });
    const key = `c${crypto.randomBytes(5).toString('hex')}`;
    const recipe = { key, ...r, by: who, at: Date.now() };
    await redis(['HSET', CUSTOM, key, JSON.stringify(recipe)]);
    await notify(otherOf(who), { kind: 'recipe', from: who, name: r.name, at: recipe.at }, 'recipe', req.headers.host);
    return reply(res, 200, { ok: true, recipe });
  },

  // Taken back out of the machine (what's been made of it is still remembered).
  recipeRemove: async ({ body, who, req, res }) => {
    if (typeof body.key !== 'string' || !/^c[0-9a-f]{10}$/.test(body.key)) return reply(res, 400, { error: 'recipe' });
    const [, pick] = await redis(['HDEL', CUSTOM, body.key], ['GET', 'gacha:pick']);
    // Tonight's pick goes too, if it was this one, and its shopping list with it.
    try { if (pick && JSON.parse(pick).recipe === body.key) await redis(['DEL', 'gacha:pick'], ['DEL', 'gacha:got']); } catch {}
    return reply(res, 200, { ok: true });
  },
};

// Each one kept, as the phones read it.
export const customOf = (flat) => {
  const list = [];
  for (let i = 1; i < (flat || []).length; i += 2) { try { list.push(JSON.parse(flat[i])); } catch {} }
  return list.sort((a, b) => a.at - b.at);
};
