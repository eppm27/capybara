import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

// Serve only the app files. No credentials, live notifications or transport requests.
const root = new URL('../', import.meta.url);
const site = 'https://spring.test/';
const date = '2027-03-04T02:00:00Z';
const book = { version: 1, keeps: [{ kind: 'note', text: 'Hello', from: 'Jonny', to: 'Ellis', at: Date.parse(date) }], pressed: [], secrets: [] };
test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date(date));
  await page.route('**/*', async (route) => {
    const req = route.request();
    if (!req.url().startsWith(site)) return route.abort();
    const path = new URL(req.url()).pathname.slice(1) || 'index.html';
    if (path === 'api/spring') {
      const { action } = req.postDataJSON();
      const data = {
        inbox: { who: 'Ellis', bouquets: {}, gacha: { made: {}, custom: [], got: [] }, ver: 1 },
        trips: { routes: { 'central:rhodes': [] }, at: Date.parse(date) },
        keepsMemory: { day: '2027-03-04' }, keeps: { keeps: book.keeps }, keepsBackup: { book },
      };
      return route.fulfill({ json: { ok: true, ...data[action] } });
    }
    if (!/^(index\.html|card\.html|(css|js|images)\/[\w./-]+)$/.test(path)) return route.abort();
    await route.fulfill({ path: fileURLToPath(new URL(path, root)) });
  });
  await page.addInitScript(() => {
    const { localStorage } = globalThis;
    // Repeat the same swim, flower colours and weather on every run.
    let seed = 57;
    Math.random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    localStorage.setItem('spring.me', 'Ellis');
    localStorage.setItem('spring.token', 'fixture');
    localStorage.setItem('spring.forecast', JSON.stringify({
      at: Date.parse('2027-03-04T02:00:00Z'), now: { temp: 23, code: 1 },
      today: { code: 1, min: 18, max: 26, rain: 0, uv: 2 },
    }));
  });
  await page.goto(site);
  await expect(page.locator('#splash')).toBeHidden();
  await expect(page.locator('#dinner')).toBeVisible();
});

test.afterEach(async ({ page }) => {
  expect((await page.pageErrors()).map((e) => e.message)).toEqual([]);
});

// Check the actual screenshot for a painted centre and rim, without matching
// individual moving petals, waves, or platform-specific font pixels.
async function picture(page, info, name) {
  const png = await page.screenshot({ path: info.outputPath(name + '.png'), scale: 'css' });
  const colours = await page.evaluate(async (src) => {
    const { Image, document } = globalThis;
    const image = new Image();
    image.src = 'data:image/png;base64,' + src;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = image.width;
    canvas.height = image.height;
    const g = canvas.getContext('2d');
    g.drawImage(image, 0, 0);
    const r = document.getElementById('pond').getBoundingClientRect();
    const pixels = g.getImageData(r.x, r.y, r.width, r.height);
    const edge = new Set(), centre = new Set();
    for (let y = 0; y < pixels.height; y += 2) {
      for (let x = 0; x < pixels.width; x += 2) {
        const i = (y * pixels.width + x) * 4, p = pixels.data;
        const bucket = (p[i] >> 5) * 64 + (p[i + 1] >> 5) * 8 + (p[i + 2] >> 5);
        const border = Math.min(y, pixels.height - y, x, pixels.width - x);
        (border < pixels.height * .12 ? edge : centre).add(bucket);
      }
    }
    return [edge.size, centre.size];
  }, png.toString('base64'));
  expect(Math.min(...colours)).toBeGreaterThan(15);
}

test('portrait, settings, landscape and return', async ({ page }, info) => {
  const { width, height } = page.viewportSize();
  for (const w of [width, width === 390 ? 320 : 412]) {
    await page.setViewportSize({ width: w, height: w === 320 ? 568 : height });
    const cards = page.locator('.stack > :visible');
    await expect(cards).toHaveCount(5);
    const boxes = await cards.evaluateAll((nodes) => nodes.map((n) => n.getBoundingClientRect().toJSON()));
    let bottom = (await page.locator('#pond').boundingBox()).height;
    for (const b of boxes) {
      expect(b.y).toBeGreaterThan(bottom);
      expect(b.x).toBeGreaterThanOrEqual(0);
      expect(b.right).toBeLessThanOrEqual(w);
      bottom = b.bottom;
    }
    await picture(page, info, 'portrait-' + w);
  }
  await page.locator('#customise').click();
  await expect(page.locator('#preferences')).toBeVisible();
  await expect(page.locator('#preferences .go')).toBeInViewport({ ratio: .95 });
  await picture(page, info, 'settings');
  await page.getByRole('checkbox', { name: 'Flowers', exact: true }).uncheck();
  await page.locator('#preferences .go').click();
  await expect(page.locator('#flowers')).toBeHidden();
  await page.getByRole('button', { name: 'Right now' }).click();
  await page.reload();
  await expect(page.locator('#dinner')).toBeVisible();
  await expect(page.locator('#flowers')).toBeHidden();
  await expect(page.locator('#right-now')).toBeHidden();
  await expect(page.locator('#splash')).toBeHidden();
  await page.setViewportSize({ width: height, height: width });
  await expect(page.locator('.below')).toBeHidden();
  await expect(page.locator('#pond')).toHaveCSS('width', height + 'px');
  await picture(page, info, 'landscape');
  await page.setViewportSize({ width, height });
  await expect(page.locator('#customise')).toBeVisible();
});

