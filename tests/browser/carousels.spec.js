import { test, expect, stopClock } from './fixtures.js';
import { bringToRest } from './page-checks.js';

const AUTOPLAY_MS = 4500;
const PHOTOS = ['Bronn Samson in a barong Tagalog', 'Added photo 2', 'Added photo 3'];
const ADDED = ['philnits-1080.webp', 'cvhric-1080.webp']
  .map((file, i) => `<img src="./src/assets/images/${file}" alt="${PHOTOS[i + 1]}" width="1080" height="810" />`)
  .join('');

const carouselOf = (page) => page.locator('[data-carousel]').first();
const control = (page, name) => carouselOf(page).getByRole('button', { name });
const dot = (page, number) => control(page, `Photo ${number} of ${PHOTOS.length}`);

async function expectPhoto(page, number) {
  const shown = carouselOf(page).getByRole('img');
  await expect(shown).toHaveCount(1);
  await expect(shown).toHaveAttribute('alt', PHOTOS[number - 1]);
  await expect(shown).toHaveCSS('opacity', '1');
  await expect(dot(page, number)).toHaveAttribute('aria-current', 'true');
  await expect(carouselOf(page).locator('[aria-current="true"]')).toHaveCount(1);
}

/** Opens the page with two more photos in the first carousel and the clock stopped: only runFor() moves the autoplay. */
async function openWithThreePhotos(page) {
  await page.route('/', async (route) => {
    const response = await route.fetch();
    const html = await response.text();
    await route.fulfill({ response, body: html.replace(/(data-carousel>\s*<img[^>]*>)/, `$1${ADDED}`) });
  });
  await stopClock(page);
  await page.goto('/');
  await bringToRest(page, carouselOf(page));
  await expectPhoto(page, 1);
}

test('a carousel with one photo has no controls', async ({ page }) => {
  await page.goto('/');
  const carousels = page.locator('[data-carousel]');
  await expect(carousels).not.toHaveCount(0);
  await expect(carousels.getByRole('button', { includeHidden: true })).toHaveCount(0);
});

test('next and previous go around', async ({ page }) => {
  await openWithThreePhotos(page);
  await control(page, 'Previous photo').click();
  await expectPhoto(page, 3);
  await control(page, 'Next photo').click();
  await expectPhoto(page, 1);
  await control(page, 'Next photo').click();
  await expectPhoto(page, 2);
});

test('a dot jumps to its photo', async ({ page }) => {
  await openWithThreePhotos(page);
  await dot(page, 3).click();
  await expectPhoto(page, 3);
  await dot(page, 1).click();
  await expectPhoto(page, 1);
});

test('the photos change by themselves every 4.5 seconds and start over', async ({ page }) => {
  await openWithThreePhotos(page);
  await page.clock.runFor(AUTOPLAY_MS - 1);
  await expectPhoto(page, 1);
  await page.clock.runFor(1);
  await expectPhoto(page, 2);
  await page.clock.runFor(AUTOPLAY_MS);
  await expectPhoto(page, 3);
  await page.clock.runFor(AUTOPLAY_MS);
  await expectPhoto(page, 1);
});

test('the photos wait while the pointer is on them @desktop', async ({ page }) => {
  await openWithThreePhotos(page);
  await carouselOf(page).hover();
  await page.clock.runFor(AUTOPLAY_MS);
  await expectPhoto(page, 1);
  await page.getByRole('heading', { name: 'Achievements', exact: true }).hover();
  await page.clock.runFor(AUTOPLAY_MS);
  await expectPhoto(page, 2);
});

test('the photos wait while a control has the focus', async ({ page }) => {
  await openWithThreePhotos(page);
  await dot(page, 1).focus();
  await page.clock.runFor(AUTOPLAY_MS);
  await expectPhoto(page, 1);
  await dot(page, 1).blur();
  await page.clock.runFor(AUTOPLAY_MS);
  await expectPhoto(page, 2);
});

test.describe('for visitors who prefer reduced motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  test('the photos stay still, and the controls still work', async ({ page }) => {
    await openWithThreePhotos(page);
    await page.clock.runFor(AUTOPLAY_MS);
    await expectPhoto(page, 1);
    await control(page, 'Next photo').click();
    await expectPhoto(page, 2);
  });
});
