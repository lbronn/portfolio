import { test, expect, stopClock } from './fixtures.js';
import { bringToRest } from './page-checks.js';
import { expectOtherPicture, expectSamePicture, expectSwitchWorks, portraitOf } from './portrait-checks.js';

const SLOW_DRAWING = { timeout: 15_000 };
const START_MS = 1000;
/** The longest step the portrait takes in one frame: fewer frames to draw without a graphics card. */
const FRAME_MS = 50;
const HALF_A_BURN = 13;
const A_BURN = 30;
const A_FADED_TRAIL = 60;
/** Where the mouse passes, in shares of the portrait's width. */
const STROKE = [0.35, 0.41, 0.47, 0.53, 0.59];

// software rendering, so WebGL also works on a machine without a graphics card
test.use({
  webGL: true,
  viewport: { width: 1200, height: 700 },
  deviceScaleFactor: 0.5, // a quarter of the pixels to draw
  launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] },
});

/** The browser clears a canvas once it is on the screen: with this, a drawing can still be read. */
function keepDrawings() {
  const { getContext } = HTMLCanvasElement.prototype;
  HTMLCanvasElement.prototype.getContext = function withKeptDrawings(type, options) {
    return getContext.call(this, type, type === 'webgl' ? { ...options, preserveDrawingBuffer: true } : options);
  };
}

/** Draws the next frames. The page's clock stands still otherwise, so a slow machine sees the same ones. */
async function draw(page, frames) {
  for (let i = 0; i < frames; i++) await page.clock.fastForward(FRAME_MS);
}

/** Opens the page and waits until the portrait is drawn with WebGL and shows the whole photo. */
async function openPortrait(page) {
  await page.addInitScript(keepDrawings);
  await stopClock(page);
  await page.goto('/');
  await page.clock.runFor(START_MS);
  const portrait = portraitOf(page);
  await expect(portrait).toHaveClass(/is-webgl/, SLOW_DRAWING);
  await expect(portrait.locator('canvas')).toHaveCSS('opacity', '1');
  await expect(portrait.locator('.layer-photo')).toBeHidden();
  await bringToRest(page, portrait);
  await draw(page, A_BURN);
  return portrait;
}

/** What the canvas holds now. A screenshot can still show the frame before. */
const drawingIn = (portrait) => () => portrait.locator('canvas').evaluate((canvas) => canvas.toDataURL());

test('the switch burns the photo into the 3D model and back @desktop', async ({ page }) => {
  const drawing = drawingIn(await openPortrait(page));
  const toggle = page.locator('.hero-switch');
  const photo = await drawing();

  await toggle.click();
  await draw(page, HALF_A_BURN);
  await expectOtherPicture(page, photo, drawing);
  const halfway = await drawing();
  await draw(page, A_BURN);
  await expectOtherPicture(page, photo, drawing);
  await expectOtherPicture(page, halfway, drawing);
  const model = await drawing();
  await draw(page, A_BURN);
  await expectSamePicture(page, model, drawing);

  await toggle.click();
  await draw(page, A_BURN);
  await expectSamePicture(page, photo, drawing);
});

test('the mouse leaves a trail on the portrait, and the trail fades @desktop', async ({ page }) => {
  const portrait = await openPortrait(page);
  const drawing = drawingIn(portrait);
  const photo = await drawing();
  const { x, y, width, height } = await portrait.boundingBox();

  for (const place of STROKE) {
    await page.mouse.move(x + width * place, y + height / 2);
    await draw(page, 1);
  }
  await expectOtherPicture(page, photo, drawing);
  await draw(page, A_FADED_TRAIL);
  await expectSamePicture(page, photo, drawing);
});

test('when the graphics context is lost, the still pictures take over and the switch works @desktop', async ({ page }) => {
  const portrait = await openPortrait(page);
  const photo = portrait.locator('.layer-photo');
  const model = portrait.locator('.layer-alt');
  await portrait.locator('canvas').evaluate((canvas) => canvas.getContext('webgl').getExtension('WEBGL_lose_context').loseContext());
  await expect(portrait).toHaveClass(/is-static/);
  await expect(portrait.locator('canvas')).toHaveCSS('opacity', '0');
  await expect(photo).toHaveCSS('opacity', '1');
  await expectSwitchWorks(page, async () => {
    await expect(photo).toHaveCSS('opacity', '0');
    await expect(model).toHaveCSS('opacity', '1');
  });
  await expect(photo).toHaveCSS('opacity', '1');
});
