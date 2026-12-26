import { globSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { test, expect } from './fixtures.js';
import { PAGES } from './page-list.js';
import { PUBLISHED } from './published.js';
import { animationsSettled, bringToRest, expectAccessible, expectImagesLoaded, expectNoSidewaysScroll, readWholePage } from './page-checks.js';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const PUBLISHED_PAGES = PUBLISHED.map((entry) => (entry.endsWith('/') ? `${entry}**/*.html` : entry)).filter((entry) => entry.endsWith('.html'));

test('every published page is in the page list @desktop', () => {
  const onDisk = globSync(PUBLISHED_PAGES, { cwd: ROOT })
    .map((file) => `/${file.replace(/(^|\/)index\.html$/, '$1')}`);
  expect(onDisk.sort()).toEqual(PAGES.map(({ path }) => path).sort());
});

for (const { name, path } of PAGES) {
  test(`${name}: complete, no sideways scrolling and accessible from top to bottom`, async ({ page }) => {
    await page.goto(path);
    await readWholePage(page);
    await expectImagesLoaded(page);
    await expectNoSidewaysScroll(page);
    await expectAccessible(page);
  });
}

test('home with "Show all" open: complete, no sideways scrolling and accessible @stacked', async ({ page }) => {
  await page.goto('/');
  for (const section of ['Projects', 'Achievements']) {
    const toggle = page
      .locator('section', { has: page.getByRole('heading', { name: section, exact: true }) })
      .getByRole('button', { name: 'Show all' });
    await bringToRest(page, toggle);
    await toggle.click();
  }
  await expect(page.getByRole('button', { name: 'Show less' })).toHaveCount(2);
  await readWholePage(page);
  await expectImagesLoaded(page);
  await expectNoSidewaysScroll(page);
  await expectAccessible(page);
});

test('home with the menu open: no sideways scrolling and accessible @stacked', async ({ page }) => {
  await page.goto('/');
  await readWholePage(page);
  await page.getByRole('button', { name: 'Open menu' }).click();
  await expect(page.getByRole('navigation', { name: 'Sections' })).toBeVisible();
  await animationsSettled(page);
  await expectNoSidewaysScroll(page);
  await expectAccessible(page);
});

test('home with a photo open: no sideways scrolling and accessible', async ({ page }) => {
  await page.goto('/');
  await readWholePage(page);
  await page.getByRole('button', { name: 'Open photo 2 of 6' }).click();
  await expect(page.getByRole('dialog', { name: 'Photo viewer' })).toBeVisible();
  await expectImagesLoaded(page);
  await animationsSettled(page);
  await expectNoSidewaysScroll(page);
  await expectAccessible(page);
});