test('sound is opt-in and suspends off screen', async ({ page }) => {
  // Playwright's Windows WebKit build may have no Web Audio implementation.
  if (!await page.evaluate('!!(window.AudioContext || window.webkitAudioContext)')) {
    await page.locator('#customise').click();
    await expect(page.locator('#sound')).toBeDisabled();
    await expect(page.locator('#sound-note')).toContainText('aren’t available');
    return;
  }
  // Observe the real audio graph without playing anything on the test machine.
  await page.addInitScript(() => {
    const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
    globalThis.AudioContext = class extends Audio {
      constructor() {
        super();
        globalThis.testAudio = this;
      }
      get destination() { return this.createGain(); }
    };
  });
  await page.reload();
  await expect(page.locator('#splash')).toBeHidden();
  await page.locator('#customise').click();
  await expect(page.locator('#sound')).not.toBeChecked();
  expect(await page.evaluate('!!window.testAudio')).toBe(false);
  await page.locator('#sound').check();
  const state = () => page.evaluate('window.testAudio?.state');
  await expect.poll(state).toBe('running');
  await page.evaluate("window.dispatchEvent(new Event('pagehide'))");
  await expect.poll(state).toBe('suspended');
  await page.evaluate("window.dispatchEvent(new Event('pageshow'))");
  await expect.poll(state).toBe('running');
  await page.locator('#sound').uncheck();
  await expect.poll(state).toBe('suspended');
});

test('trips and flights appear first and leave without changing dinner', async ({ page }, info) => {
  await page.evaluate(`(() => {
    const time = delta => ({ at: Date.now() + delta, sched: Date.now() + delta });
    travel.update({
      onways: { Jonny: { from: 'central', to: 'rhodes', lines: [], leaves: Date.now() - 3e5, arrives: Date.now() + 6e5 } },
      flights: { Ellis: [{ id: 'demo', number: 'QF1', from: { city: 'Sydney' }, to: { city: 'London' }, dep: time(-6e5), arr: time(9e6), phase: 'flying' }] },
    });
  })()`);
  await expect(page.locator('#onway')).toBeVisible();
  await expect(page.locator('#flights')).toBeVisible();
  await page.locator('[data-fly-card]').click();
  await expect(page.locator('#flights .sub')).toBeVisible();
  await picture(page, info, 'travel');
  await page.locator('[data-dinner-fold]').click();
  await page.evaluate('travel.update({ onways: {}, flights: { Ellis: [] } })');
  await expect(page.locator('#onway')).toBeHidden();
  await expect(page.locator('#flights')).toBeHidden();
  await expect(page.locator('#dinner .machine')).toBeVisible();
  await page.reload();
  await expect(page.locator('#dinner .machine')).toBeVisible();
});

test('back up the book even when no memory is due', async ({ page }) => {
  await page.locator('#keeps-card button').click();
  await page.locator('#backup').click();
  const downloaded = page.waitForEvent('download');
  await page.locator('#save-book').click();
  const file = await downloaded;
  expect(JSON.parse(await readFile(await file.path(), 'utf8'))).toEqual(book);
});

test('pending deliveries survive a reload and clear on reconnect', async ({ page }) => {
  await page.route('**/api/spring', (route) => route.abort());
  await page.evaluate("queue('heart', { at: Date.now() })");
  await page.reload();
  await expect(page.locator('#pending')).toHaveText('1 waiting to send');
  await page.unroute('**/api/spring');
  const sent = page.waitForRequest((r) => r.url().endsWith('api/spring') && r.postDataJSON().action === 'send');
  await page.evaluate(() => globalThis.dispatchEvent(new Event('online')));
  await sent;
  await expect(page.locator('#pending')).toBeHidden();
});

