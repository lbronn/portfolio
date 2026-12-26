import { test, expect } from './fixtures.js';
import { bringToRest } from './page-checks.js';

const measured = (section) => section.evaluate((el) => ({
  height: el.offsetHeight,
  margin: parseFloat(getComputedStyle(el).scrollMarginTop),
}));

for (const id of ['projects', 'achievements']) {
  test(`a jump to #${id} still aims at its middle after "Show all" @stacked`, async ({ page }) => {
    await page.goto('/');
    const section = page.locator(`#${id}`);
    const toggle = section.getByRole('button', { name: /^Show (all|less)$/ });
    await bringToRest(page, toggle);
    const closed = await measured(section);
    // half of the extra height, so that the middle of the section stays where the jump lands
    const offCentre = async () => {
      const { height, margin } = await measured(section);
      return Math.round(margin - closed.margin + (height - closed.height) / 2);
    };

    await toggle.click();
    await expect.poll(async () => (await measured(section)).height).toBeGreaterThan(closed.height);
    await expect.poll(offCentre).toBe(0);
    await toggle.click();
    await expect.poll(() => measured(section)).toEqual(closed);
  });
}
