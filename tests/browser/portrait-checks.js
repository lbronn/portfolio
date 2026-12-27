import { expect } from './fixtures.js';

/** Of 255, per colour: a browser can round differently each time it puts its layers together, and no one sees that. */
const INVISIBLE_STEP = 8;
/** Shares of the pixels. A real change measures 5% or more, so a result between the two fails either check. */
const SAME_BELOW = 0.001;
const CHANGED_ABOVE = 0.02;

export const portraitOf = (page) => page.locator('.hero-portrait');

/** Share of the pixels that visibly differ between two pictures, given as data URLs. */
const shareChanged = (page, before, after) => page.evaluate(async ({ urls, step }) => {
  const pixelsOf = async (url) => {
    const image = new Image();
    image.src = url;
    await image.decode();
    const { width, height } = image;
    const context = Object.assign(document.createElement('canvas'), { width, height }).getContext('2d');
    context.drawImage(image, 0, 0);
    return context.getImageData(0, 0, width, height).data;
  };
  const [one, other] = await Promise.all(urls.map(pixelsOf));
  if (one.length !== other.length) return 1;
  const CHANNELS = 4;
  let changed = 0;
  for (let i = 0; i < one.length; i += CHANNELS) {
    if ([0, 1, 2, 3].some((channel) => Math.abs(one[i + channel] - other[i + channel]) > step)) changed += 1;
  }
  return changed / (one.length / CHANNELS);
}, { urls: [before, after], step: INVISIBLE_STEP });

/** Waits until `takePicture` returns the same picture as `before`, as far as anyone can see. */
export const expectSamePicture = (page, before, takePicture) => expect
  .poll(async () => shareChanged(page, before, await takePicture()), 'share of changed pixels')
  .toBeLessThan(SAME_BELOW);

/** Waits until `takePicture` returns a picture that is clearly another one than `before`. */
export const expectOtherPicture = (page, before, takePicture) => expect
  .poll(async () => shareChanged(page, before, await takePicture()), 'share of changed pixels')
  .toBeGreaterThan(CHANGED_ABOVE);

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
