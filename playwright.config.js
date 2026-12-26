import { defineConfig, devices } from '@playwright/test';

const DEFAULT_PORT = 5186;
const LOCAL_WORKERS = 4;
// below the job's 15 minutes: Playwright still writes its report when it ends a slow run itself
const CI_TIME_LIMIT_MS = 10 * 60 * 1000;
// a GitHub runner paints without a graphics card, and a fresh one is slowest at its first drawing
const CI_TEST_TIME_LIMIT_MS = 90 * 1000;
const CI_EXPECT_TIME_LIMIT_MS = 15 * 1000;
const isCI = Boolean(process.env.CI);
// a port of its own lets several runs work at the same time
const origin = `http://127.0.0.1:${process.env.BROWSER_TESTS_PORT ?? DEFAULT_PORT}`;

/** A test runs on every screen, unless a tag in its title limits it to the screens that have the feature. */
const STACKED_ONLY = /@stacked/;
const DESKTOP_ONLY = /@desktop/;

export default defineConfig({
  testDir: 'tests/browser',
  fullyParallel: true,
  forbidOnly: isCI,
  retries: 0,
  timeout: isCI ? CI_TEST_TIME_LIMIT_MS : undefined,
  expect: { timeout: isCI ? CI_EXPECT_TIME_LIMIT_MS : undefined },
  globalTimeout: isCI ? CI_TIME_LIMIT_MS : 0,
  workers: isCI ? '100%' : LOCAL_WORKERS,
  reporter: isCI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: origin,
    serviceWorkers: 'block',
    timezoneId: 'Asia/Manila',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'phone', use: devices['iPhone 15'], grepInvert: DESKTOP_ONLY },
    {
      name: 'tablet',
      use: { browserName: 'chromium', viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true },
      grepInvert: DESKTOP_ONLY,
    },
    {
      name: 'desktop',
      use: { browserName: 'chromium', viewport: { width: 1440, height: 900 } },
      grepInvert: STACKED_ONLY,
    },
  ],
  webServer: {
    command: `python3 -m http.server ${new URL(origin).port} --bind 127.0.0.1`,
    url: origin,
    reuseExistingServer: false,
    stdout: 'ignore',
    stderr: 'ignore',
  },
});
