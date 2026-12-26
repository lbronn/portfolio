import { test, expect, stopClock } from './fixtures.js';
import { bringToRest, readWholePage } from './page-checks.js';

const BUBBLE_MS = 2000;
const CURRENT_STOP = 3;
const JOURNEY = { timeout: 15_000 };

const figureOf = (page) => page.getByRole('button', { name: 'Say hi to Bronn' });

/** Number of the stop the figure stands on, or 0 while he is between two stops. */
const stopOfFigure = (page) => figureOf(page).evaluate((figure) => {
  const TOLERANCE = 2;
  const feet = figure.getBoundingClientRect();
  const middle = feet.left + feet.width / 2;
  return 1 + [...document.querySelectorAll('.stop-sky')].findIndex((sky) => {
    const { left, width, bottom } = sky.getBoundingClientRect();
    return Math.abs(left + width / 2 - middle) <= TOLERANCE && Math.abs(bottom - feet.bottom) <= TOLERANCE;
  });
});

/** How far the flag of each past stop is up: 1 is all the way. */
const flags = (page) => page.locator('.stop-flag').evaluateAll((all) => all.map((flag) => {
  const { scale } = getComputedStyle(flag);
  return scale === 'none' ? 1 : Number(scale.split(' ').at(-1));
}));

test('the figure travels to the current stop, and the flags of the past stops go up', async ({ page }) => {
  await page.goto('/');
  await expect.poll(() => stopOfFigure(page)).toBe(1);
  expect(await flags(page)).toEqual([0, 0]);
  await readWholePage(page);
  await figureOf(page).scrollIntoViewIfNeeded();
  await expect.poll(() => stopOfFigure(page), JOURNEY).toBe(CURRENT_STOP);
  await expect.poll(() => flags(page), JOURNEY).toEqual([1, 1]);
});

test('a click on the figure shows "I Freelance Too!" for 2 seconds', async ({ page }) => {
  await stopClock(page);
  await page.goto('/');
  const bubble = page.getByText('I Freelance Too!');
  await expect(bubble).toHaveCount(0);
  await bringToRest(page, figureOf(page));
  await figureOf(page).click();
  await expect(bubble).toHaveCSS('opacity', '1');
  await page.clock.runFor(BUBBLE_MS - 1);
  await expect(bubble).toBeVisible();
  await page.clock.runFor(1);
  await expect(bubble).toHaveCount(0);
});

test.describe('for visitors who prefer reduced motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  test('the figure stands on the current stop from the start', async ({ page }) => {
    await page.goto('/');
    expect(await stopOfFigure(page)).toBe(CURRENT_STOP);
    expect(await flags(page)).toEqual([1, 1]);
    await readWholePage(page);
    expect(await stopOfFigure(page)).toBe(CURRENT_STOP);
  });
});
