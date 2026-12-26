import { globSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { test, expect } from './fixtures.js';
import { PAGES } from './page-list.js';
import { animationsSettled, bringToRest, expectAccessible, expectImagesLoaded, expectNoSidewaysScroll, readWholePage } from './page-checks.js';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const NOT_THE_SITE = ['node_modules', 'playwright-report', 'test-results', '_bmad-output', 'docs', 'tests'];

test('every page on disk is in the page list @desktop', () => {
  const onDisk = globSync('**/index.html', { cwd: ROOT, exclude: NOT_THE_SITE })
    .map((file) => `/${file.replace(/index\.html$/, '')}`);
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
