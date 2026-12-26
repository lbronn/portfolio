import { test, expect } from './fixtures.js';
import { bringToRest, readWholePage } from './page-checks.js';

const PHOTOS = ['Basketball', 'Pickleball', 'Coffee hopping', 'Trail hiking', 'Video games', 'TV series'];
const LARGE_PHOTO = /offclock-\d-1080\.webp/;
const DARK_AREA = { x: 5, y: 5 };

const viewer = (page) => page.getByRole('dialog', { name: 'Photo viewer' });
const button = (page, name) => viewer(page).getByRole('button', { name });
const thumbnail = (page, number) => page.getByRole('button', { name: `Open photo ${number} of ${PHOTOS.length}` });

async function expectPhoto(page, number) {
  const photo = viewer(page).getByRole('img', { name: `Illustration tile: ${PHOTOS[number - 1]}` });
  await expect(photo).toBeVisible();
  await expect(photo).toHaveAttribute('src', `./src/assets/images/offclock-${number}-1080.webp`);
  await expect.poll(() => photo.evaluate((img) => img.complete && img.naturalWidth > 0)).toBe(true);
}

async function openPhoto(page, number) {
  await page.goto('/');
  await bringToRest(page, thumbnail(page, number));
  await thumbnail(page, number).click();
  await expectPhoto(page, number);
}

test('opens the photo that was clicked', async ({ page }) => {
  await openPhoto(page, 3);
});

// not on the phone: its sharper screen already uses the large files for the thumbnails
test('loads a large photo only when it is opened @desktop', async ({ page }) => {
  const large = [];
  page.on('request', (request) => {
    if (LARGE_PHOTO.test(request.url())) large.push(request.url().match(LARGE_PHOTO)[0]);
  });
  await page.goto('/');
  await readWholePage(page);
  expect(large).toEqual([]);
  await thumbnail(page, 3).click();
  await expectPhoto(page, 3);
  expect(large).toEqual(['offclock-3-1080.webp']);
});

test('moves with the buttons and stops at both ends', async ({ page }) => {
  await openPhoto(page, 2);
  await button(page, 'Previous photo').click();
  await expectPhoto(page, 1);
  await expect(button(page, 'Previous photo')).toBeHidden();
  for (let number = 2; number <= PHOTOS.length; number++) {
    await button(page, 'Next photo').click();
    await expectPhoto(page, number);
  }
  await expect(button(page, 'Next photo')).toBeHidden();
  await expect(button(page, 'Previous photo')).toBeVisible();
});

test('moves with the arrow keys and stops at both ends', async ({ page }) => {
  await openPhoto(page, 2);
  await page.keyboard.press('ArrowLeft');
  await expectPhoto(page, 1);
  await page.keyboard.press('ArrowLeft');
  await expectPhoto(page, 1);
  for (let number = 2; number <= PHOTOS.length; number++) {
    await page.keyboard.press('ArrowRight');
    await expectPhoto(page, number);
  }
  await page.keyboard.press('ArrowRight');
  await expectPhoto(page, PHOTOS.length);
});

const WAYS_TO_CLOSE = {
  Escape: (page) => page.keyboard.press('Escape'),
  'the close button': (page) => button(page, 'Close').click(),
  'a click on the dark area': (page) => viewer(page).click({ position: DARK_AREA }),
};

for (const [way, close] of Object.entries(WAYS_TO_CLOSE)) {
  test(`${way} closes the viewer and gives the focus back to the photo`, async ({ page }) => {
    await page.goto('/');
    await bringToRest(page, thumbnail(page, 2));
    await thumbnail(page, 2).press('Enter');
    await expectPhoto(page, 2);
    await close(page);
    await expect(viewer(page)).toBeHidden();
    await expect(thumbnail(page, 2)).toBeFocused();
  });
}
