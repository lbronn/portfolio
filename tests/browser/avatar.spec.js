import { test, expect } from './fixtures.js';
import { bringToRest } from './page-checks.js';

/** Resolves once the page's own observers, which are older, have had their first look too. */
const observersHaveLooked = (element) => element.evaluate((el) => new Promise((resolve) => {
  new IntersectionObserver((_, observer) => { observer.disconnect(); resolve(); }).observe(el);
}));

test('the avatar starts to talk when it comes into view', async ({ page }) => {
  await page.goto('/');
  const head = page.locator('.avatar-head');
  await observersHaveLooked(head);
  await expect(head).not.toHaveClass(/is-talking/);
  await bringToRest(page, head);
  await expect(head).toHaveClass(/is-talking/);
});

test.describe('for visitors who prefer reduced motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  test('the avatar stays quiet', async ({ page }) => {
    await page.goto('/');
    const head = page.locator('.avatar-head');
    await bringToRest(page, head);
    await observersHaveLooked(head);
    await expect(head).not.toHaveClass(/is-talking/);
  });
});
