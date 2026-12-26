import { test, expect } from './fixtures.js';
import { bringToRest } from './page-checks.js';

const COUNT = 6;
const WHOLE = 0.95;

const photo = (page, number) => page.getByRole('button', { name: `Open photo ${number} of ${COUNT}` });
const dot = (page, number) => page.getByRole('button', { name: `Show photo ${number} of ${COUNT}` });

async function expectOnlyPhoto(page, current) {
  await expect(photo(page, current)).toBeInViewport({ ratio: WHOLE });
  await expect(dot(page, current)).toHaveAttribute('aria-current', 'true');
  for (let number = 1; number <= COUNT; number++) {
    if (number === current) continue;
    await expect(photo(page, number)).not.toBeInViewport();
    await expect(dot(page, number)).toHaveAttribute('aria-current', 'false');
  }
}

async function openGallery(page) {
  await page.goto('/');
  await bringToRest(page, photo(page, 1));
  await expectOnlyPhoto(page, 1);
}

test('the gallery shows one photo at a time, and a dot jumps to its photo @stacked', async ({ page }) => {
  await openGallery(page);
  for (const number of [4, 6, 1]) {
    await dot(page, number).click();
    await expectOnlyPhoto(page, number);
  }
});

test('the dots follow when the gallery is swiped @stacked', async ({ page }) => {
  await openGallery(page);
  await page.getByRole('list', { name: 'Off-the-clock photos' }).evaluate((el) => el.scrollTo({ left: el.scrollWidth }));
  await expectOnlyPhoto(page, COUNT);
});
