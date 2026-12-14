// Goes through the server's actions against the test server (dev/server.mjs, with the store fresh) and
// says what broke. Run it with the same made-up code:
//
//   SPRING_PIN=1234 node dev/check.mjs
//
// Restart the server before running it again: it counts on an empty store.
import assert from 'node:assert/strict';
import { memoryOf } from '../api/_features/keeps.js';

const BASE = `http://127.0.0.1:${Number(process.env.PORT) || 8766}`;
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

console.log(failed ? `\n${failed} broke, ${passed} fine` : `\nAll ${passed} fine`);
process.exit(failed ? 1 : 0);
