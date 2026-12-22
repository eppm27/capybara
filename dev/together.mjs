// Run with node dev/together.mjs after installing the Playwright browsers.
// Two different browsers, one disposable server. No real travel or push requests.
import { chromium, webkit, expect } from '@playwright/test';
import { fileURLToPath } from 'node:url';

process.env.SPRING_PIN = '1234';
process.env.PORT = process.env.PORT || '19329';
const site = 'http://127.0.0.1:' + process.env.PORT + '/';
const browsers = [];
const phone = async (engine, who, width, height) => {
  const browser = await engine.launch();
  browsers.push(browser);
  const page = await browser.newPage({ viewport: { width, height }, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  page.setDefaultTimeout(8000);
  const response = await page.request.post(site + 'api/spring', { data: { action: 'join', who, pin: process.env.SPRING_PIN } });
  const { token } = await response.json();
  expect(token).toBeTruthy();
  await page.addInitScript(({ who, token }) => {
    globalThis.localStorage.setItem('spring.me', who);
    globalThis.localStorage.setItem('spring.token', token);
  }, { who, token });
  await page.route('**/*', (route) => {
    const r = route.request();
    if (r.url().startsWith('blob:' + site)) return route.continue();
    if (!r.url().startsWith(site)) return route.abort();
    if (r.url() === site + 'api/spring' && ['trips', 'flight'].includes(r.postDataJSON().action)) return route.abort();
    return route.continue();
  });
  await page.goto(site);
  await expect(page.locator('#splash')).toBeHidden();
  return page;
};
const look = (page) => page.evaluate('lastLook = 0; checkInbox()');
const together = async () => {
  await import('./server.mjs');
  const ellis = await phone(webkit, 'Ellis', 390, 844);
  const jonny = await phone(chromium, 'Jonny', 360, 800);
  await ellis.locator('#plans-card button').click();
  await ellis.locator('#plans [data-add]').click();
  await ellis.locator('#plan-form [name=title]').fill('Picnic');
  await ellis.locator('#plan-form .go').click();
  await expect(ellis.locator('#plan-list')).toContainText('Picnic');
  await ellis.locator('#plans [data-close]').click();
  await look(jonny);
  await expect(jonny.locator('#plans-card')).toContainText('Picnic');

  await jonny.locator('#letters-card button').click();
  await jonny.locator('#letters [data-add]').click();
  await jonny.locator('#letter-form .prompts button').first().click();
  await jonny.locator('#letter-form button[data-paper=sage]').click();
  await jonny.locator('#letter-form textarea').fill('Thinking of you');
  await jonny.locator('#letter-form .go').click();
  await expect(jonny.locator('#letter-list')).toContainText('You miss me');
  await jonny.locator('#letters [data-close]').click();
  await look(ellis);
  await ellis.locator('#letters-card button').click();
  await ellis.locator('#letter-list button').click();
  await expect(ellis.locator('#unfold')).toContainText('Thinking of you');
  await expect(ellis.locator('#unfold .paper')).toHaveAttribute('data-paper', 'sage');
  await ellis.locator('#unfold .go').click();
  await ellis.locator('[data-folder=received]').click();
  await expect(ellis.locator('#letter-list')).toContainText('You miss me');
  await ellis.locator('#letters [data-close]').click();

  await ellis.evaluate('openBoat()');
  await ellis.locator('#boat-text').fill('See you there');
  await ellis.locator('#attach-print').click();
  await ellis.locator('#photo-form [type=file]').setInputFiles(fileURLToPath(new URL('../images/preview.jpg', import.meta.url)));
  await ellis.locator('#photo-form').getByText('Yesterday').click();
  const yesterday = await ellis.evaluate("dayAfter(homeNow(), -1).toLocaleDateString('en-AU', { dateStyle: 'medium' })");
  await ellis.locator('#photo-form [name=caption]').fill('Our spring');
  await ellis.locator('#photo-form .go').click();
  await ellis.locator('#prints button').click();
  const sent = ellis.waitForResponse((r) => r.url().endsWith('api/spring') && r.request().postDataJSON().action === 'note');
  await ellis.locator('#boat-go').click();
  expect((await sent).ok()).toBe(true);
  await look(jonny);
  // A background inbox refresh can supersede look() while the boat is arriving.
  await jonny.waitForFunction('boats.some(b => b.mode === "float")');
  await jonny.evaluate('openRead(boats.find(b => b.mode === "float"))');
  await expect(jonny.locator('#read-text')).toHaveText('See you there');
  await jonny.locator('#read-print').click();
  await expect(jonny.locator('#print figcaption')).toHaveText('Our spring');
  await expect(jonny.locator('#print [role=status]')).toContainText(yesterday);
  expect(await jonny.evaluate('document.querySelector("#print img").decode().then(() => true)')).toBe(true);
  await jonny.locator('#print .go').click();
  const read = jonny.waitForResponse((r) => r.url().endsWith('api/spring') && r.request().postDataJSON().action === 'read');
  await jonny.evaluate('doneReading()');
  expect((await read).ok()).toBe(true);
  await ellis.locator('#garden-card button').click();
  await expect(ellis.locator('.garden-count')).toContainText('3 moments planted');

  await ellis.locator('#garden .go').click();
  await ellis.evaluate('openBoat()');
  await ellis.locator('#boat-text').fill('A surprise');
  await ellis.locator('#private-print input').setInputFiles(fileURLToPath(new URL('../images/preview.jpg', import.meta.url)));
  await expect(ellis.locator('#boat-photo-note')).toContainText('Hidden');
  const folded = ellis.waitForResponse((r) => r.url().endsWith('api/spring') && r.request().postDataJSON().action === 'note');
  await ellis.locator('#boat-go').click();
  expect((await folded).ok()).toBe(true);
  await look(jonny);
  expect(await jonny.evaluate("api('album').then(a => a.total)")).toBe(1);
  await jonny.waitForFunction('boats.some(b => b.wrapped)');
  await jonny.evaluate('openRead(boats.find(b => b.wrapped))');
  await jonny.locator('#read-print').click();
  await expect(jonny.locator('#print img')).toBeVisible();
  await jonny.locator('#print-star').click();
  await expect(jonny.locator('#print-star')).toHaveAttribute('aria-pressed', 'true');
  expect(await ellis.evaluate("api('album', { starred: true }).then(a => a.total)")).toBe(1);
  await jonny.locator('#print .go').click();
  await jonny.locator('#read-done').click();
  // Simulate the existing refresh job on either side of a future unlock.
  const { remindDue } = await import('../api/_features/letters.js');
  await ellis.evaluate("api('letter', { title: 'Later', text: 'Test', date: '2098-03-05' })");
  const news = () => jonny.evaluate("api('ping').then(p => p.news)");
  const before = await news();
  await remindDue('localhost', Date.parse('2098-03-04T12:00Z'));
  expect(await news()).toBe(before);
  await remindDue('localhost', Date.parse('2098-03-05T00:00Z'));
  await remindDue('localhost', Date.parse('2098-03-05T01:00Z'));
  expect(await news()).toBe(before + 1);
  await ellis.evaluate("api('play', { kind: 'cuddle' })");
  await look(jonny);
  expect(await jonny.evaluate('springPlay.cuddling(now())')).toBe(true);
  for (const page of [ellis, jonny]) {
    expect(await page.evaluate('slips')).toBe(0);
    expect((await page.pageErrors()).map((e) => e.message)).toEqual([]);
  }
};
try {
  await together();
  console.log('Shared plans, letters, photo boats, garden and cuddles reached both browsers.');
} catch (err) {
  console.error(err);
  process.exitCode = 1;
} finally {
  await Promise.all(browsers.map((b) => b.close()));
  process.exit(process.exitCode || 0);
}
