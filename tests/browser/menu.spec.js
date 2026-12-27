import { test, expect } from './fixtures.js';
import { scrollPageTo } from './page-checks.js';

const FAR_DOWN = 900;
const A_BIT_UP = 700;

const menuOf = (page) => page.getByRole('navigation', { name: 'Sections' });

async function openMenu(page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Open menu' }).click();
  await expect(menuOf(page)).toBeVisible();
}

async function expectClosed(page) {
  await expect(menuOf(page)).toBeHidden();
  await expect(page.getByRole('button', { name: 'Open menu' })).toHaveAttribute('aria-expanded', 'false');
}

test('the button opens and closes the menu, and says which it will do @stacked', async ({ page }) => {
  await page.goto('/');
  await expectClosed(page);
  await page.getByRole('button', { name: 'Open menu' }).click();
  await expect(menuOf(page)).toBeVisible();
  const close = page.getByRole('button', { name: 'Close menu' });
  await expect(close).toHaveAttribute('aria-expanded', 'true');
  await close.click();
  await expectClosed(page);
});

test('Escape closes the menu @stacked', async ({ page }) => {
  await openMenu(page);
  await page.keyboard.press('Escape');
  await expectClosed(page);
});

test('a link in the menu closes it and goes to its section @stacked', async ({ page }) => {
  await openMenu(page);
  await menuOf(page).getByRole('link', { name: 'Skills' }).click();
  await expectClosed(page);
  await expect(page).toHaveURL(/#skills$/);
  await expect(page.locator('#skills')).toBeInViewport();
});

test('the brand link closes the menu where there is nothing to scroll to @stacked', async ({ page }) => {
  await openMenu(page);
  await page.getByRole('banner').getByRole('link', { name: 'Bronny.' }).click();
  await expectClosed(page);
});

test('a press outside the menu closes it @stacked', async ({ page }) => {
  await openMenu(page);
  // the open menu covers the whole screen, so no real tap can land outside it
  await page.getByRole('main').dispatchEvent('pointerdown');
  await expectClosed(page);
});

test('the navigation leaves on the way down and returns on the way up', async ({ page }) => {
  const nav = page.getByRole('banner');
  await page.goto('/');
  await expect(nav).toBeInViewport();
  await scrollPageTo(page, FAR_DOWN);
  await expect(nav).not.toBeInViewport();
  await scrollPageTo(page, A_BIT_UP);
  await expect(nav).toBeInViewport();
});
