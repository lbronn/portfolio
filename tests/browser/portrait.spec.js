import { test, expect } from './fixtures.js';
import { bringToRest } from './page-checks.js';
import { expectSwitchWorks, portraitOf } from './portrait-checks.js';

test('the portrait switches between the photo and the 3D model without WebGL', async ({ page }) => {
  await page.goto('/');
  const portrait = portraitOf(page);
  await bringToRest(page, portrait);
  const photo = portrait.locator('.layer-photo');
  const model = portrait.locator('.layer-alt');
  await expect(portrait).toHaveClass(/is-static/);
  await expect(photo).toHaveCSS('opacity', '1');
  await expect(model).toHaveCSS('opacity', '0');
  await expectSwitchWorks(page, async () => {
    await expect(photo).toHaveCSS('opacity', '0');
    await expect(model).toHaveCSS('opacity', '1');
  });
  await expect(photo).toHaveCSS('opacity', '1');
  await expect(model).toHaveCSS('opacity', '0');
});