test('Sydney birthdays, anniversary, festival overlap and midnight', async ({ page }) => {
  const at = async (iso, expression) => {
    await page.clock.setFixedTime(new Date(iso));
    await page.evaluate('followClock(now())');
    return page.evaluate(expression);
  };
  expect(await at('2027-07-25T13:59:59Z', 'party')).toBeNull();
  expect(await at('2027-07-25T14:00:00Z', 'party')).toMatchObject({ who: 'Jonny', number: 25 });
  expect(await at('2027-10-26T13:00:00Z', 'party')).toMatchObject({ who: 'Ellis', number: 25 });
  expect(await at('2027-10-16T13:00:00Z', 'party')).toEqual({ kind: 'anniversary', number: 1 });
  expect(await at('2027-11-16T13:00:00Z', 'party.number')).toBe(13);
  expect(await at('2027-02-14T02:00:00Z', 'feast')).toBe('valentine');
  expect(await at('2027-12-24T13:00:00Z', '[festive,xmasDayNow]')).toEqual([true, true]);
  expect(await at('2027-12-26T13:00:00Z', '[festive,nyWishing]')).toEqual([false, true]);
  expect(await at('2027-12-31T12:59:59Z', 'nyCountdown')).toBe(true);
  expect(await at('2027-12-31T13:00:00Z', '[nyCountdown,nyDay]')).toEqual([false, true]);
  expect(await at('2028-01-01T13:00:00Z', 'nyDay')).toBe(false);
});

test('wake after midnight, even with motion reduced', async ({ page }, info) => {
  await page.evaluate("window.dispatchEvent(new Event('pagehide'))");
  expect(await page.evaluate('scene.width')).toBe(1);
  await page.clock.setFixedTime(new Date('2027-07-26T02:00:00Z'));
  const fresh = page.waitForRequest((r) => r.url().endsWith('api/spring') && r.postDataJSON().action === 'inbox');
  await page.evaluate("window.dispatchEvent(new Event('pageshow'))");
  expect((await fresh).postDataJSON().ver).toBeUndefined();
  expect(await page.evaluate('[party.who, seasonName, parked]')).toEqual(['Jonny', 'winter', false]);
  await picture(page, info, 'awake');
});

test('sunrise and sunset follow the local forecast', async ({ page }) => {
  const results = await page.evaluate(`(() => {
    daylight.take({ utc_offset_seconds: 36000, daily: { sunrise: ['2027-06-01T07:05'], sunset: ['2027-06-01T17:21'] } });
    return ['2027-05-31T21:05Z', '2027-06-01T02:00Z', '2027-06-01T07:21Z', '2027-06-01T13:00Z']
      .map((time) => clockLight(Date.parse(time)).sun);
  })()`);
  expect(results).toEqual([.56, 1, .8, .3]);
});

test.describe('moving spring', () => {
  test.use({ reducedMotion: 'no-preference' });
  test('all three visitors fly through, then leave the water clear', async ({ page }) => {
    const visitors = await page.evaluate(`(() => {
      const seen = [];
      ctx.save();
      for (const t of [20, 85, 150]) {
        idleSpring.visit(t);
        ctx.clearRect(0, 0, VW, VH);
        idleSpring.drawVisitor(t + 4);
        const pixels = ctx.getImageData(0, 0, scene.width, scene.height).data;
        seen.push(pixels.filter((v, i) => i % 4 === 3 && v > 0).length);
        idleSpring.visit(t + 12);
        ctx.clearRect(0, 0, VW, VH);
        idleSpring.drawVisitor(t + 12);
        if (ctx.getImageData(0, 0, scene.width, scene.height).data.some(Boolean)) throw Error('Visitor stayed');
      }
      ctx.restore();
      return seen;
    })()`);
    expect(Math.min(...visitors)).toBeGreaterThan(30);
    expect(new Set(visitors).size).toBe(3);
  });
  test('a passing touch, a nose boop, a swim apart and a new cuddle', async ({ page }, info) => {
    await page.evaluate(`(() => {
      const r = pond.getBoundingClientRect();
      Object.assign(steam[0], { x: 460, y: 300, age: 2 });
      pond.dispatchEvent(new PointerEvent('pointermove', { pointerType: 'touch', clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 }));
    })()`);
    expect(await page.evaluate('steam[0].gustX')).toBeGreaterThan(0);
    const contact = await page.evaluate(`(() => {
      // Advance the real simulation in small steps without waiting a minute.
      for (let i = 1; i <= 1800; i++) {
        const t = i / 30;
        update(t, 1 / 30);
        if (pair?.boopDone && t >= pair.boopAt + 1.3) {
          cancelAnimationFrame(frameId);
          draw(t);
          return t;
        }
      }
      return 0;
    })()`);
    expect(contact).toBeGreaterThan(12);
    await picture(page, info, 'nose-boop');
    expect(await page.evaluate(`(() => {
      let parted = false;
      for (let i = 1; i <= 1800; i++) {
        const t = ${contact} + i / 30;
        update(t, 1 / 30);
        if (!pair) parted = true;
        if (parted && pair && capys.every(c => c.snug)) return true;
      }
      return false;
    })()`)).toBe(true);
    expect(await page.evaluate('slips')).toBe(0);
  });
});
