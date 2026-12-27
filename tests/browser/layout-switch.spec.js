import { test, expect } from './fixtures.js';

const SCREENS = [
  { name: '1024 px wide in landscape', viewport: { width: 1024, height: 768 }, stacked: true },
  { name: '1025 px wide in landscape', viewport: { width: 1025, height: 768 }, stacked: false },
  { name: '1199 px wide upright', viewport: { width: 1199, height: 1400 }, stacked: true },
  { name: '1200 px wide upright', viewport: { width: 1200, height: 1400 }, stacked: false },
];

for (const { name, viewport, stacked } of SCREENS) {
  test.describe(name, () => {
    test.use({ viewport });

    test(`has the ${stacked ? 'stacked' : 'wide'} layout @desktop`, async ({ page }) => {
      await page.goto('/');
      await expect(page.getByRole('button', { name: 'Open menu' })).toBeVisible({ visible: stacked });
      await expect(page.getByRole('button', { name: 'Show all' })).toHaveCount(stacked ? 2 : 0);
      await expect(page.getByRole('button', { name: 'Next project' })).toBeVisible({ visible: !stacked });
      // dom.js has its own copy of the query, and it decides how the figure travels
      await expect(page.locator('.roadmap')).toHaveClass(stacked ? /tp-ready/ : /hop-ready/);
    });
  });
}
