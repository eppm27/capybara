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
    if (req.url().startsWith('blob:' + site)) return route.continue();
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
    await expect(cards).toHaveCount(8);
    await expect(page.locator('.journal-card svg.mini[aria-hidden=true]:visible')).toHaveCount(3);
    const boxes = await cards.evaluateAll((nodes) => nodes.map((n) => n.getBoundingClientRect().toJSON()));
    let bottom = (await page.locator('#pond').boundingBox()).height;
    for (const b of boxes) {
      expect(b.y).toBeGreaterThan(bottom);
      expect(b.x).toBeGreaterThanOrEqual(0);
      expect(b.right).toBeLessThanOrEqual(w);
      bottom = b.bottom;
    }
    await picture(page, info, 'portrait-' + w);
    if (w === width) {
      const rightNow = page.getByRole('button', { name: 'Right now' });
      await rightNow.click();
      await expect(page.locator('#garden-card svg')).toBeInViewport({ ratio: 1 });
      await page.locator('.below').screenshot({ path: info.outputPath('card-icons.png'), scale: 'css' });
      await rightNow.click();
    }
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

test('the rock controls, Christmas star and Easter eggs respond where they are drawn', async ({ page }, info) => {
  const tap = async (expression) => {
    const [x, y] = await page.evaluate(`(() => {
      const p = ${expression}, box = pond.getBoundingClientRect();
      return [box.x + p.x * box.width / VW, box.y + p.y * box.height / VH];
    })()`);
    await page.touchscreen.tap(x, y);
  };
  for (const [spot, id] of [['SUITCASE', 'fly'], ['NOTEPAD', 'boat'], ['WARDROBE', 'wear']]) {
    await tap(spot);
    const box = page.locator('#' + id);
    await expect(box).toBeVisible();
    await box.evaluate((d) => d.close());
  }
  for (const name of ['gym', 'nap', 'cook', 'game']) {
    await tap('CORNERS.' + name + '.prop');
    expect(await page.evaluate('activity')).toBe(name);
  }
  await page.goto(site + '?day=12-25&season=summer&light=night');
  await expect(page.locator('#splash')).toBeHidden();
  expect(await page.evaluate('mandarins.every(m => clearOf(floaters(now()), m.x, m.y, 18))')).toBe(true);
  await picture(page, info, 'christmas');
  await tap('({x:TREE.x, y:TREE.y-112})');
  expect(await page.evaluate('treeShineAt')).toBeGreaterThanOrEqual(0);
  await page.goto(site + '?day=03-28');
  await expect(page.locator('#splash')).toBeHidden();
  await picture(page, info, 'easter');
  for (let i = 0; i < 6; i++) await tap('EGG_SPOTS[' + i + ']');
  expect(await page.evaluate('eggsFound.length')).toBe(6);
  await expect(page.locator('dialog[open]')).toHaveCount(0);
});

