import { test, expect } from './fixtures.js';
import { bringToRest, expectAccessible, readWholePage } from './page-checks.js';

const WIDE_SWIPE = 5000;
const WIDE_SCREEN = { width: 1440, height: 900 };
const STACKED_SCREEN = { width: 820, height: 1180 };
// the coverflow tilt moves Chromium's snap point: a card can rest up to 25 px from the middle
const CENTRE_TOLERANCE = 30;

const slider = (page, id, item) => ({
  track: page.locator(`#${id}`),
  count: page.locator(`[data-slider-nav="${id}"] .slide-count`),
  previous: page.getByRole('button', { name: `Previous ${item}` }),
  next: page.getByRole('button', { name: `Next ${item}` }),
});
const projects = (page) => slider(page, 'projects-track', 'project');
const achievements = (page) => slider(page, 'achievements-track', 'achievement');

/** Position of the card in the middle of the track, or 0 while the track is between two cards. */
const middleCard = (track) => track.evaluate((el, tolerance) => {
  const middleOf = ({ left, width }) => left + width / 2;
  const middle = middleOf(el.getBoundingClientRect());
  return 1 + [...el.children].findIndex((card) => Math.abs(middleOf(card.getBoundingClientRect()) - middle) <= tolerance);
}, CENTRE_TOLERANCE);

async function expectCard({ track, count }, number, total) {
  await expect.poll(() => middleCard(track)).toBe(number);
  await expect(count).toHaveText(`0${number} / 0${total}`);
}

test('Projects opens on the middle card and goes around in both directions @desktop', async ({ page }) => {
  await page.goto('/');
  const row = projects(page);
  await bringToRest(page, row.next);
  await expectCard(row, 2, 3);
  await row.next.click();
  await expectCard(row, 3, 3);
  await row.next.click();
  await expectCard(row, 1, 3);
  await row.previous.click();
  await expectCard(row, 3, 3);
});

test('Projects opens on the middle card after a stacked screen becomes wide @stacked', async ({ page }) => {
  await page.goto('/');
  const row = projects(page);
  await bringToRest(page, row.track);
  await page.setViewportSize(WIDE_SCREEN);
  await bringToRest(page, row.next);
  await expectCard(row, 2, 3);
});

test('Achievements opens on the first card and moves one card at a time @desktop', async ({ page }) => {
  await page.goto('/');
  const row = achievements(page);
  await bringToRest(page, row.next);
  await expectCard(row, 1, 4);
  await row.next.click();
  await expectCard(row, 2, 4);
  await row.previous.click();
  await expectCard(row, 1, 4);
});

test('the counter follows a swipe over the cards @desktop', async ({ page }) => {
  await page.goto('/');
  for (const [row, total] of [[projects(page), 3], [achievements(page), 4]]) {
    await bringToRest(page, row.track);
    await row.track.hover();
    await page.mouse.wheel(WIDE_SWIPE, 0);
    await expectCard(row, total, total);
  }
});

for (const viewport of [{ width: 1025, height: 768 }, { width: 1920, height: 1080 }]) {
  test.describe(`${viewport.width} px wide`, () => {
    test.use({ viewport });

    test('the faded project cards beside the middle one stay readable @desktop', async ({ page }) => {
      await page.goto('/');
      const row = projects(page);
      await readWholePage(page);
      await expectCard(row, 2, 3);
      await expectAccessible(page);
      await row.next.click();
      await expectCard(row, 3, 3);
      await expectAccessible(page);
    });
  });
}

test('the keyboard reaches the Achievements row and moves it both ways @desktop', async ({ page }) => {
  await page.goto('/');
  const row = achievements(page);
  await bringToRest(page, row.next);
  await row.next.focus();
  await page.keyboard.press('Tab');
  await expect(row.track).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expectCard(row, 2, 4);
  await page.keyboard.press('ArrowLeft');
  await expectCard(row, 1, 4);
});

// the attribute itself: Chromium also focuses a scroller without it, Safari doesn't
test('the Achievements row is a Tab stop only while it scrolls, also after a resize @desktop', async ({ page }) => {
  const wide = page.viewportSize();
  const { track } = achievements(page);
  await page.goto('/');
  await expect(track).toHaveAttribute('tabindex', '0');
  await page.setViewportSize(STACKED_SCREEN);
  await expect(track).not.toHaveAttribute('tabindex');
  await page.setViewportSize(wide);
  await expect(track).toHaveAttribute('tabindex', '0');
  await expect(projects(page).track).not.toHaveAttribute('tabindex');
});

test('the stacked lists are no Tab stops, also after a resize @stacked', async ({ page }) => {
  const stacked = page.viewportSize();
  const { track } = achievements(page);
  await page.goto('/');
  await expect(track).not.toHaveAttribute('tabindex');
  await expect(projects(page).track).not.toHaveAttribute('tabindex');
  await page.setViewportSize(WIDE_SCREEN);
  await expect(track).toHaveAttribute('tabindex', '0');
  await expect(projects(page).track).not.toHaveAttribute('tabindex');
  await page.setViewportSize(stacked);
  await expect(track).not.toHaveAttribute('tabindex');
});

test.describe('without smooth scrolling', () => {
  // a jump is immediate here, so a wrong one shows right after the key press
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  test('Achievements stops at both ends @desktop', async ({ page }) => {
    await page.goto('/');
    const row = achievements(page);
    await bringToRest(page, row.next);
    await expectCard(row, 1, 4);
    await expect(row.previous).toHaveAttribute('aria-disabled', 'true');
    await expect(row.next).toHaveAttribute('aria-disabled', 'false');
    await row.previous.press('Enter');
    expect(await middleCard(row.track)).toBe(1);

    for (const number of [2, 3, 4]) {
      await row.next.press('Enter');
      await expectCard(row, number, 4);
    }
    await expect(row.previous).toHaveAttribute('aria-disabled', 'false');
    await expect(row.next).toHaveAttribute('aria-disabled', 'true');
    await row.next.press('Enter');
    expect(await middleCard(row.track)).toBe(4);
    await expect(row.next).toBeFocused();
  });
});
