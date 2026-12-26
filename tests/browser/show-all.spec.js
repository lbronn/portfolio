import { test, expect } from './fixtures.js';
import { bringToRest } from './page-checks.js';

const LISTS = [
  { section: 'Projects', featured: ['Thrombolaize', 'BoardPrep'], others: ['Work-to-Home Forecast'], nextSection: 'Skills' },
  {
    section: 'Achievements',
    featured: [/BS Computer Science/, /AI at Work/],
    others: [/PhilNITS FE Exam/, /AI for Healthcare/],
    nextSection: 'Off the clock',
  },
];

const headingOf = (page, section) => page.getByRole('heading', { name: section, exact: true });
const toggleOf = (page, section) => page
  .locator('section', { has: headingOf(page, section) })
  .getByRole('button', { name: /^Show (all|less)$/ });

async function expectCards(list, names) {
  await expect(list.getByRole('heading')).toHaveCount(names.length);
  for (const name of names) await expect(list.getByRole('heading', { name })).toBeVisible();
}

for (const { section, featured, others, nextSection } of LISTS) {
  test(`${section} shows only the featured cards until "Show all" @stacked`, async ({ page }) => {
    await page.goto('/');
    const list = page.getByRole('list', { name: section });
    const toggle = toggleOf(page, section);
    await bringToRest(page, toggle);
    await expectCards(list, featured);
    await expect(toggle).toHaveText('Show all');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');

    await toggle.click();
    await expectCards(list, [...featured, ...others]);
    await expect(toggle).toHaveText('Show less');
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');

    await toggle.click();
    await expectCards(list, featured);
    await expect(toggle).toHaveText('Show all');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  });

  test(`${section} brings its heading back when the list closes from below it @stacked`, async ({ page }) => {
    await page.goto('/');
    const heading = headingOf(page, section);
    const toggle = toggleOf(page, section);
    await bringToRest(page, toggle);
    await toggle.click();
    await headingOf(page, nextSection).evaluate((el) => el.scrollIntoView({ block: 'start', behavior: 'instant' }));
    await expect(heading).not.toBeInViewport();
    await toggle.evaluate((el) => el.focus({ preventScroll: true }));
    await page.keyboard.press('Enter');
    await expect(heading).toBeInViewport();
  });
}