test('the meadow, pressed collection and shared book stay in sync', async ({ page }, info) => {
  const result = await page.evaluate(`(() => {
    const seen = new Set();
    for (let i = 0; i < 365; i++) {
      const day = new Date(2027, 0, i + 1, 12);
      const field = meadowFor(day, false), seeded = meadowFor(day, true);
      if (field.spots.length !== 21 || !seeded.spots[10].rare) throw Error('Missing spot');
      field.spots.forEach((s, j) => {
        if (j !== 10 && s.k !== seeded.spots[j].k) throw Error('Bee moved a stem');
        if (!FLOWER_ART[s.k] || !FLOWERS.some(f => f.kind === s.k)) throw Error('Unknown stem');
        seen.add(s.k);
      });
    }
    pressedKinds = [...seen];
    return [seen.size, FLOWERS.length];
  })()`);
  expect(result).toEqual([38, 38]);
  await page.locator('#flowers [data-fold]').click();
  await expect(page.locator('#flowers')).not.toContainText('Keepsakes');
  await page.getByRole('button', { name: 'Pressed flowers ›' }).click();
  await expect(page.locator('#keeps-title')).toHaveText('Pressed flowers');
  await expect(page.locator('#keeps .switch')).toBeHidden();
  await expect(page.locator('#backup')).toBeHidden();
  await expect(page.locator('#pressed-total')).toContainText('38 of 38');
  await page.locator('[data-tab=rare]').click();
  await expect(page.locator('#pressed-grid .got')).toHaveCount(4);
  await page.screenshot({ path: info.outputPath('pressed.png'), scale: 'css' });
  await page.locator('#keeps-done').click();
  await page.locator('#keeps-card .strip').click();
  await expect(page.locator('#keeps .switch')).toBeVisible();
  await expect(page.locator('#backup')).toBeVisible();
  await page.locator('#keeps-done').click();
  await page.locator('#flowers .more [data-flowers=pick]').click();
  await page.locator('#bloom-track .grow').first().click();
  await expect(page.locator('#bloom-send')).toBeEnabled();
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

test('drag a snack to Jonny, then bring Ellis over for a cuddle', async ({ page }, info) => {
  const box = await page.locator('#pond').boundingBox();
  const drag = async (x, y, dx, dy) => {
    const sent = page.waitForRequest((r) => r.url().endsWith('api/spring') && r.postDataJSON().action === 'play', { timeout: 4000 });
    const move = (a, b) => page.mouse.move(box.x + a * box.width / 900, box.y + b * box.height / 600);
    await move(x, y);
    await page.mouse.down();
    await move(dx, dy);
    await page.mouse.up();
    return (await sent).postDataJSON().kind;
  };
  expect(await drag(300, 200, 412, 330)).toBe('feed');
  expect(await page.evaluate('mandarins.length')).toBe(1);
  expect(await drag(560, 290, 415, 320)).toBe('cuddle');
  expect(await page.evaluate('capys.every(c => c.snug) && !springPlay.holding()')).toBe(true);
  await picture(page, info, 'cuddle');
});

test('a snack and a cuddle together play once on the receiving phone', async ({ page }) => {
  await page.route('**/api/spring', (route) => {
    if (route.request().postDataJSON().action !== 'inbox') return route.fallback();
    const plays = ['feed', 'cuddle'].map((kind) => ({ kind, at: Date.parse(date), from: 'Jonny' }));
    return route.fulfill({ json: { ok: true, who: 'Ellis', plays } });
  });
  await page.evaluate('lastLook = 0; checkInbox()');
  expect(await page.evaluate('springPlay.chew(capyNamed(me), now())')).toBe(1);
  expect(await page.evaluate('springPlay.cuddling(now())')).toBe(true);
  await page.evaluate('pair = null; lastLook = 0; checkInbox()');
  expect(await page.evaluate('pair')).toBeNull();
});

test('first load can retry a single unavailable script while online', async ({ page }) => {
  await page.route('**/js/cards/garden.js', (route) => route.fulfill({ status: 503 }), { times: 1 });
  await page.reload();
  await page.getByRole('button', { name: 'Try again', exact: true }).click();
  await expect(page.locator('#splash')).toBeHidden();
  await expect(page.locator('#garden-card')).toBeVisible();
});

test('an inbox refresh cannot swallow a letter in the middle of opening', async ({ page }) => {
  const item = { id: 'slow', title: 'After the rain', from: 'Jonny', to: 'Ellis', sent: Date.parse(date) };
  const refresh = () => page.evaluate(`ourLetters.take([${JSON.stringify(item)}])`);
  let visible;
  await page.route('**/api/spring', async (route) => {
    const { action, confirm } = route.request().postDataJSON();
    if (action !== 'openLetter') return route.fallback();
    if (confirm) visible = await page.locator('#unfold').isVisible();
    else await refresh();
    return route.fulfill({ json: { ok: true, item, text: 'A rainbow' } });
  });
  await refresh();
  await page.locator('#letters-card button').click();
  await page.locator('#letter-list button').first().click();
  await expect(page.locator('#unfold')).toContainText('A rainbow');
  await expect.poll(() => visible).toBe(true);
});

test('a sealed letter becomes available at midnight in Sydney', async ({ page }) => {
  await page.evaluate(`ourLetters.take([{ id: 'l', sent: Date.now(), from: 'Jonny', to: 'Ellis', title: 'Tomorrow', date: '2027-03-05' }])`);
  await page.locator('#letters-card button').click();
  await expect(page.locator('#letter-list button')).toBeDisabled();
  await page.clock.setFixedTime(new Date('2027-03-04T13:00:00Z'));
  await page.evaluate("document.dispatchEvent(new Event('visibilitychange'))");
  await expect(page.locator('#letter-list button')).toBeEnabled();
  await expect(page.locator('#letters-card')).toContainText('A letter for you');
});

test.describe('shared calendars away from Sydney', () => {
  // Still the 3rd on this phone, already the 4th at home.
  test.use({ timezoneId: 'America/Los_Angeles' });

  test('letter calendar saves the seal date with the draft and sends it in Sydney time', async ({ page }, info) => {
    let sent;
    await page.route('**/api/spring', route => {
      const body = route.request().postDataJSON();
      if (body.action !== 'letter') return route.fallback();
      sent = body;
      return route.fulfill({ json: { ok: true, letters: [{ ...body, id: 'l', from: 'Ellis', to: 'Jonny' }] } });
    });
    const form = page.locator('#letter-form'), cal = form.locator('.cal');
    await page.locator('#letters-card button').click();
    await page.locator('#letters [data-add]').click();
    await expect(form.getByText('Anytime')).toHaveAttribute('aria-pressed', 'true');
    await form.locator('.prompts button').first().click();
    await form.locator('textarea').fill('Counting down the days');
    await form.getByText('Tomorrow').click();
    await form.getByText('Another day').click();
    await expect(cal.locator('.today')).toHaveAttribute('data-pick', '2027-03-04');
    await expect(cal.locator('[aria-pressed=true]')).toHaveAttribute('data-pick', '2027-03-05');
    await expect(cal.locator('[data-pick="2027-03-03"]')).toBeDisabled();
    await expect(cal.getByLabel('Month before')).toBeDisabled();
    await page.screenshot({ path: info.outputPath('letter-calendar.png'), scale: 'css' });
    await cal.getByLabel('Month after').click();
    await cal.locator('[data-pick="2027-04-18"]').click();
    await expect(cal).toBeHidden();
    await page.reload();
    await expect(page.locator('#splash')).toBeHidden();
    await page.locator('#letters-card button').click();
    await page.getByText('Continue draft').click();
    await form.locator('.other').click();
    await expect(cal.locator('[aria-pressed=true]')).toHaveAttribute('data-pick', '2027-04-18');
    await form.locator('.go').click();
    await expect(page.locator('#letter-list')).toContainText('Sealed until');
    expect(sent.date).toBe('2027-04-18');
    await page.locator('#letters [data-add]').click();
    await expect(form.getByText('Anytime')).toHaveAttribute('aria-pressed', 'true');
  });

  test('an expired draft date needs a fresh choice and Anytime clears the seal', async ({ page }) => {
    const dates = [];
    await page.route('**/api/spring', route => {
      const body = route.request().postDataJSON();
      if (body.action !== 'letter') return route.fallback();
      dates.push(body.date);
      return route.fulfill({ json: { ok: true, letters: [] } });
    });
    const form = page.locator('#letter-form');
    await page.locator('#letters-card button').click();
    await page.locator('#letters [data-add]').click();
    await form.locator('.prompts button').first().click();
    await form.locator('textarea').fill('Right here');
    await form.getByText('Tomorrow').click();
    await page.clock.setFixedTime(new Date('2027-04-01T02:00:00Z'));
    await page.evaluate("document.dispatchEvent(new Event('visibilitychange'))");
    await expect(form.locator('.other')).toContainText('Mar');
    await form.locator('.go').click();
    await expect(page.locator('#letters [role=status]')).toContainText('passed in Sydney');
    await form.locator('.other').click();
    await expect(form.locator('.cal .today')).toHaveAttribute('data-pick', '2027-04-01');
    await form.getByText('Anytime').click();
    await form.locator('.go').click();
    await expect(page.locator('#letters [role=status]')).toContainText('Sealed and sent');
    expect(dates).toEqual(['']);
  });

  test('photo calendar can go back by year, save leap day and start fresh', async ({ page }, info) => {
    let photo;
    await page.route('**/api/spring', route => {
      const body = route.request().postDataJSON();
      if (body.action === 'addPhoto') photo = { id: 'p', thumb: body.thumb, date: body.date };
      else if (body.action !== 'album') return route.fallback();
      return route.fulfill({ json: { ok: true, photos: photo ? [photo] : [], rev: photo ? 1 : 0 } });
    });
    const form = page.locator('#photo-form'), cal = form.locator('.cal');
    const choose = () => form.locator('[type=file]').setInputFiles(fileURLToPath(new URL('images/preview.jpg', root)));
    await page.locator('#keeps-card button').click();
    await page.locator('#keeps-tab-photos').click();
    await choose();
    await expect(form.getByText('Today')).toHaveAttribute('aria-pressed', 'true');
    await form.getByText('Yesterday').click();
    await form.getByText('Another day').click();
    await expect(cal.locator('.today')).toHaveAttribute('data-pick', '2027-03-04');
    await expect(cal.locator('[aria-pressed=true]')).toHaveAttribute('data-pick', '2027-03-03');
    await expect(form.locator('img')).toBeInViewport({ ratio: 0.99 });
    await page.screenshot({ path: info.outputPath('photo-calendar.png'), scale: 'css' });
    for (let i = 0; i < 3; i++) await cal.getByLabel('Year before').click();
    await cal.getByLabel('Month before').click();
    await cal.locator('[data-pick="2024-02-29"]').click();
    await expect(cal).toBeHidden();
    await expect(form.locator('.other')).toContainText('2024');
    await form.locator('.go').click();
    await expect(page.locator('#prints img')).toHaveAttribute('alt', /29 Feb 2024/);
    expect(photo.date).toBe('2024-02-29');
    await page.setViewportSize({ width: 320, height: 568 });
    await choose();
    await expect(form.getByText('Today')).toHaveAttribute('aria-pressed', 'true');
    await form.getByText('Another day').click();
    await expect(cal.locator('[aria-pressed=true]')).toHaveAttribute('data-pick', '2027-03-04');
    expect(await page.locator('#photos').evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
    await page.screenshot({ path: info.outputPath('photo-small.png'), scale: 'css' });
  });
});

test('Our plans uses the flight calendar and keeps the time when picking and editing', async ({ page }, info) => {
  const saved = [];
  await page.route('**/api/spring', route => {
    const body = route.request().postDataJSON();
    if (body.action !== 'plan') return route.fallback();
    saved.push(body);
    return route.fulfill({ json: { ok: true, plans: [{ ...body, id: 'picnic' }] } });
  });
  await page.locator('#plans-card button').click();
  await page.locator('#plans [data-add]').click();
  const form = page.locator('#plan-form'), cal = form.locator('.cal'), time = form.locator('[name=time]');
  await form.locator('[name=title]').fill('A picnic for two');
  await expect(time).toHaveValue('14:00');
  await expect(form.getByText('Today', { exact: true })).toHaveAttribute('aria-pressed', 'true');
  await time.fill('17:45');
  await form.getByText('Tomorrow').click();
  await form.getByText('Another day').click();
  await expect(cal.locator('.today')).toHaveAttribute('data-pick', '2027-03-04');
  await expect(cal.locator('[aria-pressed=true]')).toHaveAttribute('data-pick', '2027-03-05');
  await expect(cal.locator('[data-pick="2027-03-03"]')).toBeDisabled();
  await expect(cal.getByLabel('Month before')).toBeDisabled();
  await page.locator('#plans').screenshot({ path: info.outputPath('plans-calendar.png') });
  await cal.getByLabel('Month after').click();
  await cal.getByLabel('Month after').click();
  await expect(cal.locator('.head b')).toHaveText('May 2027');
  await cal.locator('[data-pick="2027-05-17"]').click();
  await expect(cal).toBeHidden();
  await expect(time).toHaveValue('17:45');
  await form.locator('.go').click();
  await page.locator('#plan-list button').click();
  expect(saved[0].at).toBe(Date.parse('2027-05-17T17:45:00+10:00'));
  await expect(time).toHaveValue('17:45');
  await form.locator('.other').click();
  await expect(cal.locator('[aria-pressed=true]')).toHaveAttribute('data-pick', '2027-05-17');
  await form.getByText('Today', { exact: true }).click();
  await expect(cal).toBeHidden();
  await time.fill('12:00');
  await form.locator('.go').click();
  await expect(page.locator('#plans [role=status]')).toContainText('time ahead');
  await form.getByText('Tomorrow').click();
  await form.locator('.go').click();
  await expect(page.locator('#plan-list button')).toBeVisible();
  expect(saved).toHaveLength(2);
  expect(saved[1]).toMatchObject({ id: 'picnic', at: Date.parse('2027-03-05T12:00:00+11:00') });
  await page.locator('#plans [data-close]').click();
  await page.evaluate('openFly()');
  await page.locator('#fly .other').click();
  await expect(page.locator('#fly-cal [data-pick="2027-03-03"]')).toBeEnabled();
  await expect(page.locator('#fly-cal [data-pick="2027-03-02"]')).toBeDisabled();
  await expect(page.locator('#fly-cal .today')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#fly-cal [data-pick="2027-03-23"]').click();
  await expect(page.locator('#fly-cal')).toBeHidden();
  expect(await page.evaluate('flightDate.value')).toBe('2027-03-23');
});

test('plan calendar handles clock changes, later years and a small phone', async ({ page }, info) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.clock.setFixedTime(new Date('2027-04-03T13:30:00Z'));
  await page.evaluate('ourPlans.take([{ id:"x", title:"Later", at: Date.parse("2029-02-28T08:00:00Z") }]); ourPlans.open()');
  const form = page.locator('#plan-form'), cal = form.locator('.cal');
  await page.locator('#plan-list button').click();
  await expect(form.locator('.other')).toContainText('2029');
  await form.locator('.other').click();
  await expect(cal.locator('[aria-pressed=true]')).toHaveAttribute('data-pick', '2029-02-28');
  await expect(cal.locator('[data-pick="2029-02-28"]')).toBeEnabled();
  await page.screenshot({ path: info.outputPath('plan-small.png') });
  expect(await page.locator('#plans').evaluate(d => d.scrollWidth <= d.clientWidth + 1)).toBe(true);
  await form.getByText('Tomorrow').click();
  await form.locator('.other').click();
  await expect(cal.locator('[aria-pressed=true]')).toHaveAttribute('data-pick', '2027-04-05');
  await form.locator('[data-cancel]').click();
  // Editing just the title must keep the second 2:30am when the clocks go back.
  const repeated = Date.parse('2027-04-04T02:30:00+10:00');
  await page.evaluate(`ourPlans.take([{ id:"repeat", title:"Late night", at: ${repeated} }])`);
  await page.locator('#plan-list button').click();
  await expect(form.locator('[name=time]')).toHaveValue('02:30');
  await form.locator('[name=title]').fill('A late night');
  const saving = page.waitForRequest(req => req.url().endsWith('api/spring') && req.postDataJSON().action === 'plan');
  await page.route('**/api/spring', route => route.request().postDataJSON().action === 'plan'
    ? route.fulfill({ json: { ok: true, plans: [] } }) : route.fallback());
  await form.locator('.go').click();
  expect((await saving).postDataJSON().at).toBe(repeated);
  await page.clock.setFixedTime(new Date('2027-10-02T02:00:00Z'));
  await page.locator('#plans [data-add]').click();
  await expect(cal).toBeHidden();
  await form.locator('[name=title]').fill('A very early start');
  await form.getByText('Tomorrow').click();
  await form.locator('[name=time]').fill('02:30');
  await form.locator('.go').click();
  await expect(page.locator('#plans [role=status]')).toContainText('clocks skip');
});

test('save a plan, write and unfold a letter, visit the garden', async ({ page }, info) => {
  let letter;
  await page.route('**/api/spring', (route) => {
    const { action, title, at, text, place } = route.request().postDataJSON();
    if (action === 'plan') return route.fulfill({ json: { ok: true, plans: [{ id: 'p', title, place, at }] } });
    if (action === 'letter') {
      letter = { id: 'l', title, from: 'Ellis', to: 'Jonny', sent: Date.parse(date) };
      expect(text).toBe('Here with you');
      return route.fulfill({ json: { ok: true, letters: [letter] } });
    }
    if (action === 'openLetter') return route.fulfill({ json: { ok: true, item: letter, text: 'Here with you' } });
    if (action === 'garden') return route.fulfill({ json: { ok: true, totals: { note: 9, dish: 5, flowers: 13, photo: 2 }, flowers: ['rose'], rare: ['clover'] } });
    return route.fallback();
  });
  await page.locator('#plans-card button').click();
  await page.locator('#plans [data-add]').click();
  await page.locator('#plan-form [name=title]').fill('Picnic');
  await page.locator('#plan-form [name=place]').fill('By the bay');
  await page.locator('#plan-form .go').click();
  await expect(page.locator('#plan-list')).toContainText('By the bay');
  await page.locator('#plans [data-close]').click();
  await expect(page.locator('#plans-card')).toContainText('In 1h 0m · Picnic');
  await page.locator('#letters-card button').click();
  await page.locator('#letters [data-add]').click();
  await page.locator('#letter-form .prompts button').first().click();
  await page.locator('#letter-form textarea').fill('Here with you');
  await page.screenshot({ path: info.outputPath('letter.png'), scale: 'css' });
  await page.locator('#letter-form .go').click();
  await expect(page.locator('#letter-list')).toContainText('You miss me');
  await page.locator('#letter-list button').click();
  await expect(page.locator('#unfold')).toContainText('Here with you');
  await page.screenshot({ path: info.outputPath('opened-letter.png'), scale: 'css' });
  await page.locator('#unfold .go').click();
  await page.locator('#letters [data-close]').click();
  await page.locator('#garden-card button').click();
  await expect(page.locator('#garden .beds button')).toHaveCount(28);
  await expect(page.locator('#garden .garden-count')).toHaveText('29 moments planted · autumn');
  expect(await page.locator('#garden .beds button').evaluateAll((flowers) => flowers.every((b) => {
    const r = b.getBoundingClientRect();
    return globalThis.document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.closest('button') === b;
  }))).toBe(true);
  await page.locator('#garden .beds button').first().click();
  await expect(page.locator('#garden [role=status]')).toContainText('Rose');
  await page.screenshot({ path: info.outputPath('garden.png'), scale: 'css' });
});

test('saved stationery and words survive a reload and can be discarded', async ({ page }) => {
  await page.locator('#letters-card button').click();
  await page.locator('#letters [data-add]').click();
  await page.locator('#letter-form [name=title]').fill('A long day');
  await page.locator('#letter-form button[data-paper=lilac]').click();
  await page.locator('#letter-form textarea').fill('I’m here');
  await page.reload();
  await expect(page.locator('#splash')).toBeHidden();
  await page.locator('#letters-card button').click();
  await page.getByText('Continue draft').click();
  await expect(page.locator('#letter-form textarea')).toHaveValue('I’m here');
  await expect(page.locator('#letter-form textarea')).toHaveAttribute('data-paper', 'lilac');
  await page.locator('#discard-draft').click();
  await page.locator('#discard-draft').click();
  await page.locator('#letters [data-add]').click();
  await expect(page.locator('#letter-form textarea')).toHaveValue('');
});

test('garden beds, fireflies and an anniversary memory', async ({ page }, info) => {
  await page.clock.setFixedTime(new Date('2027-03-04T12:00:00Z'));
  await page.route('**/api/spring', (route) => {
    const { action, bed } = route.request().postDataJSON();
    if (action !== 'garden') return route.fallback();
    const memories = Array.from({ length: bed === 0 ? 28 : 7 }, (_, i) => ({
      kind: 'note', from: 'Jonny', at: Date.parse(i ? date : '2027-02-17T00:00Z'), text: 'Meet me by the spring'
    }));
    return route.fulfill({ json: { ok: true, memories, bed: bed ?? 1, beds: 2, totals: { note: 35 }, flowers: [], rare: [] } });
  });
  await page.locator('#garden-card button').click();
  await expect(page.locator('#garden .firefly')).toHaveCount(15);
  await expect(page.locator('#garden .beds button')).toHaveCount(7);
  await page.screenshot({ path: info.outputPath('bamboo.png'), scale: 'css' });
  await page.locator('#garden [data-bed="0"]').click();
  await expect(page.locator('#garden .beds button')).toHaveCount(28);
  await page.locator('#garden [data-i="0"]').click();
  await expect(page.locator('#garden [role=status]')).toContainText('Anniversary');
  await expect(page.locator('.garden-story')).toContainText('Meet me by the spring');
  await page.screenshot({ path: info.outputPath('night-garden.png'), scale: 'css' });
});

test('swipe between two photos and favourite one', async ({ page }) => {
  const image = 'data:image/jpeg;base64,' + (await readFile(new URL('images/preview.jpg', root))).toString('base64');
  const photos = ['First', 'Second'].map((caption) => ({ id: caption, caption, date: '2026-12-01', thumb: image, from: 'Jonny' }));
  let favourite;
  await page.route('**/api/spring', (route) => {
    const { action, id, key, on } = route.request().postDataJSON();
    const send = (data) => route.fulfill({ json: { ok: true, ...data } });
    if (action === 'album') return send({ photos, rev: 1, limit: 60 });
    if (action === 'photo') return send({ photo: photos.find((p) => p.id === id), image });
    if (action === 'favourite') { favourite = on ? key : null; return send({}); }
    return route.fallback();
  });
  await page.locator('#keeps-card button').click();
  await page.locator('#keeps-tab-photos').click();
  await page.locator('#prints button').first().click();
  await expect(page.locator('#print figcaption')).toHaveText('First');
  const box = await page.locator('#zoom-frame').boundingBox();
  await page.mouse.move(box.x + box.width * .75, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * .25, box.y + box.height / 2, { steps: 4 });
  await page.mouse.up();
  await expect(page.locator('#print figcaption')).toHaveText('Second');
  await page.locator('#print-star').click();
  await expect.poll(() => favourite).toBe('Second');
  await expect(page.locator('#remove-print')).toBeHidden();
  await page.locator('#print-prev').click();
  await expect(page.locator('#print figcaption')).toHaveText('First');
});

test('make a print, back it up, and retry a photo boat offline', async ({ page }, info) => {
  let photo, image, thumb, attempts = 0;
  await page.route('**/api/spring', (route) => {
    const body = route.request().postDataJSON();
    const send = (data) => route.fulfill({ json: { ok: true, ...data } });
    switch (body.action) {
      case 'addPhoto':
        photo = { id: 'photo-1', date: body.date, caption: body.caption, from: 'Ellis' };
        image = body.image;
        thumb = body.thumb;
        return send({ photo });
      case 'album': return send({ photos: photo ? [{ ...photo, thumb }] : [], limit: 60, rev: photo ? 1 : 0 });
      case 'photo': return send({ photo, image });
      case 'keepsBackup': return send({ book: { ...book, photos: [photo] } });
      case 'keeps': return send({ keeps: book.keeps, photos: photo ? [photo] : [] });
      case 'note':
        expect(body.photo).toBe(photo.id);
        return ++attempts === 1 ? route.abort() : send({});
      default: return route.fallback();
    }
  });
  await page.locator('#keeps-card button').click();
  await page.locator('#keeps-tab-photos').click();
  await page.locator('#photo-form [type=file]').setInputFiles(fileURLToPath(new URL('images/preview.jpg', root)));
  await expect(page.locator('#photo-fields')).toBeVisible();
  await page.locator('#photo-form [name=caption]').fill('A sunny afternoon');
  await page.locator('#photo-form .go').click();
  await expect(page.locator('#prints')).toContainText('A sunny afternoon');
  expect(image.startsWith('data:image/jpeg;base64,/9j/')).toBe(true);
  expect(image.length).toBeLessThanOrEqual(220000);
  expect(thumb.length).toBeLessThanOrEqual(12000);
  await page.screenshot({ path: info.outputPath('photos.png'), scale: 'css' });
  await page.locator('#prints button').click();
  await expect(page.locator('#print figcaption')).toHaveText(photo.caption);
  await page.screenshot({ path: info.outputPath('full-photo.png'), scale: 'css' });
  await page.locator('#print-zoom').click();
  await expect(page.locator('#print img')).toHaveCSS('transform', 'matrix(2.5, 0, 0, 2.5, 0, 0)');
  await page.locator('#print-zoom').click();
  await page.locator('#print .go').click();
  await page.locator('#keeps-tab-book').click();
  await expect(page.locator('#keeps-list .photo')).toContainText('A sunny afternoon');
  await page.locator('#keeps-list [data-print]').click();
  await expect(page.locator('#print img')).toBeVisible();
  await page.locator('#print .go').click();
  await page.locator('#backup').click();
  const download = page.waitForEvent('download');
  await page.locator('#save-book').click();
  const backup = JSON.parse(await readFile(await (await download).path(), 'utf8'));
  expect(backup.photos[0].image === image).toBe(true);
  await page.locator('#keeps-done').click();
  await page.evaluate('openBoat()');
  await page.locator('#boat-text').fill('For you');
  await page.locator('#attach-print').click();
  await page.locator('#prints button').click();
  await expect(page.locator('#attach-print')).toContainText('Photo attached');
  await page.locator('#boat-go').click();
  await expect(page.locator('#pending')).toHaveText('1 waiting to send');
  await page.evaluate("window.dispatchEvent(new Event('online'))");
  await expect(page.locator('#pending')).toBeHidden();
  expect(attempts).toBe(2);
});

test('the festive wardrobe previews both capybaras without dressing either one', async ({ page }, info) => {
  const worn = () => page.evaluate('JSON.stringify(outfits)');
  const before = await worn(), writes = [];
  page.on('request', (r) => {
    if (r.url().endsWith('api/spring') && r.postDataJSON().action === 'outfit') writes.push(r);
  });
  await page.evaluate('openWear()');
  await page.getByRole('button', { name: 'Festive looks' }).click();
  const buttons = page.locator('#look-list button');
  await expect(buttons).toHaveCount(14);
  const images = new Set();
  for (const b of await buttons.all()) {
    await b.click();
    await expect(b).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#look-name')).toHaveText(await b.textContent());
    images.add(await page.locator('#look-pond').evaluate((c) => c.toDataURL()));
  }
  expect(images.size).toBe(14);
  await page.screenshot({ path: info.outputPath('festive-wardrobe.png'), scale: 'css' });
  await page.locator('#wear-looks [aria-label="Next look"]').click();
  await expect(page.locator('#look-name')).toHaveText('Lunar New Year');
  const canvas = page.locator('#look-pond');
  const r = await canvas.boundingBox();
  await page.mouse.move(r.x + r.width * .2, r.y + 30);
  await page.mouse.down();
  await page.mouse.move(r.x + r.width * .8, r.y + 30);
  await page.mouse.up();
  await expect(page.locator('#look-name')).toHaveText('Christmas');
  for (const size of [{ width: 320, height: 568 }, { width: 844, height: 390 }]) {
    await page.setViewportSize(size);
    await expect(canvas).toBeInViewport();
    expect(await page.locator('#wear').evaluate(d => d.scrollWidth <= d.clientWidth + 1)).toBe(true);
  }
  await page.getByRole('button', { name: 'Clothes', exact: true }).click();
  await expect(page.locator('#wear-rows')).toBeVisible();
  expect(await worn()).toEqual(before);
  expect(writes).toHaveLength(0);
});

test('the bamboo and lanterns leave the water clear after their surprises', async ({ page }, info) => {
  const before = await page.evaluate('mandarins.length');
  for (const spot of ['({x:TUBE.x1,y:TUBE.y1})', 'LANTERNS[0]', 'LANTERNS[1]']) {
    const [x, y] = await page.evaluate(`(() => {
      const p = ${spot}, r = pond.getBoundingClientRect();
      return [r.left + p.x * r.width / VW, r.top + p.y * r.height / VH];
    })()`);
    await page.touchscreen.tap(x, y);
  }
  expect(await page.evaluate('mandarins.length')).toBe(before);
  await expect(page.locator('dialog[open]')).toHaveCount(0);
  await picture(page, info, 'firefly-heart');
  const marks = await page.evaluate(`(() => {
    const render = (t) => {
      ctx.clearRect(0, 0, VW, VH);
      rockTaps.draw(t);
      return ctx.getImageData(0, 0, scene.width, scene.height).data.some(Boolean);
    };
    const result = [render(now()), render(now() + 5)];
    draw(now());
    return result;
  })()`);
  expect(marks).toEqual([true, false]);
});

test('the nap mat and pot change with each season', async ({ page }) => {
  const samples = [];
  for (const month of ['01', '04', '07', '10']) {
    await page.clock.setFixedTime(new Date('2027-' + month + '-02T02:00:00Z'));
    samples.push(await page.evaluate(`(() => {
      followClock(now());
      const c = document.createElement('canvas'); c.width = c.height = 64;
      const cut = p => {
        c.getContext('2d').drawImage(rim, (p.x - 42) * rim.width / VW, (p.y - 32) * rim.height / VH,
          84 * rim.width / VW, 64 * rim.height / VH, 0, 0, 64, 64);
        return c.toDataURL();
      };
      return [seasonName, cut(CORNERS.nap.prop), cut(POT)];
    })()`));
  }
  expect(samples.map(s => s[0])).toEqual(['summer', 'autumn', 'winter', 'spring']);
  for (const i of [1, 2]) expect(new Set(samples.map(s => s[i])).size).toBe(4);
});

test('Tết, Thingyan and Tanabata use Sydney dates and share the island', async ({ page }, info) => {
  const day = async (iso) => {
    await page.clock.setFixedTime(new Date(iso));
    return page.evaluate('followClock(now()); draw(now()); [feast, ...festivalsOn.map(f => f.key)]');
  };
  const tapIsland = async (file) => {
    const [x,y] = await page.evaluate(`(() => {
      const r = pond.getBoundingClientRect();
      return [r.x + ISLAND.x*r.width/VW, r.y + (ISLAND.y-30)*r.height/VH];
    })()`);
    await page.touchscreen.tap(x, y);
    await expect(page.locator('dialog[open]')).toHaveCount(0);
    await page.locator('#pond').screenshot({ path: info.outputPath(file + '.png') });
  };
  expect(await day('2027-02-05T12:59:59Z')).toEqual(['lunar', 'lunar']);
  expect(await day('2027-02-05T13:00:00Z')).toEqual(['lunar', 'lunar', 'tet']);
  await tapIsland('tet');
  expect(await page.evaluate('packetWish')).toBe('Chúc mừng năm mới');
  expect(await day('2027-02-08T13:00:00Z')).toEqual(['lunar', 'lunar']);
  expect(await day('2027-04-13T02:00:00Z')).toEqual(['songkran','songkran','thingyan']);
  expect(await day('2027-04-16T02:00:00Z')).toEqual(['thingyan','thingyan']);
  await tapIsland('thingyan');
  expect(await page.evaluate('throws.length')).toBe(1);
  expect(await day('2027-04-17T02:00:00Z')).toEqual([null]);
  expect(await day('2027-07-06T14:00:00Z')).toEqual(['tanabata','tanabata']);
  await tapIsland('tanabata');
  expect(await page.evaluate('wishStarsAt')).toBeGreaterThan(0);
  await page.evaluate('openWear()');
  await page.getByRole('button', { name: 'Festive looks' }).click();
  await expect(page.locator('#look-name')).toHaveText('Tanabata');
  await page.locator('#wear').screenshot({ path: info.outputPath('yukata.png') });
  await page.locator('#wear-done').click();
  expect(await day('2027-07-07T14:00:00Z')).toEqual([null]);
});

test('matching clothes can be put on, seen in the pond and taken off', async ({ page }, info) => {
  await page.evaluate('openWear()');
  const images = new Set();
  for (const kind of ['yukata', 'overalls', 'varsity']) {
    const button = page.locator('#wear-rows [data-key="' + kind + '"]');
    await button.click();
    await expect(button).toHaveAttribute('aria-pressed','true');
    expect(await page.evaluate('outfitOf(me).body')).toBe(kind);
    images.add(await page.locator('#scene').evaluate(c => c.toDataURL()));
    await button.click();
    expect(await page.evaluate('outfitOf(me).body')).toBeNull();
  }
  expect(images.size).toBe(3);
  await page.locator('#wear').screenshot({ path: info.outputPath('clothes.png') });
});

test('a still spring settles at every corner and a tap on a back plays along', async ({ page }, info) => {
  const tapAt = async spot => {
    const coords = await page.evaluate(`(() => {
      const p = ${spot}, r = pond.getBoundingClientRect();
      return [r.left + p.x*r.width/VW, r.top + p.y*r.height/VH];
    })()`);
    await page.touchscreen.tap(...coords);
  };
  for (const [name,look] of [['gym','varsity'], ['nap','yukata'], ['cook','overalls'], ['game','varsity']]) {
    await page.evaluate(`outfits = { Jonny: { body: '${look}' }, Ellis: { body: '${look}' } }`);
    const prop = 'CORNERS.' + name + '.prop';
    await tapAt(prop);
    expect(await page.evaluate('[activity, capys.every(c => c.snug), tray]')).toEqual([name, true, name === 'cook' ? 1 : 0]);
    await page.locator('#pond').screenshot({ path: info.outputPath(name + '.png') });
    const count = await page.evaluate('pair.moment = null; mandarins.length');
    await tapAt('viewAt(capys[0], -72*Math.cos(capys[0].a), -72*Math.sin(capys[0].a))');
    expect(await page.evaluate('[cornerPlay.age(now()) > 0, mandarins.length]')).toEqual([true,count]);
    if (name === 'cook') {
      await page.evaluate('pair.moment = null');
      await tapAt('trayAt');
      expect(await page.evaluate('cornerPlay.age(now())')).toBeGreaterThan(0);
    }
    await tapAt(prop);
    expect(await page.evaluate('[activity, pair, tray]')).toEqual([null, null, 0]);
  }
});

test('rotating the spring keeps the tray and both swimmers in their corner', async ({ page }, info) => {
  const portrait = page.viewportSize();
  await page.evaluate('setActivity("cook", now()); draw(now())');
  for (const size of [{ width: portrait.height, height: portrait.width }, portrait]) {
    await page.setViewportSize(size);
    await expect.poll(() => page.evaluate('VW > 900')).toBe(size.width > size.height);
    expect(await page.evaluate(`(() => {
      const at = trayFrom(pair);
      return tray === 1 && trayAt.x === at.x && trayAt.y === at.y && capys.every(c => {
        const p = pairSpot(c);
        return c.x === p.x && c.y === p.y && c.snug;
      });
    })()`)).toBe(true);
    if (size.width > size.height) await page.locator('#pond').screenshot({ path: info.outputPath('wide-cook.png') });
  }
});

test.describe('moving spring', () => {
  test.use({ reducedMotion: 'no-preference' });
  test('the four corners settle, play together and clear on leaving', async ({ page }) => {
    const rounds = await page.evaluate(`(() => {
      cancelAnimationFrame(frameId);
      let t = now();
      return ['gym','nap','cook','game'].map(key => {
        setActivity(key, t);
        const start = t;
        while (pair?.moment == null && t - start < 24) update(t += 1/30, 1/30);
        const met = pair?.moment != null && capys.every(c => c.snug);
        const end = t + 5.5;
        const synced = key !== 'gym' || capys.every(c => repLift(c,t+.6) > .99);
        while (t < end) { update(t += 1/30, 1/30); if (Math.floor(t*30)%10 === 0) draw(t); }
        const expired = cornerPlay.age(t) === -1;
        setActivity(key,t);
        return { key, met, synced, expired, left: !activity && !pair };
      });
    })()`);
    for (const round of rounds) expect(round, round.key).toMatchObject({ met:true, synced:true, expired:true, left:true });
  });
  test('both swimmers fit beside the pads when they meet near the letter', async ({ page }) => {
    const fits = await page.evaluate(`(() => {
      const t = now(), pads = floaters(t);
      return [[340,194,425,260],[406,159,638,180],[422,259,643,312]].every(([x,y,x2,y2]) => {
        Object.assign(capys[0], { x,y });
        Object.assign(capys[1], { x:x2, y:y2 });
        pair = makePair(t);
        return capys.every(c => {
          const seat = pairSpot(c);
          return BODY.every(([offset, radius]) => clearOf(pads, seat.x + Math.cos(seat.face) * c.k * offset,
            seat.y + Math.sin(seat.face) * c.k * offset, radius * c.k + 8));
        });
      });
    })()`);
    expect(fits).toBe(true);
  });
  test('a spontaneous flower follows a swim and lands behind the other ear', async ({ page }, info) => {
    const result = await page.evaluate(`(() => {
      cancelAnimationFrame(frameId);
      const random = Math.random;
      try { Math.random = () => .3; update(14, 1/30); } finally { Math.random = random; }
      let t = 14;
      while (!pair?.bloom?.passAt && t < 50) update(t += 1/30, 1/30);
      if (!pair?.bloom?.passAt) return false;
      const finish = pair.bloom.passAt + 2;
      while (t < finish) update(t += 1/30, 1/30);
      draw(t);
      return pair.bloom.given && pair.bloom.from !== pair.bloom.to && !activity;
    })()`);
    expect(result).toBe(true);
    await picture(page, info, 'flower-gift');
    expect(await page.evaluate(`(() => {
      setActivity('game', now());
      update(now(), 1/30);
      return activity === 'game' && !pair?.bloom && !slips;
    })()`)).toBe(true);
  });
  test('the three rock animations settle back in place', async ({ page }) => {
    const results = await page.evaluate(`[SUITCASE, WARDROBE, BASKET].map(spot => {
      const t = now(), r = pond.getBoundingClientRect();
      pond.dispatchEvent(new PointerEvent('pointerdown', { isPrimary:true,
        clientX:r.left + spot.x*r.width/VW, clientY:r.top + spot.y*r.height/VH }));
      ctx.save();
      const changed = (at) => {
        ctx.resetTransform();
        rockTaps.wobble(spot, at);
        return !ctx.getTransform().isIdentity;
      };
      const tested = changed(t+.1) && !changed(t+1);
      ctx.restore();
      return tested;
    })`);
    expect(results).toEqual([true, true, true]);
  });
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
