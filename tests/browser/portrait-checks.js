import { expect } from './fixtures.js';

export const portraitOf = (page) => page.locator('.hero-portrait');

/** Switches to the 3D model and back, checking the layer, the button's label and its state. */
export async function expectSwitchWorks(page, whileModelShows) {
  const portrait = portraitOf(page);
  const toggle = page.locator('.hero-switch');
  await expect(portrait).toHaveAttribute('data-layer', 'photo');
  await expect(toggle).toHaveAccessibleName(/^Show 3D model/);
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');

  await toggle.click();
  await expect(portrait).toHaveAttribute('data-layer', 'alt');
  await expect(toggle).toHaveAccessibleName(/^Show photo/);
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await whileModelShows();

  await toggle.click();
  await expect(portrait).toHaveAttribute('data-layer', 'photo');
  await expect(toggle).toHaveAccessibleName(/^Show 3D model/);
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
}
