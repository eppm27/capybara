// Install once with npx playwright install webkit chromium, then run npm test.
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  outputDir: './test-results',
  workers: 2,
  use: {
    hasTouch: true, isMobile: true, serviceWorkers: 'block', reducedMotion: 'reduce',
    timezoneId: 'Australia/Sydney', screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'iPhone', use: { browserName: 'webkit', viewport: { width: 390, height: 844 } } },
    { name: 'Android', use: { browserName: 'chromium', viewport: { width: 360, height: 800 } } },
  ],
});
