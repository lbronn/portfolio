import { test, expect } from './fixtures.js';
import { PAGES } from './page-list.js';
import { scrollPageTo } from './page-checks.js';

const PAPER = 'rgb(238, 243, 244)';
const INK = 'rgb(11, 16, 38)';
const NEAR = 10;

for (const { name, path } of PAGES) {
  test(`${name}: past the page's edge it is paper in the upper half and ink in the lower half`, async ({ page }) => {
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    const root = page.locator('html');
    const end = await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);
    const places = [[0, PAPER], [end / 2 - NEAR, PAPER], [end / 2 + NEAR, INK], [end, INK], [end / 2 - NEAR, PAPER]];
    for (const [top, colour] of places) {
      await scrollPageTo(page, top);
      await expect(root).toHaveCSS('background-color', colour);
    }
  });
}
