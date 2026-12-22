// Goes through the server's actions against the test server (dev/server.mjs, with the store fresh) and
// says what broke. Run it with the same made-up code:
//
//   SPRING_PIN=1234 node dev/check.mjs
//
// Restart the server before running it again: it counts on an empty store.
import assert from 'node:assert/strict';
import { memoryOf } from '../api/_features/keeps.js';
import { yearOf, homeDay, withTally } from '../api/_features/newyear.js';

const PORT = Number(process.env.PORT) || 8766;
const BASE = `http://127.0.0.1:${PORT}`;
const PIN = String(process.env.SPRING_PIN || '');
let failed = 0, passed = 0;
const call = async (body, ip = '10.0.0.1') => {
  const res = await fetch(`${BASE}/api/spring`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-forwarded-for': ip }, body: JSON.stringify(body) });
  return { status: res.status, ...(await res.json().catch(() => ({}))) };
};
const count = async () => (await (await fetch(`${BASE}/__dev/count`)).json()).commands;
const check = async (name, fn) => {
  try { await fn(); passed++; console.log(`  ok  ${name}`); } catch (e) { failed++; console.log(`  NO  ${name}\n      ${e.message.split('\n').join('\n      ')}`); }
};

const join = async (who, ip) => (await call({ action: 'join', who, pin: PIN }, ip)).token;
const E = await join('Ellis'), J = await join('Jonny');
if (!E || !J) { console.log('Couldn’t join: is dev/server.mjs running with the same SPRING_PIN?'); process.exit(1); }

console.log('Inbox');
let ver = 0;
await check('everything comes the first time, with a version', async () => {
  const r = await call({ action: 'inbox', token: E });
  assert.equal(r.status, 200);
  assert.ok(Number.isInteger(r.ver));
  assert.ok(r.gacha && Array.isArray(r.gacha.custom));
  ver = r.ver;
});
await check('a look with nothing new is small', async () => {
  const before = await count();
  const r = await call({ action: 'inbox', token: E, ver });
  assert.equal(r.same, true);
  assert.ok(await count() - before <= 6, `took ${await count() - before} store commands`);
});
await check('something new is sent in full', async () => {
  await call({ action: 'send', token: J });
  const r = await call({ action: 'inbox', token: E, ver });
  assert.notEqual(r.same, true);
  assert.equal(r.last?.from, 'Jonny');
  ver = r.ver;
});
await check('coming and going doesn’t count as new', async () => {
  await call({ action: 'ping', token: J });
  await call({ action: 'inbox', token: J });
  const r = await call({ action: 'inbox', token: E, ver });
  assert.equal(r.same, true);
});
// (Every request also takes two to check which phone is asking.)
await check('the quick check is two commands', async () => {
  const before = await count();
  const r = await call({ action: 'ping', token: E });
  assert.equal(r.status, 200);
  assert.equal(await count() - before, 2 + 2);
});

console.log('Joining');
await check('wrong codes from one place lock that place', async () => {
  for (let i = 0; i < 5; i++) await call({ action: 'join', who: 'Ellis', pin: '0000' === PIN ? '1111' : '0000' }, '10.9.0.1');
  assert.equal((await call({ action: 'join', who: 'Ellis', pin: PIN }, '10.9.0.1')).status, 429);
});
await check('lots of guessing elsewhere doesn’t lock out a new phone', async () => {
  const wrong = PIN === '0000' ? '1111' : '0000';
  for (let p = 2; p <= 5; p++) for (let i = 0; i < 5; i++) await call({ action: 'join', who: 'Ellis', pin: wrong }, `10.9.0.${p}`);
  assert.equal((await call({ action: 'join', who: 'Ellis', pin: wrong }, '10.9.1.1')).status, 401, 'a fresh place still gets one try');
  assert.equal((await call({ action: 'join', who: 'Ellis', pin: PIN }, '10.9.1.1')).status, 429, 'and only one');
  assert.equal((await call({ action: 'join', who: 'Jonny', pin: PIN }, '10.9.1.2')).status, 200, 'the right code from a fresh place joins');
});

console.log('Keepsakes');
await check('a note that’s been read is kept', async () => {
  const sent = await call({ action: 'note', token: J, text: 'see you soon' });
  await call({ action: 'read', token: E, id: sent.id });
  const { keeps } = await call({ action: 'keeps', token: E });
  assert.equal(keeps[0]?.kind, 'note');
  assert.equal(keeps[0]?.text, 'see you soon');
});
await check('flowers are kept', async () => {
  await call({ action: 'bouquet', token: J, stems: [{ k: 'rose' }, { k: 'daisy' }], paper: 'blush', ribbon: 'pink' });
  const { keeps } = await call({ action: 'keeps', token: E });
  assert.equal(keeps[0]?.kind, 'flowers');
  assert.equal(keeps[0]?.stems.length, 2);
});
await check('the new flowers can be given, pressed and found in secret bouquets', async () => {
  const mixes = [
    ['Just us', ['jasmine', 'jasmine', 'orchid', 'poppy', 'anemone']],
    ['By the spring', ['lotus', 'hydrangea', 'hellebore', 'paperwhite']],
    ['Moonlit walk', ['moonflower', 'jasmine', 'flannel', 'bluebell', 'daffodil']],
  ];
  for (const [secret, kinds] of mixes) {
    const sent = await call({ action: 'bouquet', token: J, stems: kinds.map((k) => ({ k })), paper: 'blush', ribbon: 'pink' });
    assert.equal(sent.secret, secret);
    const inbox = await call({ action: 'inbox', token: E });
    assert.ok(inbox.secrets.includes(secret));
    for (const k of kinds) assert.ok(inbox.pressed.includes(k));
  }
});
await check('a dinner made is kept', async () => {
  await call({ action: 'gacha', token: E, recipe: 'udon' });
  await call({ action: 'gacha', token: E, recipe: 'udon', made: true });
  const { keeps } = await call({ action: 'keeps', token: J });
  assert.equal(keeps[0]?.kind, 'dish');
  assert.equal(keeps[0]?.name, 'Udon in dashi');
});

await check('a year ago, or a month ago, comes back as a memory', async () => {
  const at = (s) => new Date(s).getTime();
  const keeps = [{ kind: 'dish', at: at('2026-11-14T19:00:00+11:00') }, { kind: 'note', text: 'hi', at: at('2026-11-14T08:00:00+11:00') }, { kind: 'flowers', at: at('2025-12-14T12:00:00+11:00') }];
  assert.equal(memoryOf(keeps, at('2026-12-14T10:00:00+11:00')).keep.kind, 'flowers');
  assert.equal(memoryOf(keeps.slice(0, 2), at('2026-12-14T10:00:00+11:00')).keep.kind, 'note');
  assert.equal(memoryOf(keeps, at('2026-12-15T10:00:00+11:00')).keep, null);
  const r = await call({ action: 'keepsMemory', token: E });
  assert.equal(r.status, 200);
  assert.match(r.day, /^\d{4}-\d\d-\d\d$/);
  assert.equal(r.keep, null);
});

await check('backups include the whole stored book and only the requested collections', async () => {
  assert.equal((await call({ action: 'keepsBackup' })).status, 401);
  const { book } = await call({ action: 'keepsBackup', token: E });
  const { keeps } = await call({ action: 'keeps', token: E });
  const inbox = await call({ action: 'inbox', token: E });
  assert.deepEqual(book.keeps, keeps);
  assert.deepEqual(book.pressed.sort(), inbox.pressed.sort());
  assert.deepEqual(book.secrets.sort(), inbox.secrets.sort());
  assert.deepEqual(Object.keys(book).sort(), ['for', 'keeps', 'pressed', 'savedAt', 'secrets', 'version']);
  assert.equal(book.for, 'Ellis');
});
console.log('Recipes');
let key = null;
await check('pasted words are sorted out', async () => {
  const r = await call({ action: 'recipeText', token: E, text: 'Garlic noodles\nServes 2\nIngredients\n- 200 g noodles\n- 3 cloves garlic\nMethod\n1. Boil the noodles.\n2. Fry the garlic and toss.' });
  assert.equal(r.status, 200);
  assert.equal(r.recipe.name, 'Garlic noodles');
  assert.deepEqual(r.recipe.need, ['200 g noodles', '3 cloves garlic']);
  assert.equal(r.recipe.steps.length, 2);
  assert.equal(r.recipe.look, 'ramen');
});
await check('a link to somewhere private is refused', async () => {
  for (const url of ['http://localhost/x', 'http://127.0.0.1/x', 'file:///etc/passwd', 'http://10.0.0.1/']) {
    assert.equal((await call({ action: 'recipeLink', token: E, url })).status, 400, url);
  }
});
await check('a link whose name leads somewhere private is refused', async () => {
  // localtest.me is a public name that points at this computer (127.0.0.1).
  const r = await call({ action: 'recipeLink', token: E, url: 'http://localtest.me/recipe' });
  assert.equal(r.status, 422);
  assert.equal(r.error, 'link');
});
await check('a recipe goes in the machine for both', async () => {
  const r = await call({ action: 'recipeAdd', token: E, recipe: { name: 'Garlic noodles', mins: 20, look: 'ramen', tags: ['noodles'], need: ['noodles', 'garlic'], steps: ['Boil.', 'Toss.'] } });
  assert.equal(r.status, 200);
  key = r.recipe.key;
  const inbox = await call({ action: 'inbox', token: J });
  assert.ok(inbox.gacha.custom.some((x) => x.key === key));
});
await check('one that’s missing things is refused', async () => {
  assert.equal((await call({ action: 'recipeAdd', token: E, recipe: { name: 'Nothing', mins: 10, look: 'ramen', need: [], steps: ['x'] } })).status, 400);
  assert.equal((await call({ action: 'recipeAdd', token: E, recipe: { name: 'Odd', mins: 10, look: 'cake', need: ['x'], steps: ['x'] } })).status, 400);
});
await check('it can be picked, made and kept', async () => {
  assert.equal((await call({ action: 'gacha', token: J, recipe: key })).status, 200);
  await call({ action: 'gacha', token: J, recipe: key, made: true });
  const { keeps } = await call({ action: 'keeps', token: E });
  assert.equal(keeps[0]?.name, 'Garlic noodles');
});
await check('and taken back out', async () => {
  await call({ action: 'recipeRemove', token: E, key });
  const inbox = await call({ action: 'inbox', token: J });
  assert.ok(!inbox.gacha.custom.some((x) => x.key === key));
  assert.equal((await call({ action: 'gacha', token: J, recipe: key })).status, 400);
});

console.log('Wardrobe');
await check('an outfit stays on, with only some things coming off by themselves', async () => {
  const now = Date.now();
  const r = await call({ action: 'outfit', token: E, head: 'bow', body: 'pjs', on: { head: now, body: now }, off: { body: now + 8 * 3600e3, face: now } });
  assert.equal(r.status, 200);
  assert.deepEqual(r.off, { body: now + 8 * 3600e3 }, 'a time for something not worn is dropped');
  const seen = (await call({ action: 'inbox', token: J })).outfits.Ellis;
  assert.equal(seen.head, 'bow');
  assert.equal(seen.until, undefined);
  assert.equal((await call({ action: 'outfit', token: E, head: 'bow', off: { head: 'soon' } })).status, 400);
  assert.equal((await call({ action: 'outfit', token: E, head: 'cap' })).status, 400, 'Jonny’s cap isn’t in Ellis’s wardrobe');
});
await check('the new things can be worn, and the old ones are gone', async () => {
  assert.equal((await call({ action: 'outfit', token: J, head: 'witch', face: 'sleepmask', neck: 'lights', body: 'jumper' })).status, 200);
  assert.equal((await call({ action: 'outfit', token: E, head: 'santa', face: 'sleepmask', neck: 'lights', body: 'jumper' })).status, 200);
  assert.equal((await call({ action: 'outfit', token: E, head: 'mortarboard', body: 'gradgown' })).status, 200);
  assert.equal((await call({ action: 'outfit', token: J, face: 'snorkel', body: 'trunks' })).status, 200);
  assert.equal((await call({ action: 'outfit', token: E, face: 'snorkel', body: 'swimsuit' })).status, 200);
  for (const body of ['yukata', 'overalls', 'varsity']) {
    for (const token of [J, E]) assert.equal((await call({ action: 'outfit', token, body })).status, 200);
    const both = (await call({ action: 'inbox', token: J })).outfits;
    assert.equal(both.Jonny.body, body);
    assert.equal(both.Ellis.body, body);
    assert.equal((await call({ action: 'outfit', token: E, head: body })).status, 400);
  }
  for (const [token, slot, key] of [[J, 'head', 'cowboy'], [J, 'face', 'moustache'], [J, 'neck', 'cape'], [J, 'body', 'swimsuit'], [E, 'face', 'gum'], [E, 'head', 'catears']]) {
    assert.equal((await call({ action: 'outfit', token, [slot]: key })).status, 400, key);
  }
});

console.log('Dinner');
await check('changing the pick straight after only buzzes once', async () => {
  const news = async () => (await call({ action: 'ping', token: J })).news;
  const before = await news();
  for (const recipe of ['udon', 'curry', 'beefpho']) assert.equal((await call({ action: 'gacha', token: E, recipe, until: Date.now() + 3600e3 })).status, 200);
  // Each pick tells an open phone to look again; the cool-down key shows only one was a notification.
  assert.equal(await news() - before, 3);
  const keys = await (await fetch(`${BASE}/__dev/store`)).json();
  assert.ok(keys.includes('cool:gacha:Ellis'));
  assert.equal((await call({ action: 'inbox', token: J })).gacha.pick.recipe, 'beefpho');
});

await check('tonight’s shopping list is the same on both phones', async () => {
  const until = Date.now() + 3600e3;
  await call({ action: 'gacha', token: E, recipe: 'udon', until });
  assert.equal((await call({ action: 'tick', token: E, recipe: 'udon', i: 2, got: true })).status, 200);
  assert.deepEqual((await call({ action: 'tick', token: J, recipe: 'udon', i: 0, got: true })).got, [0, 2]);
  assert.deepEqual((await call({ action: 'inbox', token: E })).gacha.got, [0, 2]);
  // Not tonight's pick: nothing to tick.
  assert.equal((await call({ action: 'tick', token: J, recipe: 'curry', i: 1, got: true })).status, 409);
  // The same one picked again keeps the list; a different one starts afresh.
  await call({ action: 'gacha', token: J, recipe: 'udon', until });
  assert.deepEqual((await call({ action: 'inbox', token: E })).gacha.got, [0, 2]);
  await call({ action: 'gacha', token: J, recipe: 'curry', until });
  assert.deepEqual((await call({ action: 'inbox', token: E })).gacha.got, []);
});

console.log('Paper boats');
const store = async (...commands) => (await (await fetch(`http://127.0.0.1:${Number(process.env.STORE_PORT) || PORT + 15}/pipeline`, {
  method: 'POST', headers: { Authorization: 'Bearer local' }, body: JSON.stringify(commands) })).json()).map((r) => r.result);
await check('a boat that’s read puts a heart on the sender’s notepad', async () => {
  const { id } = await call({ action: 'note', token: J, text: 'hello you' });
  const before = (await call({ action: 'inbox', token: J })).boatRead?.at || 0;
  await call({ action: 'read', token: E, id });
  const r = (await call({ action: 'inbox', token: J })).boatRead;
  assert.equal(r?.by, 'Ellis');
  assert.ok(r.at > before);
  // Only Jonny's notepad: Ellis has had none of hers read.
  assert.equal((await call({ action: 'inbox', token: E })).boatRead, null);
});
await check('a boat left a month unread sinks into the keepsakes', async () => {
  const old = { id: 'oldboat12345', from: 'Jonny', text: 'did you see this?', at: Date.now() - 31 * 864e5 };
  await store(['HSET', 'notes:Ellis', old.id, JSON.stringify(old)]);
  const r = await call({ action: 'inbox', token: E });
  assert.ok(!r.notes.some((n) => n.id === old.id));
  // Asked again (as the other phone might at the same moment), it isn't kept twice.
  await call({ action: 'inbox', token: E });
  const { keeps } = await call({ action: 'keeps', token: E });
  const sunk = keeps.filter((k) => k.unread);
  assert.equal(sunk.length, 1);
  assert.equal(sunk[0].text, 'did you see this?');
  assert.equal(sunk[0].sent, old.at);
});

console.log('New Year');
await check('the year in numbers counts only that year, each way', () => {
  const at = (s) => new Date(`${s}T12:00:00+11:00`).getTime();
  const keeps = [
    { kind: 'note', from: 'Ellis', text: 'last one', at: at('2026-12-30') },
    { kind: 'dish', recipe: 'chickenrice', name: 'Chicken rice', at: at('2026-12-30') },
    { kind: 'dish', recipe: 'chickenrice', name: 'Chicken rice', at: at('2026-11-02') },
    { kind: 'flowers', from: 'Jonny', stems: [{ k: 'tulip' }, { k: 'tulip' }, { k: 'daisy' }], at: at('2026-12-30') },
    { kind: 'note', from: 'Jonny', text: 'hi you', at: at('2026-10-18') },
    { kind: 'note', from: 'Jonny', text: 'from last year', at: at('2025-12-30') },
  ];
  const r = yearOf(keeps, 2026);
  assert.deepEqual(r.boats, { Jonny: 1, Ellis: 1 });
  assert.deepEqual(r.flowers, { Jonny: 1, Ellis: 0 });
  assert.equal(r.dishes, 2);
  assert.equal(r.dish.times, 2);
  assert.deepEqual(r.flower, { k: 'tulip', n: 2 });
  assert.equal(r.first.text, 'hi you');
  assert.equal(r.busiest.day, '2026-12-30');
  assert.equal(r.partial, false);
  assert.equal(yearOf(keeps, 2026, true).partial, false, 'the book reaches back past the year');
  assert.equal(yearOf(keeps.slice(0, 5), 2026, true).partial, true, 'a full book that starts this year');
});
await check('a year counted from its start uses the running tally', () => {
  const r = yearOf([], 2027);
  const counts = ['boats:Jonny', '120', 'boats:Ellis', '140', 'hearts:Ellis', '9', 'dishes', '30', 'won:Jonny', '4'];
  const whole = withTally(r, counts, String(Date.UTC(2026, 11, 14)), 2027);
  assert.deepEqual(whole.boats, { Jonny: 120, Ellis: 140 });
  assert.equal(whole.dishes, 30);
  assert.deepEqual(whole.hearts, { Jonny: 0, Ellis: 9 });
  assert.equal(whole.won.Jonny, 4);
  // Counting began partway through 2026: that year stays with the keepsakes.
  assert.equal(withTally(r, counts, String(Date.UTC(2026, 11, 14)), 2026), r);
});
await check('boats, hearts and spins are counted as they’re sent', async () => {
  const key = `tally:${homeDay().y}`;
  const [before] = await store(['HGETALL', key]);
  const n = (flat, f) => { const i = (flat || []).indexOf(f); return i < 0 ? 0 : Number(flat[i + 1]); };
  await call({ action: 'note', token: E, text: 'counting this one' });
  await call({ action: 'spin', token: J });
  const [after, start] = await store(['HGETALL', key], ['GET', 'tally:start']);
  assert.equal(n(after, 'boats:Ellis'), n(before, 'boats:Ellis') + 1);
  assert.equal(n(after, 'spins:Jonny'), n(before, 'spins:Jonny') + 1);
  assert.ok(n(after, 'hearts:Jonny') >= 1, 'the heart sent earlier was counted');
  assert.ok(Number(start) > 0);
});
// (Run the server and this with the same SPRING_DAY.)
const day = homeDay();
if (day.m === 12 && day.d >= 27) {
  await check('a wish stays folded: the other one only hears one was made', async () => {
    const w = await call({ action: 'wish', token: E, text: 'more slow mornings together' });
    assert.equal(w.status, 200);
    const them = await call({ action: 'inbox', token: J });
    assert.equal(them.wishes.theirs, true);
    assert.equal(them.wishes.mine, null);
    assert.ok(!JSON.stringify(them).includes('slow mornings'));
    const mine = await call({ action: 'inbox', token: E });
    assert.equal(mine.wishes.mine, 'more slow mornings together');
    assert.equal((await call({ action: 'wish', token: E, text: 'x'.repeat(201) })).status, 400);
  });
} else if (day.m === 1) {
  await check('on New Year’s Day the wishes are open, and kept only once', async () => {
    const r = await call({ action: 'inbox', token: J });
    assert.equal(r.wishes.open, true);
    await call({ action: 'inbox', token: E });
    const { keeps } = await call({ action: 'keeps', token: E });
    assert.ok(keeps.filter((k) => k.kind === 'wish').length <= 2);
  });
} else {
  await check('no wishing before the 27th of December', async () => {
    assert.equal((await call({ action: 'wish', token: E, text: 'too early' })).status, 409);
    assert.equal((await call({ action: 'inbox', token: E })).wishes, null);
  });
}

console.log('Holding paws');
await check('two hearts that cross hold paws, once', async () => {
  // Long enough after the heart sent earlier that it doesn't count as crossing.
  await new Promise((r) => setTimeout(r, 8100));
  const first = await call({ action: 'send', token: E });
  assert.equal(first.paws, false);
  const second = await call({ action: 'send', token: J });
  assert.equal(second.paws, true);
  assert.ok(Math.abs(second.at - first.at) < 8000);
  await new Promise((r) => setTimeout(r, 3100));
  assert.equal((await call({ action: 'send', token: E })).paws, false, 'not again straight away');
  const [counts] = await store(['HGETALL', `tally:${homeDay().y}`]);
  assert.equal(Number(counts[counts.indexOf('paws') + 1]), 1);
});

console.log('Our stops');
await check('the six to start with come in the inbox', async () => {
  const r = await call({ action: 'inbox', token: J });
  assert.deepEqual(r.stops.map((x) => x.key), ['townhall', 'central', 'redfern', 'burwood', 'rhodes', 'sefton']);
});
await check('adding one, once; eight at most', async () => {
  const r = await call({ action: 'addStop', token: E, id: '10101206', name: 'Strathfield' });
  assert.equal(r.status, 200);
  assert.equal(r.stops.at(-1).name, 'Strathfield');
  assert.equal(r.stops.at(-1).id, undefined, 'the stop id stays on the server');
  assert.equal((await call({ action: 'addStop', token: J, id: '10101206', name: 'Strathfield' })).stops.length, 7);
  assert.equal((await call({ action: 'addStop', token: J, id: '200060', name: 'central' })).stops.length, 7, 'same name');
  assert.equal((await call({ action: 'addStop', token: J, id: '10101214', name: 'Newtown' })).stops.length, 8);
  const full = await call({ action: 'addStop', token: J, id: '10101209', name: 'Ashfield' });
  assert.equal(full.status, 409);
  assert.equal(full.error, 'full');
  assert.equal((await call({ action: 'addStop', token: J, id: 'a b<c>', name: 'Odd' })).status, 400);
  assert.equal((await call({ action: 'inbox', token: J })).stops.length, 8, 'the other phone sees it');
});
await check('on my way to an added stop carries its name', async () => {
  const [strath] = (await call({ action: 'inbox', token: E })).stops.filter((x) => x.name === 'Strathfield');
  const leaves = Date.now() + 5 * 60e3;
  const r = await call({ action: 'onway', token: E, trip: { from: 'central', to: strath.key, leaves, arrives: leaves + 20 * 60e3, lines: [{ line: 'T9', mode: 'train' }] } });
  assert.equal(r.status, 200);
  assert.equal(r.onway.toName, 'Strathfield');
  await call({ action: 'onway', token: E, trip: null });
});
await check('taking them off; two always stay', async () => {
  let r = await call({ action: 'dropStop', token: E, key: 'townhall' });
  assert.equal(r.status, 200);
  assert.ok(!r.stops.some((x) => x.key === 'townhall'));
  const leaves = Date.now() + 5 * 60e3;
  assert.equal((await call({ action: 'onway', token: E, trip: { from: 'townhall', to: 'rhodes', leaves, arrives: leaves + 20 * 60e3, lines: [] } })).status, 400, 'not to a stop taken off');
  for (const key of r.stops.slice(2).map((x) => x.key)) r = await call({ action: 'dropStop', token: E, key });
  assert.equal(r.stops.length, 2);
  const few = await call({ action: 'dropStop', token: E, key: r.stops[0].key });
  assert.equal(few.status, 409);
  assert.equal(few.error, 'few');
});

await check('one backup covers multiple pages without opening unread boats or sealed wishes', async () => {
  const entries = Array.from({ length: 74 }, (_, i) => ({ kind: 'note', at: Date.now() - i, text: 'Memory ' + i }));
  await store(['LPUSH', 'keeps:all', ...entries.map((k) => JSON.stringify(k))],
    ['HSET', 'notes:Ellis', 'waiting', JSON.stringify({ text: 'Not opened' })],
    ['SET', 'wish:2099:Jonny', 'Still sealed']);
  const { book } = await call({ action: 'keepsBackup', token: E });
  assert.deepEqual(book.keeps.slice(0, entries.length), entries.reverse());
  assert.ok(!JSON.stringify(book).includes('Not opened'));
  assert.ok(!JSON.stringify(book).includes('Still sealed'));
});

console.log('Together');
await check('a cuddle and a snack travel only to the other phone', async () => {
  const before = await call({ action: 'inbox', token: E });
  await call({ action: 'play', token: J, kind: 'cuddle' });
  assert.equal((await call({ action: 'inbox', token: E, ver: before.ver })).plays[0].kind, 'cuddle');
  assert.deepEqual((await call({ action: 'inbox', token: J })).plays, []);
  await call({ action: 'play', token: E, kind: 'feed' });
  await call({ action: 'play', token: E, kind: 'cuddle' });
  assert.deepEqual((await call({ action: 'inbox', token: J })).plays.map((p) => p.kind).sort(), ['cuddle', 'feed']);
  assert.equal((await call({ action: 'play', token: E, kind: 'other' })).status, 400);
});
await check('both phones can edit an upcoming plan, then remove it', async () => {
  const plan = { action: 'plan', title: 'Picnic', place: 'Bay', at: Date.now() + 864e5 };
  const { plans } = await call({ ...plan, token: E });
  assert.equal(plans[0].place, plan.place);
  const id = plans[0].id;
  assert.equal((await call({ ...plan, token: J, id, at: Date.now() - 5000 })).status, 400);
  await call({ ...plan, token: J, id, place: 'Park' });
  assert.equal((await call({ action: 'inbox', token: E })).plans[0].place, 'Park');
  assert.deepEqual((await call({ action: 'plan', token: E, id, remove: true })).plans, []);
});
await check('future letters stay out of the inbox body and the backup', async () => {
  const letter = { action: 'letter', token: E, title: 'Open later', text: 'Our surprise' };
  assert.equal((await call({ ...letter, date: '2099-02-29' })).status, 400);
  const { letters } = await call({ ...letter, date: '2099-12-25' });
  const open = { action: 'openLetter', id: letters[0].id };
  assert.equal((await call({ ...open, token: J })).error, 'sealed');
  assert.equal((await call({ ...open, token: E })).text, letter.text);
  const inbox = await call({ action: 'inbox', token: J });
  assert.equal(inbox.letters[0].opened, undefined);
  assert.ok(!JSON.stringify(inbox).includes(letter.text));
  assert.ok(!JSON.stringify(await call({ action: 'keepsBackup', token: J })).includes(letter.text));
});
await check('opening a letter twice plants it only once, alongside older memories', async () => {
  const garden = await call({ action: 'garden', token: E });
  assert.ok(garden.totals.note >= 74);
  const { letters } = await call({ action: 'letter', token: J, title: 'A quiet day', text: 'Here with you' });
  const open = { action: 'openLetter', token: E, id: letters[0].id };
  const preview = await call(open);
  assert.equal(preview.text, 'Here with you');
  assert.equal(preview.item.opened, undefined);
  assert.ok(!JSON.stringify(await call({ action: 'keepsBackup', token: J })).includes(preview.text));
  const first = await call({ ...open, confirm: true });
  assert.ok(first.item.opened);
  assert.equal((await call(open)).item.opened, first.item.opened);
  assert.equal((await call({ action: 'keeps', token: J })).keeps.filter((k) => k.kind === 'letter').length, 1);
  assert.deepEqual((await call({ action: 'garden', token: J })).totals, { ...garden.totals, letter: 1 });
});
await check('an album print travels on a boat, resurfaces and is removable by its author', async () => {
  const thumb = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2Q==';
  const image = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2Q==';
  const add = { action: 'addPhoto', token: E, image, thumb, date: '2026-01-12', caption: 'Sunshine' };
  assert.equal((await call({ ...add, image: 'not a picture' })).status, 400);
  const { photo } = await call(add);
  assert.equal(memoryOf([photo], Date.parse('2027-01-12T00:00Z')).keep.id, photo.id);
  const inbox = await call({ action: 'inbox', token: J });
  assert.deepEqual(inbox.album, { count: 1, rev: 1 });
  assert.ok(!JSON.stringify(inbox).includes('data:image'));
  assert.deepEqual((await call({ action: 'album', token: J })).photos, [{ ...photo, thumb }]);
  assert.equal((await call({ action: 'photo', token: J, id: photo.id })).image, image);
  const send = { action: 'note', token: E, text: 'From our trip', id: 'same-boat-twice', photo: photo.id };
  await call(send);
  await call(send);
  const { notes } = await call({ action: 'inbox', token: J });
  assert.deepEqual(notes.filter((n) => n.id === send.id).map((n) => n.photo), [photo.id]);
  await call({ action: 'read', token: J, id: send.id });
  await call(send);
  assert.ok(!(await call({ action: 'inbox', token: J })).notes.some((n) => n.id === send.id));
  const { book } = await call({ action: 'keepsBackup', token: J });
  assert.deepEqual(book.photos, [photo]);
  assert.equal(book.keeps[0].photo, photo.id);
  assert.deepEqual((await call({ action: 'keeps', token: J })).photos, [photo]);
  assert.equal((await call({ action: 'keeps', token: J, from: 60 })).photos, undefined);
  const remove = { action: 'removePhoto', id: photo.id };
  assert.equal((await call({ ...remove, token: J })).status, 404);
  assert.equal((await call({ ...remove, token: E })).status, 200);
  assert.equal((await call({ action: 'photo', token: J, id: photo.id })).status, 404);
  assert.equal((await call({ action: 'garden', token: E })).totals.photo, 1);
});

await check('concurrent retries of each new send only land once', async () => {
  const image = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2Q==';
  for (const body of [
    { action: 'addPhoto', image, thumb: image, caption: 'Only once', date: '2026-12-17' },
    { action: 'letter', title: 'Only once', text: 'Not yet opened' },
    { action: 'plan', title: 'Only once', at: Date.now() + 3600e3 },
  ]) {
    const send = () => call({ ...body, token: E, requestId: 'one-attempt' });
    const results = await Promise.all([send(), send(), send()]);
    for (const r of results) assert.equal(r.status, 200);
  }
  const inbox = await call({ action: 'inbox', token: J });
  assert.equal(inbox.letters.filter((l) => l.title === 'Only once').length, 1);
  assert.equal(inbox.plans.filter((p) => p.title === 'Only once').length, 1);
  assert.equal(inbox.album.count, 1);
});
await check('the last waiting boat has no expiry and is archived just once', async () => {
  const id = 'long-sleep';
  await call({ action: 'note', token: E, id, text: 'After a quiet month' });
  const [ttl, raw] = await store(['TTL', 'notes:Jonny'], ['HGET', 'notes:Jonny', id]);
  assert.equal(ttl, -1);
  await store(['HSET', 'notes:Jonny', id, JSON.stringify({ ...JSON.parse(raw), at: Date.now() - 31 * 864e5 })]);
  await Promise.all([J, J].map((token) => call({ action: 'inbox', token })));
  assert.equal((await call({ action: 'keeps', token: J })).keeps.filter((k) => k.id === id && k.unread).length, 1);
});
await check('a sealed photo only joins the album and garden when its recipient opens it', async () => {
  const image = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2Q==';
  const privatePhoto = { image, thumb: image, date: '2026-12-17', caption: 'Surprise inside' };
  const send = { action: 'note', token: J, id: 'sealed-boat-1', text: 'Unwrap me', privatePhoto };
  const before = await call({ action: 'garden', token: J });
  await call(send);
  await call(send);
  const inbox = await call({ action: 'inbox', token: E });
  const boat = inbox.notes.find((n) => n.id === send.id);
  assert.ok(boat.wrapped);
  assert.ok(!JSON.stringify(inbox).includes(privatePhoto.caption));
  for (const token of [J, E]) {
    const { book } = await call({ action: 'keepsBackup', token });
    assert.ok(!book.photos.some((p) => p.id === boat.photo));
    assert.equal((await call({ action: 'photo', id: boat.photo, token })).status, 404);
  }
  assert.equal((await call({ action: 'photo', id: boat.photo, token: J, reveal: true })).status, 404);
  assert.equal((await call({ action: 'garden', token: E })).totals.photo, before.totals.photo);
  assert.equal((await call({ action: 'photo', id: boat.photo, token: E, reveal: true })).image, image);
  await call({ action: 'read', token: E, id: send.id });
  assert.equal((await call({ action: 'album', token: J })).photos.filter((p) => p.id === boat.photo).length, 1);
  const garden = await call({ action: 'garden', token: J });
  assert.equal(garden.totals.photo, before.totals.photo + 1);
  assert.equal(garden.memories.at(-1).id, boat.id);
  assert.equal(garden.bed, garden.beds - 1);
  const first = await call({ action: 'garden', token: E, bed: 0 });
  assert.ok(first.beds > 1 && first.memories.length === 28);
});
await check('shared favourites stay attached to the right memory as the book grows', async () => {
  const { refs, keeps, photos } = await call({ action: 'keeps', token: E });
  const keys = [refs[0], photos[0].id];
  for (const key of keys) assert.equal((await call({ action: 'favourite', token: E, key, on: true })).status, 200);
  await store(['LPUSH', 'keeps:all', JSON.stringify({ kind: 'dish', at: Date.now(), name: 'Dinner' })]);
  const starred = await call({ action: 'keeps', token: J, starred: true });
  assert.deepEqual(starred.keeps, [keeps[0]]);
  assert.deepEqual((await call({ action: 'album', token: J, starred: true })).ids, [photos[0].id]);
  assert.deepEqual((await call({ action: 'keepsBackup', token: J })).book.favourites.sort(), keys.sort());
  for (const key of keys) await call({ action: 'favourite', token: J, key, on: false });
  assert.deepEqual((await call({ action: 'keeps', token: E, starred: true })).keeps, []);
});
await check('backups reach older letters and keep their place across new arrivals', async () => {
  const rows = Array.from({ length: 405 }, (_, i) => JSON.stringify({ kind: 'dish', name: 'Dinner ' + i, at: Date.now() }));
  await store(['LPUSH', 'keeps:all', ...rows]);
  const { book, cursor } = await call({ action: 'keepsBackup', token: E });
  assert.ok(cursor > 0);
  await store(['LPUSH', 'keeps:all', rows[0]]);
  const rest = await call({ action: 'keepsBackup', token: E, cursor });
  assert.equal(rest.cursor, 0);
  const all = [...book.keeps, ...rest.keeps];
  assert.equal(all.filter((k) => k.kind === 'letter' && k.text === 'Here with you').length, 1);
  assert.equal(all.filter((k) => k.name === 'Dinner 0').length, 1);
  assert.ok(!JSON.stringify(all).includes('Not yet opened'));
});

console.log(failed ? `\n${failed} broke, ${passed} fine` : `\nAll ${passed} fine`);
process.exit(failed ? 1 : 0);
