import { test, expect } from './fixtures.js';
import { bringToRest } from './page-checks.js';
import { expectOtherPicture, expectSamePicture, expectSwitchWorks, portraitOf } from './portrait-checks.js';

const FACE_SIZE = 200;
const SLOW_START = { timeout: 15_000 };

// software rendering, so WebGL also works on a machine without a graphics card
test.use({
  webGL: true,
  launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] },
  contextOptions: { reducedMotion: 'reduce' },
});

test('with WebGL, the canvas draws the portrait the visitor chose @desktop', async ({ page }) => {
  await page.goto('/');
  const portrait = portraitOf(page);
  await expect(portrait).toHaveClass(/is-webgl/, SLOW_START);
  await expect(portrait.locator('canvas')).toHaveCSS('opacity', '1');
  await expect(portrait.locator('.layer-photo')).toBeHidden();
  await bringToRest(page, portrait);

  const { x, y, width, height } = await portrait.boundingBox();
  const face = { x: x + (width - FACE_SIZE) / 2, y: y + (height - FACE_SIZE) / 2, width: FACE_SIZE, height: FACE_SIZE };
  const picture = async () => `data:image/png;base64,${(await page.screenshot({ clip: face })).toString('base64')}`;
  const photo = await picture();
  await expectSwitchWorks(page, () => expectOtherPicture(page, photo, picture));
  await expectSamePicture(page, photo, picture);
});
